import 'dotenv/config';
import express from 'express';
import { createServer as createHttpServer } from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  DuplicateMessageNotice,
  EvidenceLabel,
  GraphEntityNode,
  GraphEvidenceEdge,
  InvestigationCase,
  InvestigationMessageInput,
  InvestigationReport,
  MessageExtraction,
  RiskLevel,
  SharedIndicator,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add a valid Gemini API key in the Settings > Secrets panel.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function normalizePhone(raw: string): string {
  const cleaned = raw.replace(/[^\d+]/g, '');
  if (cleaned.startsWith('+')) return cleaned;
  if (cleaned.length === 10 && /^[6-9]\d{9}$/.test(cleaned)) {
    return `+91${cleaned}`;
  }
  if (cleaned.length === 12 && cleaned.startsWith('91')) {
    return `+${cleaned}`;
  }
  return cleaned || raw.trim();
}

function normalizeDomain(rawUrlOrDomain: string): string {
  const trimmed = rawUrlOrDomain.trim().toLowerCase();
  try {
    if (trimmed.includes('@') && !trimmed.includes('://')) {
      return trimmed.split('@')[1] || trimmed;
    }
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProto);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return trimmed.replace(/^https?:\/\//, '').split('/')[0].replace(/^www\./, '');
  }
}

function slugifyId(prefix: string, text: string): string {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${prefix}-${slug || 'entity'}`;
}

function highestRisk(a: RiskLevel, b: RiskLevel): RiskLevel {
  const rank: Record<RiskLevel, number> = {
    low: 1,
    medium: 2,
    high: 3,
    critical: 4,
  };
  return rank[a] >= rank[b] ? a : b;
}

function sanitizeRiskLevel(val: string | undefined): RiskLevel {
  const lower = (val || '').toLowerCase().trim();
  if (
    lower === 'critical' ||
    lower === 'high' ||
    lower === 'medium' ||
    lower === 'low'
  ) {
    return lower;
  }
  return 'medium';
}

function sanitizeEvidenceLabel(
  val: string | undefined,
  fallback: EvidenceLabel
): EvidenceLabel {
  const allowed: EvidenceLabel[] = [
    'Confirmed from message',
    'Suspicious indicator',
    'AI-generated hypothesis',
    'Not verified',
  ];
  const match = allowed.find(
    (label) => label.toLowerCase() === (val || '').trim().toLowerCase()
  );
  return match || fallback;
}

function clampScore(score: number | undefined, fallback: number): number {
  if (typeof score !== 'number' || Number.isNaN(score)) return fallback;
  return Math.max(0, Math.min(100, Math.round(score)));
}

function verifyTextPresence(
  sourceText: string,
  candidate: string,
  digitsOnlyCheck = false
): boolean {
  const trimmed = candidate.trim();
  if (!trimmed) return false;
  if (sourceText.toLowerCase().includes(trimmed.toLowerCase())) return true;
  if (digitsOnlyCheck) {
    const srcDigits = sourceText.replace(/\D/g, '');
    const candDigits = trimmed.replace(/\D/g, '');
    if (candDigits.length >= 7 && srcDigits.includes(candDigits.slice(-8))) {
      return true;
    }
  }
  return false;
}

function buildVerifiedGraphAndIndicators(
  uniqueMessages: InvestigationMessageInput[],
  extractions: MessageExtraction[],
  aiPatterns: InvestigationReport['suspiciousPatterns']
): {
  nodes: GraphEntityNode[];
  edges: GraphEvidenceEdge[];
  sharedIndicators: SharedIndicator[];
} {
  const nodesMap = new Map<string, GraphEntityNode>();
  const edgesMap = new Map<string, GraphEvidenceEdge>();
  const msgLookup = new Map<string, InvestigationMessageInput>();
  for (const m of uniqueMessages) {
    msgLookup.set(m.id, m);
  }

  const extractionByMsg = new Map<string, MessageExtraction>();
  for (const ext of extractions) {
    extractionByMsg.set(ext.messageId, ext);
  }

  const orderRefTracker = new Map<
    string,
    { raw: string; msgIds: Set<string>; quotes: string[] }
  >();
  const upiTracker = new Map<
    string,
    { raw: string; msgIds: Set<string>; quotes: string[] }
  >();

  // 1. Create Message nodes for unique submitted messages
  for (const msg of uniqueMessages) {
    const ext = extractionByMsg.get(msg.id);
    const riskLevel: RiskLevel = ext?.riskLevel ?? 'low';
    const orderRefs = ext?.orderReferences.map((o) => o.referenceId).join(', ');

    nodesMap.set(msg.id, {
      id: msg.id,
      type: 'message',
      label: `${msg.label} · ${msg.channel}`,
      sublabel: msg.sender ? `Sender: ${msg.sender}` : msg.channel,
      riskLevel,
      confidence: 'Confirmed from message',
      sourceMessageIds: [msg.id],
      details: ext?.summary || msg.content.slice(0, 160),
      metadata: [
        { key: 'Channel', value: msg.channel },
        { key: 'Sender', value: msg.sender || 'Not provided' },
        { key: 'Clarity', value: ext?.clarityStatus === 'unclear' ? 'Unclear / Limited Info' : 'Clear' },
        { key: 'Message Score', value: `${ext?.messageRiskScore ?? 0}/100` },
        ...(orderRefs ? [{ key: 'Order / Tracking Refs', value: orderRefs }] : []),
      ],
    });
  }

  const upsertNode = (node: GraphEntityNode) => {
    const existing = nodesMap.get(node.id);
    if (!existing) {
      nodesMap.set(node.id, node);
      return;
    }
    const mergedSources = Array.from(
      new Set([...existing.sourceMessageIds, ...node.sourceMessageIds])
    );
    existing.sourceMessageIds = mergedSources;
    if (node.riskLevel && existing.riskLevel) {
      existing.riskLevel = highestRisk(existing.riskLevel, node.riskLevel);
    }
    const linkedLabels = mergedSources
      .map((id) => msgLookup.get(id)?.label ?? id)
      .join(', ');
    const linkedMeta = existing.metadata.find((m) => m.key === 'Linked Messages');
    if (linkedMeta) {
      linkedMeta.value = linkedLabels;
    } else {
      existing.metadata.push({ key: 'Linked Messages', value: linkedLabels });
    }
  };

  const addEdge = (edge: GraphEvidenceEdge) => {
    if (!nodesMap.has(edge.source) || !nodesMap.has(edge.target)) return;
    if (!edgesMap.has(edge.id)) {
      edgesMap.set(edge.id, edge);
    }
  };

  // 2. Process verified per-message extractions
  for (const ext of extractions) {
    const msg = msgLookup.get(ext.messageId);
    if (!msg) continue;

    // Phone numbers
    for (const phone of ext.phoneNumbers) {
      const norm = normalizePhone(phone.normalized || phone.value);
      if (!norm) continue;
      const nodeId = slugifyId('phone', norm);
      upsertNode({
        id: nodeId,
        type: 'phone',
        label: phone.value || norm,
        sublabel: `${phone.role || 'Phone Number'} · Ownership not verified`,
        riskLevel: ext.riskLevel === 'low' ? 'medium' : ext.riskLevel,
        confidence: 'Confirmed from message',
        sourceMessageIds: [msg.id],
        details: `Phone number observed in ${msg.label}. Registered owner and legitimacy are not verified externally.`,
        metadata: [
          { key: 'Normalized', value: norm },
          { key: 'Role', value: phone.role || 'Referenced phone' },
          { key: 'Ownership', value: 'Not verified externally' },
          { key: 'Linked Messages', value: msg.label },
        ],
      });

      addEdge({
        id: `e-${msg.id}-${nodeId}`,
        source: msg.id,
        target: nodeId,
        relationshipType: 'references_phone',
        label: phone.role ? phone.role.slice(0, 28) : 'References phone',
        evidenceQuote: phone.evidenceQuote || phone.value,
        sourceMessageId: msg.id,
        confidence: 'Confirmed from message',
      });
    }

    // Sender phone header
    if (msg.sender && /^\+?\d[\d\s-]{7,15}$/.test(msg.sender.trim())) {
      const normSender = normalizePhone(msg.sender);
      const nodeId = slugifyId('phone', normSender);
      upsertNode({
        id: nodeId,
        type: 'phone',
        label: msg.sender.trim(),
        sublabel: 'Message Sender Number · Ownership not verified',
        riskLevel: ext.riskLevel === 'low' ? 'medium' : ext.riskLevel,
        confidence: 'Confirmed from message',
        sourceMessageIds: [msg.id],
        details: `Sender phone number observed in ${msg.label} (${msg.channel}). Ownership is not verified externally.`,
        metadata: [
          { key: 'Normalized', value: normSender },
          { key: 'Role', value: 'Message Sender' },
          { key: 'Ownership', value: 'Not verified externally' },
          { key: 'Linked Messages', value: msg.label },
        ],
      });
      addEdge({
        id: `e-${msg.id}-${nodeId}`,
        source: msg.id,
        target: nodeId,
        relationshipType: 'sent_from_phone',
        label: 'Sent from number',
        evidenceQuote: `Sender header: ${msg.sender.trim()}`,
        sourceMessageId: msg.id,
        confidence: 'Confirmed from message',
      });
    }

    // URLs and Domains
    for (const site of ext.urlsAndDomains) {
      const domain = normalizeDomain(site.domain || site.url);
      if (!domain) continue;
      const nodeId = slugifyId('web', domain);
      const nodeConfidence: EvidenceLabel = site.isSuspiciousLookalike
        ? 'Suspicious indicator'
        : 'Confirmed from message';

      upsertNode({
        id: nodeId,
        type: 'website',
        label: domain,
        sublabel: site.isSuspiciousLookalike
          ? 'Lookalike / Suspicious Domain · Not verified externally'
          : 'Extracted Domain · Legitimacy not verified',
        riskLevel: site.isSuspiciousLookalike ? 'critical' : 'high',
        confidence: nodeConfidence,
        sourceMessageIds: [msg.id],
        details: `${site.reason} External WHOIS/ownership and live site status are not verified.`,
        metadata: [
          { key: 'Domain', value: domain },
          { key: 'Sample URL', value: site.url },
          { key: 'External Verification', value: 'Not verified' },
          { key: 'Linked Messages', value: msg.label },
        ],
      });

      addEdge({
        id: `e-${msg.id}-${nodeId}`,
        source: msg.id,
        target: nodeId,
        relationshipType: 'links_to_domain',
        label: 'Links to domain',
        evidenceQuote: site.evidenceQuote || site.url,
        sourceMessageId: msg.id,
        confidence: 'Confirmed from message',
      });
    }

    // Mentioned Brands -> Organisation nodes (strictly Not verified & non-attributable)
    for (const brand of ext.mentionedBrands) {
      const cleanName = brand.name.trim();
      if (!cleanName) continue;
      const nodeId = slugifyId('org', cleanName);
      upsertNode({
        id: nodeId,
        type: 'organisation',
        label: cleanName,
        sublabel: 'Mentioned Brand (Not verified)',
        riskLevel: brand.likelyImpersonated ? 'medium' : 'low',
        confidence: 'Not verified',
        sourceMessageIds: [msg.id],
        details: `${brand.context} Mentioning this organisation does not verify authentic origin, nor does a shared brand mention connect two messages to the same perpetrator.`,
        metadata: [
          { key: 'Mentioned Name', value: cleanName },
          {
            key: 'Impersonation Assessment',
            value: brand.likelyImpersonated ? 'AI-generated hypothesis' : 'Not verified',
          },
          { key: 'Linked Messages', value: msg.label },
        ],
      });

      addEdge({
        id: `e-${msg.id}-${nodeId}`,
        source: msg.id,
        target: nodeId,
        relationshipType: 'mentions_brand',
        label: 'Mentions brand',
        evidenceQuote: brand.evidenceQuote || cleanName,
        sourceMessageId: msg.id,
        confidence: 'Not verified',
        cautionNote:
          'Shared brand mentions never establish that two messages come from the same criminal; scammers frequently impersonate major organisations independently.',
      });
    }

    // Payment Requests
    for (let idx = 0; idx < ext.paymentRequests.length; idx++) {
      const pay = ext.paymentRequests[idx];
      const payKey = `${pay.amount}-${pay.recipientIdentifier || pay.method || idx}`;
      const nodeId = slugifyId('pay', `${msg.id}-${payKey}`);
      upsertNode({
        id: nodeId,
        type: 'payment',
        label: `${pay.amount || 'Payment'} · ${pay.method || 'Request'}`,
        sublabel: pay.recipientIdentifier || pay.reason || 'Payment Demand',
        riskLevel: 'critical',
        confidence: 'Confirmed from message',
        sourceMessageIds: [msg.id],
        details: `${pay.reason || 'Payment requested'} via ${pay.method || 'unspecified method'}${pay.recipientIdentifier ? ` (${pay.recipientIdentifier})` : ''}.`,
        metadata: [
          { key: 'Amount', value: `${pay.amount} ${pay.currency || ''}`.trim() },
          { key: 'Method', value: pay.method || 'Unspecified' },
          { key: 'Recipient', value: pay.recipientIdentifier || 'Not specified' },
          { key: 'Reason', value: pay.reason || 'Not specified' },
        ],
      });

      addEdge({
        id: `e-${msg.id}-${nodeId}`,
        source: msg.id,
        target: nodeId,
        relationshipType: 'demands_payment',
        label: `Requests ${pay.amount || 'payment'}`,
        evidenceQuote: pay.evidenceQuote || `${pay.amount} ${pay.reason}`,
        sourceMessageId: msg.id,
        confidence: 'Confirmed from message',
      });

      if (pay.recipientIdentifier && pay.recipientIdentifier.includes('@')) {
        const normUpi = pay.recipientIdentifier.trim().toLowerCase();
        const entry = upiTracker.get(normUpi) || {
          raw: pay.recipientIdentifier.trim(),
          msgIds: new Set<string>(),
          quotes: [],
        };
        entry.msgIds.add(msg.id);
        entry.quotes.push(`${msg.label}: "${pay.evidenceQuote}"`);
        upiTracker.set(normUpi, entry);
      }
    }

    // Track Order Refs
    for (const ref of ext.orderReferences) {
      const normRef = ref.referenceId.trim().toUpperCase();
      if (!normRef) continue;
      const entry = orderRefTracker.get(normRef) || {
        raw: ref.referenceId.trim(),
        msgIds: new Set<string>(),
        quotes: [],
      };
      entry.msgIds.add(msg.id);
      entry.quotes.push(`${msg.label}: "${ref.evidenceQuote}"`);
      orderRefTracker.set(normRef, entry);
    }
  }

  // 3. Scam Patterns from Stage 2 comparison
  for (const pat of aiPatterns) {
    const validMsgIds = pat.messageIds.filter((id) => msgLookup.has(id));
    if (validMsgIds.length === 0) continue;
    const nodeId = slugifyId('pat', pat.name);
    const patLabel: EvidenceLabel =
      pat.evidenceLabel === 'AI-generated hypothesis'
        ? 'AI-generated hypothesis'
        : 'Suspicious indicator';

    upsertNode({
      id: nodeId,
      type: 'pattern',
      label: pat.name,
      sublabel: pat.category || 'Detected Scam Pattern',
      riskLevel: pat.severity || 'high',
      confidence: patLabel,
      sourceMessageIds: validMsgIds,
      details: pat.description,
      metadata: [
        { key: 'Category', value: pat.category || 'Fraud Tactic' },
        { key: 'Evidence Label', value: patLabel },
        {
          key: 'Linked Messages',
          value: validMsgIds.map((id) => msgLookup.get(id)?.label ?? id).join(', '),
        },
      ],
    });

    validMsgIds.forEach((mId, index) => {
      const quote =
        pat.evidenceQuotes[index] ||
        pat.evidenceQuotes[0] ||
        `Exhibits ${pat.name} indicators`;
      addEdge({
        id: `e-${mId}-${nodeId}`,
        source: mId,
        target: nodeId,
        relationshipType: 'exhibits_pattern',
        label: 'Exhibits pattern',
        evidenceQuote: quote,
        sourceMessageId: mId,
        confidence: patLabel,
      });
    });
  }

  // 4. Deterministically verify shared technical indicators across >= 2 unique messages
  const verifiedShared: SharedIndicator[] = [];

  for (const node of nodesMap.values()) {
    if (
      (node.type === 'phone' || node.type === 'website') &&
      node.sourceMessageIds.length >= 2
    ) {
      const connectedQuotes = Array.from(edgesMap.values())
        .filter((e) => e.target === node.id)
        .map((e) => {
          const lbl = msgLookup.get(e.sourceMessageId)?.label || e.sourceMessageId;
          return `${lbl}: "${e.evidenceQuote}"`;
        });

      verifiedShared.push({
        indicator: node.label,
        entityType: node.type === 'phone' ? 'Phone Number' : 'Website / Domain',
        sharedAcrossMessageIds: node.sourceMessageIds,
        isHardIndicator: true,
        evidenceLabel: 'Confirmed from message',
        evidenceQuotes: connectedQuotes,
        significance: `${node.type === 'phone' ? 'Phone number' : 'Domain'} appears verbatim across ${node.sourceMessageIds.length} distinct messages (${node.sourceMessageIds.map((id) => msgLookup.get(id)?.label ?? id).join(', ')}).`,
        cautionNote:
          node.type === 'phone'
            ? 'String overlap confirmed from messages; subscriber ownership and spoofing status are not verified externally.'
            : 'Domain overlap confirmed from messages; domain ownership and hosting are not verified externally.',
      });
    }
  }

  for (const [, refInfo] of orderRefTracker.entries()) {
    if (refInfo.msgIds.size >= 2) {
      const ids = Array.from(refInfo.msgIds);
      verifiedShared.push({
        indicator: refInfo.raw,
        entityType: 'Order / Tracking Reference',
        sharedAcrossMessageIds: ids,
        isHardIndicator: true,
        evidenceLabel: 'Confirmed from message',
        evidenceQuotes: refInfo.quotes,
        significance: `Exact reference ID appears across ${ids.length} distinct messages (${ids.map((id) => msgLookup.get(id)?.label ?? id).join(', ')}).`,
        cautionNote:
          'Shared reference ID confirmed in text; parcel or order authenticity is not verified externally.',
      });
    }
  }

  for (const [, upiInfo] of upiTracker.entries()) {
    if (upiInfo.msgIds.size >= 2) {
      const ids = Array.from(upiInfo.msgIds);
      verifiedShared.push({
        indicator: upiInfo.raw,
        entityType: 'Payment Identifier (UPI / Handle)',
        sharedAcrossMessageIds: ids,
        isHardIndicator: true,
        evidenceLabel: 'Confirmed from message',
        evidenceQuotes: upiInfo.quotes,
        significance: `Exact payment identifier appears across ${ids.length} distinct messages (${ids.map((id) => msgLookup.get(id)?.label ?? id).join(', ')}).`,
        cautionNote:
          'Payment handle overlap confirmed from messages; account holder identity is not verified externally.',
      });
    }
  }

  return {
    nodes: Array.from(nodesMap.values()),
    edges: Array.from(edgesMap.values()),
    sharedIndicators: verifiedShared,
  };
}

// Stage 1 Schema: Isolated single-message forensic extraction
const perMessageExtractionSchema = {
  type: Type.OBJECT,
  required: [
    'clarityStatus',
    'clarityNote',
    'summary',
    'riskLevel',
    'messageRiskScore',
    'phoneNumbers',
    'urlsAndDomains',
    'mentionedBrands',
    'paymentRequests',
    'orderReferences',
    'suspiciousInstructions',
    'urgencyAndImpersonation',
    'scamCategories',
    'unverifiedClaims',
  ],
  properties: {
    clarityStatus: {
      type: Type.STRING,
      description: 'Either "clear" or "unclear" (if too short/vague/ambiguous to extract solid facts).',
    },
    clarityNote: {
      type: Type.STRING,
      description: 'Brief explanation if message is unclear or lacks context.',
    },
    summary: { type: Type.STRING },
    riskLevel: {
      type: Type.STRING,
      description: 'One of: critical, high, medium, low',
    },
    messageRiskScore: {
      type: Type.INTEGER,
      description: '0-100 score reflecting observed suspicious signals in this single message.',
    },
    phoneNumbers: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['value', 'normalized', 'role', 'evidenceQuote', 'evidenceLabel'],
        properties: {
          value: { type: Type.STRING },
          normalized: { type: Type.STRING },
          role: { type: Type.STRING },
          evidenceQuote: { type: Type.STRING },
          evidenceLabel: { type: Type.STRING },
        },
      },
    },
    urlsAndDomains: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: [
          'url',
          'domain',
          'isSuspiciousLookalike',
          'reason',
          'evidenceQuote',
          'evidenceLabel',
        ],
        properties: {
          url: { type: Type.STRING },
          domain: { type: Type.STRING },
          isSuspiciousLookalike: { type: Type.BOOLEAN },
          reason: { type: Type.STRING },
          evidenceQuote: { type: Type.STRING },
          evidenceLabel: { type: Type.STRING },
        },
      },
    },
    mentionedBrands: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: [
          'name',
          'likelyImpersonated',
          'context',
          'evidenceQuote',
          'evidenceLabel',
        ],
        properties: {
          name: { type: Type.STRING },
          likelyImpersonated: { type: Type.BOOLEAN },
          context: { type: Type.STRING },
          evidenceQuote: { type: Type.STRING },
          evidenceLabel: { type: Type.STRING },
        },
      },
    },
    paymentRequests: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: [
          'id',
          'amount',
          'currency',
          'method',
          'recipientIdentifier',
          'reason',
          'evidenceQuote',
          'evidenceLabel',
        ],
        properties: {
          id: { type: Type.STRING },
          amount: { type: Type.STRING },
          currency: { type: Type.STRING },
          method: { type: Type.STRING },
          recipientIdentifier: { type: Type.STRING },
          reason: { type: Type.STRING },
          evidenceQuote: { type: Type.STRING },
          evidenceLabel: { type: Type.STRING },
        },
      },
    },
    orderReferences: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['referenceId', 'context', 'evidenceQuote', 'evidenceLabel'],
        properties: {
          referenceId: { type: Type.STRING },
          context: { type: Type.STRING },
          evidenceQuote: { type: Type.STRING },
          evidenceLabel: { type: Type.STRING },
        },
      },
    },
    suspiciousInstructions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['instruction', 'riskReason', 'evidenceQuote', 'evidenceLabel'],
        properties: {
          instruction: { type: Type.STRING },
          riskReason: { type: Type.STRING },
          evidenceQuote: { type: Type.STRING },
          evidenceLabel: { type: Type.STRING },
        },
      },
    },
    urgencyAndImpersonation: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['type', 'phrase', 'explanation', 'evidenceLabel'],
        properties: {
          type: {
            type: Type.STRING,
            description: 'One of: urgency, impersonation, pressure',
          },
          phrase: { type: Type.STRING },
          explanation: { type: Type.STRING },
          evidenceLabel: { type: Type.STRING },
        },
      },
    },
    scamCategories: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    unverifiedClaims: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
};

// Stage 2 Schema: Cross-message comparison, risk scoring & structured summary
const crossMessageComparisonSchema = {
  type: Type.OBJECT,
  required: [
    'title',
    'investigationSummary',
    'structuredSummary',
    'suspiciousPatterns',
    'unverifiedClaims',
    'riskAssessment',
    'safetyRecommendations',
  ],
  properties: {
    title: { type: Type.STRING },
    investigationSummary: { type: Type.STRING },
    structuredSummary: {
      type: Type.OBJECT,
      required: [
        'whatHappened',
        'importantEntities',
        'connectionsFound',
        'suspiciousPatterns',
        'missingInformation',
        'recommendedSafeNextSteps',
      ],
      properties: {
        whatHappened: { type: Type.STRING },
        importantEntities: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        connectionsFound: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        suspiciousPatterns: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        missingInformation: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        recommendedSafeNextSteps: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
    },
    suspiciousPatterns: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: [
          'id',
          'name',
          'category',
          'severity',
          'evidenceLabel',
          'description',
          'messageIds',
          'evidenceQuotes',
        ],
        properties: {
          id: { type: Type.STRING },
          name: { type: Type.STRING },
          category: { type: Type.STRING },
          severity: { type: Type.STRING },
          evidenceLabel: { type: Type.STRING },
          description: { type: Type.STRING },
          messageIds: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          evidenceQuotes: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
      },
    },
    unverifiedClaims: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['claim', 'messageId', 'evidenceLabel', 'reasonUnverified'],
        properties: {
          claim: { type: Type.STRING },
          messageId: { type: Type.STRING },
          evidenceLabel: { type: Type.STRING },
          reasonUnverified: { type: Type.STRING },
        },
      },
    },
    riskAssessment: {
      type: Type.OBJECT,
      required: [
        'overallRisk',
        'riskScore',
        'riskScoreExplanation',
        'rationale',
        'primaryThreats',
        'potentialFinancialImpact',
      ],
      properties: {
        overallRisk: { type: Type.STRING },
        riskScore: {
          type: Type.INTEGER,
          description: '0-100 risk indicator score based strictly on observed signals.',
        },
        riskScoreExplanation: { type: Type.STRING },
        rationale: { type: Type.STRING },
        primaryThreats: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        potentialFinancialImpact: { type: Type.STRING },
      },
    },
    safetyRecommendations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['title', 'action', 'priority'],
        properties: {
          title: { type: Type.STRING },
          action: { type: Type.STRING },
          priority: {
            type: Type.STRING,
            description: 'Immediate, Recommended, or Preventive',
          },
          indiaHelplineRef: { type: Type.STRING },
        },
      },
    },
  },
};

async function generateContentWithRetry(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['models']['generateContent']>[0],
  maxAttempts = 3
) {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await ai.models.generateContent(params);
    } catch (err: unknown) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('503') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('429') ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('ECONNRESET') ||
        msg.includes('fetch failed');
      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }
      const delayMs = 900 * Math.pow(2, attempt - 1) + Math.floor(Math.random() * 400);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastErr;
}

async function analyzeSingleMessage(
  ai: GoogleGenAI,
  msg: InvestigationMessageInput
): Promise<MessageExtraction> {
  const stage1Instruction = `You are Stage 1 of SCAMGRAPH, an objective Indian digital fraud forensic analyst.
Analyze THIS SINGLE MESSAGE independently without inventing any missing context.

STRICT FORENSIC RULES:
1. LITERAL VERBATIM EXTRACTION ONLY: Extract phone numbers, URLs/domains, brands, payment requests, order IDs, suspicious instructions, and pressure phrases ONLY if they literally appear in this message or its sender header.
2. NEVER INVENT EXTERNAL FACTS: Do NOT claim you verified phone-number ownership, telecom carrier, domain WHOIS registration, or criminal identity.
3. EVIDENCE LABELS (use ONLY these 4 exact strings):
   - "Confirmed from message": literal facts/strings directly visible in text/sender (e.g. phone string, payment amount, order ID).
   - "Suspicious indicator": observable red flags in text (e.g. lookalike domain phrasing, urgent 2-hr countdown, blind UPI collect request, remote-access app request).
   - "AI-generated hypothesis": interpretive inference (e.g. suspected brand impersonation).
   - "Not verified": unverified assertions or external claims.
4. UNCLEAR MESSAGES: If the message is too short, vague, or benign/ambiguous (e.g. "Hi", "Call me back", or lacks actionable details), set clarityStatus to "unclear", explain what is missing in clarityNote, keep riskLevel "low", messageRiskScore <= 25, and do not hallucinate scam categories.`;

  const response = await generateContentWithRetry(ai, {
    model: 'gemini-4-hydrogen',
    contents: `Analyze this single message independently:\n${JSON.stringify(
      {
        messageId: msg.id,
        label: msg.label,
        channel: msg.channel,
        sender: msg.sender || 'Not provided',
        receivedAt: msg.receivedAt || 'Not provided',
        text: msg.content,
      },
      null,
      2
    )}`,
    config: {
      systemInstruction: stage1Instruction,
      responseMimeType: 'application/json',
      responseSchema: perMessageExtractionSchema,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error(`AI returned an empty analysis for ${msg.label}.`);
  }

  const parsed = JSON.parse(rawText) as Partial<MessageExtraction>;
  const fullEvidenceText = `${msg.sender} ${msg.content}`;

  // Grounding verification: filter out any entity that isn't actually present in the message text/sender
  const verifiedPhones = (Array.isArray(parsed.phoneNumbers) ? parsed.phoneNumbers : [])
    .filter((p) => verifyTextPresence(fullEvidenceText, p.value, true))
    .map((p) => ({
      ...p,
      evidenceLabel: sanitizeEvidenceLabel(
        p.evidenceLabel,
        'Confirmed from message'
      ),
    }));

  const verifiedUrls = (Array.isArray(parsed.urlsAndDomains) ? parsed.urlsAndDomains : [])
    .filter(
      (u) =>
        verifyTextPresence(fullEvidenceText, u.domain) ||
        verifyTextPresence(fullEvidenceText, u.url)
    )
    .map((u) => ({
      ...u,
      evidenceLabel: sanitizeEvidenceLabel(
        u.evidenceLabel,
        u.isSuspiciousLookalike ? 'Suspicious indicator' : 'Confirmed from message'
      ),
    }));

  const verifiedBrands = (Array.isArray(parsed.mentionedBrands) ? parsed.mentionedBrands : [])
    .filter((b) =>
      verifyTextPresence(fullEvidenceText, b.name.split('/')[0].trim())
    )
    .map((b) => ({
      ...b,
      evidenceLabel: sanitizeEvidenceLabel(
        b.evidenceLabel,
        b.likelyImpersonated ? 'AI-generated hypothesis' : 'Not verified'
      ),
    }));

  const verifiedPayments = (Array.isArray(parsed.paymentRequests) ? parsed.paymentRequests : []).map(
    (p, idx) => ({
      ...p,
      id: p.id || `pay-${msg.id}-${idx + 1}`,
      evidenceLabel: sanitizeEvidenceLabel(
        p.evidenceLabel,
        'Confirmed from message'
      ),
    })
  );

  const verifiedOrderRefs = (Array.isArray(parsed.orderReferences) ? parsed.orderReferences : [])
    .filter((o) => verifyTextPresence(fullEvidenceText, o.referenceId))
    .map((o) => ({
      ...o,
      evidenceLabel: sanitizeEvidenceLabel(
        o.evidenceLabel,
        'Confirmed from message'
      ),
    }));

  const verifiedInstructions = (
    Array.isArray(parsed.suspiciousInstructions) ? parsed.suspiciousInstructions : []
  ).map((inst) => ({
    ...inst,
    evidenceLabel: sanitizeEvidenceLabel(
      inst.evidenceLabel,
      'Suspicious indicator'
    ),
  }));

  const verifiedUrgency = (
    Array.isArray(parsed.urgencyAndImpersonation)
      ? parsed.urgencyAndImpersonation
      : []
  ).map((u) => ({
    type:
      u.type === 'impersonation'
        ? ('impersonation' as const)
        : u.type === 'pressure'
          ? ('pressure' as const)
          : ('urgency' as const),
    phrase: u.phrase || '',
    explanation: u.explanation || '',
    evidenceLabel: sanitizeEvidenceLabel(
      u.evidenceLabel,
      u.type === 'impersonation'
        ? 'AI-generated hypothesis'
        : 'Suspicious indicator'
    ),
  }));

  return {
    messageId: msg.id,
    clarityStatus: parsed.clarityStatus === 'unclear' ? 'unclear' : 'clear',
    clarityNote: parsed.clarityNote || '',
    summary: parsed.summary || '',
    riskLevel: sanitizeRiskLevel(parsed.riskLevel),
    messageRiskScore: clampScore(parsed.messageRiskScore, 35),
    phoneNumbers: verifiedPhones,
    urlsAndDomains: verifiedUrls,
    mentionedBrands: verifiedBrands,
    paymentRequests: verifiedPayments,
    orderReferences: verifiedOrderRefs,
    suspiciousInstructions: verifiedInstructions,
    urgencyAndImpersonation: verifiedUrgency,
    scamCategories: Array.isArray(parsed.scamCategories)
      ? parsed.scamCategories
      : [],
    unverifiedClaims: Array.isArray(parsed.unverifiedClaims)
      ? parsed.unverifiedClaims
      : [],
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    const hasKey = Boolean(
      process.env.GEMINI_API_KEY &&
        process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    );
    res.json({ status: 'ok', aiConfigured: hasKey });
  });

  app.post('/api/investigations/analyze', async (req, res) => {
    try {
      const body = req.body as {
        title?: string;
        isFictionalDemo?: boolean;
        messages?: InvestigationMessageInput[];
      };

      const rawMessages = Array.isArray(body?.messages) ? body.messages : [];
      const validMessages: InvestigationMessageInput[] = rawMessages
        .filter((m) => typeof m?.content === 'string' && m.content.trim().length > 0)
        .slice(0, 12)
        .map((m, idx) => ({
          id: m.id?.trim() || `msg-${idx + 1}`,
          label: m.label?.trim() || `MSG-${String(idx + 1).padStart(2, '0')}`,
          channel: m.channel || 'SMS',
          sender: (m.sender || '').trim(),
          receivedAt: (m.receivedAt || '').trim(),
          content: m.content.trim(),
        }));

      if (validMessages.length === 0) {
        res.status(400).json({
          error:
            'No readable message text was provided. Please paste at least one non-empty message.',
        });
        return;
      }

      // Detect exact / near-identical duplicate messages so they don't create false cross-message links
      const seenFingerprints = new Map<string, InvestigationMessageInput>();
      const uniqueMessages: InvestigationMessageInput[] = [];
      const duplicateNotices: DuplicateMessageNotice[] = [];
      const duplicateToOriginal = new Map<string, string>();

      for (const msg of validMessages) {
        const fingerprint = `${msg.sender.toLowerCase()}||${msg.content
          .toLowerCase()
          .replace(/\s+/g, ' ')
          .trim()}`;
        const existing = seenFingerprints.get(fingerprint);
        if (existing) {
          duplicateNotices.push({
            duplicateLabel: msg.label,
            originalLabel: existing.label,
            note: `${msg.label} has identical content to ${existing.label} and was excluded from cross-message connection counting to prevent duplicate false links.`,
          });
          duplicateToOriginal.set(msg.id, existing.id);
        } else {
          seenFingerprints.set(fingerprint, msg);
          uniqueMessages.push(msg);
        }
      }

      const ai = createGeminiClient();

      // STAGE 1: Analyze each unique message independently (sequentially to avoid burst throttling)
      const uniqueExtractions: MessageExtraction[] = [];
      for (const msg of uniqueMessages) {
        const ext = await analyzeSingleMessage(ai, msg);
        uniqueExtractions.push(ext);
      }

      // Compute preliminary deterministic overlaps across unique messages to pass factual anchors to Stage 2
      const preGraph = buildVerifiedGraphAndIndicators(
        uniqueMessages,
        uniqueExtractions,
        []
      );

      // STAGE 2: Compare per-message extractions & deterministic overlaps
      const stage2Instruction = `You are Stage 2 of SCAMGRAPH, synthesizing individual message analyses into a cross-message investigation report.

STRICT RULES:
1. COMPARE BASED ON EVIDENCE ONLY: Only cite connections confirmed in verifiedSharedIndicators or literally present in the per-message extractions.
2. NEVER ATTRIBUTE SAME CRIMINAL FROM BRAND ALONE: Mentioning the same courier/bank/brand never proves two messages come from the same perpetrator. State clearly when shared brand mentions are NOT evidence of common ownership.
3. NEVER INVENT EXTERNAL FACTS: Do NOT claim phone ownership, WHOIS registration, external website legitimacy, or criminal identity. Always list unverified ownership/domain/tracking facts under structuredSummary.missingInformation.
4. RISK SCORE (0-100): Provide a realistic 0-100 score reflecting ONLY observed signals in the submitted texts. If messages are unclear/benign with no risky indicators, score 0-25 and explain why. Never present the score as a guarantee.
5. EVIDENCE LABELS: For suspiciousPatterns use "Suspicious indicator" or "AI-generated hypothesis"; for unverifiedClaims use "Not verified".
6. INDIAN SAFETY CONTEXT: Include practical India-specific recommendations (never share OTP/UPI PIN, verify via official portals, report via 1930 / cybercrime.gov.in / Sanchar Saathi Chakshu).`;

      const stage2Payload = {
        uniqueMessageCount: uniqueMessages.length,
        duplicateNotes: duplicateNotices.map((d) => d.note),
        perMessageExtractions: uniqueExtractions.map((ext) => {
          const m = uniqueMessages.find((item) => item.id === ext.messageId);
          return {
            messageId: ext.messageId,
            label: m?.label,
            channel: m?.channel,
            sender: m?.sender,
            clarityStatus: ext.clarityStatus,
            clarityNote: ext.clarityNote,
            messageRiskScore: ext.messageRiskScore,
            summary: ext.summary,
            phoneNumbers: ext.phoneNumbers,
            urlsAndDomains: ext.urlsAndDomains,
            mentionedBrands: ext.mentionedBrands,
            paymentRequests: ext.paymentRequests,
            orderReferences: ext.orderReferences,
            suspiciousInstructions: ext.suspiciousInstructions,
            urgencyAndImpersonation: ext.urgencyAndImpersonation,
            scamCategories: ext.scamCategories,
            unverifiedClaims: ext.unverifiedClaims,
          };
        }),
        verifiedSharedIndicators: preGraph.sharedIndicators,
      };

      const stage2Response = await generateContentWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: `Compare these isolated per-message findings and generate the final investigation synthesis:\n\n${JSON.stringify(
          stage2Payload,
          null,
          2
        )}`,
        config: {
          systemInstruction: stage2Instruction,
          responseMimeType: 'application/json',
          responseSchema: crossMessageComparisonSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        },
      });

      const stage2Raw = stage2Response.text?.trim();
      if (!stage2Raw) {
        throw new Error('AI Stage 2 comparison returned an empty response.');
      }

      const stage2Parsed = JSON.parse(stage2Raw) as {
        title?: string;
        investigationSummary?: string;
        structuredSummary?: InvestigationReport['structuredSummary'];
        suspiciousPatterns?: InvestigationReport['suspiciousPatterns'];
        unverifiedClaims?: InvestigationReport['unverifiedClaims'];
        riskAssessment?: Partial<InvestigationReport['riskAssessment']>;
        safetyRecommendations?: InvestigationReport['safetyRecommendations'];
      };

      const sanitizedPatterns: InvestigationReport['suspiciousPatterns'] = (
        Array.isArray(stage2Parsed.suspiciousPatterns)
          ? stage2Parsed.suspiciousPatterns
          : []
      ).map((p, idx) => ({
        id: p.id || `pat-${idx + 1}`,
        name: p.name || `Pattern ${idx + 1}`,
        category: p.category || 'Fraud Indicator',
        severity: sanitizeRiskLevel(p.severity),
        evidenceLabel: sanitizeEvidenceLabel(
          p.evidenceLabel,
          'Suspicious indicator'
        ),
        description: p.description || '',
        messageIds: Array.isArray(p.messageIds) ? p.messageIds : [],
        evidenceQuotes: Array.isArray(p.evidenceQuotes) ? p.evidenceQuotes : [],
      }));

      // Build final verified graph from unique messages + extractions + patterns
      const finalGraph = buildVerifiedGraphAndIndicators(
        uniqueMessages,
        uniqueExtractions,
        sanitizedPatterns
      );

      // Map extractions back to all messages (cloning for duplicates so Evidence Explorer shows all rows cleanly)
      const allExtractions: MessageExtraction[] = validMessages.map((msg) => {
        const origId = duplicateToOriginal.get(msg.id) || msg.id;
        const found = uniqueExtractions.find((e) => e.messageId === origId);
        if (found) {
          return {
            ...found,
            messageId: msg.id,
          };
        }
        return {
          messageId: msg.id,
          clarityStatus: 'unclear',
          summary: 'No extraction produced.',
          riskLevel: 'low',
          messageRiskScore: 0,
          phoneNumbers: [],
          urlsAndDomains: [],
          mentionedBrands: [],
          paymentRequests: [],
          orderReferences: [],
          suspiciousInstructions: [],
          urgencyAndImpersonation: [],
          scamCategories: [],
          unverifiedClaims: [],
        };
      });

      const defaultScore = Math.max(
        0,
        ...uniqueExtractions.map((e) => e.messageRiskScore)
      );
      const riskScore = clampScore(
        stage2Parsed.riskAssessment?.riskScore,
        defaultScore
      );

      const structuredSummary: InvestigationReport['structuredSummary'] = {
        whatHappened:
          stage2Parsed.structuredSummary?.whatHappened ||
          stage2Parsed.investigationSummary ||
          'Submitted messages were analyzed individually and compared for shared indicators.',
        importantEntities: Array.isArray(
          stage2Parsed.structuredSummary?.importantEntities
        )
          ? stage2Parsed.structuredSummary.importantEntities
          : [],
        connectionsFound:
          finalGraph.sharedIndicators.length > 0
            ? finalGraph.sharedIndicators.map(
                (s) => `${s.indicator} (${s.entityType}): ${s.significance}`
              )
            : Array.isArray(stage2Parsed.structuredSummary?.connectionsFound) &&
                stage2Parsed.structuredSummary.connectionsFound.length > 0
              ? stage2Parsed.structuredSummary.connectionsFound
              : [
                  'No direct technical connections (shared phone numbers, domains, order IDs, or payment handles) were confirmed across messages.',
                ],
        suspiciousPatterns: Array.isArray(
          stage2Parsed.structuredSummary?.suspiciousPatterns
        )
          ? stage2Parsed.structuredSummary.suspiciousPatterns
          : sanitizedPatterns.map((p) => p.name),
        missingInformation: Array.isArray(
          stage2Parsed.structuredSummary?.missingInformation
        )
          ? stage2Parsed.structuredSummary.missingInformation
          : [
              'External phone ownership, website registration, and sender identity are not verified.',
            ],
        recommendedSafeNextSteps: Array.isArray(
          stage2Parsed.structuredSummary?.recommendedSafeNextSteps
        )
          ? stage2Parsed.structuredSummary.recommendedSafeNextSteps
          : [],
      };

      const resultCase: InvestigationCase = {
        id: `inv-${Date.now()}`,
        title:
          body.title?.trim() ||
          stage2Parsed.title?.trim() ||
          `Investigation (${validMessages.length} Messages)`,
        createdAt: new Date().toISOString(),
        isFictionalDemo: Boolean(body.isFictionalDemo),
        demoDisclaimer: body.isFictionalDemo
          ? 'FICTIONAL SAMPLE DATA: Analysed live via two-stage Gemini AI. All identifiers in the demo messages are synthetic.'
          : undefined,
        analysisSource: 'live-gemini-ai',
        modelUsed: 'gemini-4-hydrogen',
        analysisPipeline:
          'Stage 1: Isolated per-message extraction -> Stage 2: Cross-message evidence comparison',
        duplicateNotices,
        messages: validMessages,
        extractions: allExtractions,
        nodes: finalGraph.nodes,
        edges: finalGraph.edges,
        report: {
          investigationSummary:
            stage2Parsed.investigationSummary ||
            structuredSummary.whatHappened,
          structuredSummary,
          sharedIndicators: finalGraph.sharedIndicators,
          suspiciousPatterns: sanitizedPatterns,
          unverifiedClaims: (Array.isArray(stage2Parsed.unverifiedClaims)
            ? stage2Parsed.unverifiedClaims
            : []
          ).map((u) => ({
            ...u,
            evidenceLabel: sanitizeEvidenceLabel(
              u.evidenceLabel,
              'Not verified'
            ),
          })),
          riskAssessment: {
            overallRisk: sanitizeRiskLevel(
              stage2Parsed.riskAssessment?.overallRisk
            ),
            riskScore,
            riskScoreExplanation:
              stage2Parsed.riskAssessment?.riskScoreExplanation ||
              'Score reflects observed indicators across submitted messages.',
            riskScoreDisclaimer:
              'This 0–100 score reflects observed risk signals in the submitted text. It is not a guarantee or proof that a message is fraudulent without external verification.',
            rationale: stage2Parsed.riskAssessment?.rationale || '',
            primaryThreats: Array.isArray(
              stage2Parsed.riskAssessment?.primaryThreats
            )
              ? stage2Parsed.riskAssessment.primaryThreats
              : [],
            potentialFinancialImpact:
              stage2Parsed.riskAssessment?.potentialFinancialImpact || '',
          },
          safetyRecommendations: Array.isArray(stage2Parsed.safetyRecommendations)
            ? stage2Parsed.safetyRecommendations.map((r) => ({
                ...r,
                priority:
                  r.priority === 'Immediate' ||
                  r.priority === 'Recommended' ||
                  r.priority === 'Preventive'
                    ? r.priority
                    : 'Recommended',
              }))
            : [],
        },
      };

      res.json(resultCase);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unexpected server error.';
      console.error('SCAMGRAPH analysis error:', err);

      if (
        message.includes('GEMINI_API_KEY') ||
        message.includes('API_KEY_INVALID') ||
        message.includes('PERMISSION_DENIED')
      ) {
        res.status(403).json({
          error:
            'Gemini API key is missing or invalid. Please check your key in the Settings > Secrets panel.',
          code: 'API_KEY_ERROR',
        });
        return;
      }

      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        res.status(429).json({
          error:
            'AI rate limit or quota reached. Please wait a moment and retry, or check your Gemini API quota in Settings > Secrets.',
          code: 'RATE_LIMIT',
        });
        return;
      }

      if (message.includes('503') || message.includes('UNAVAILABLE')) {
        res.status(503).json({
          error:
            'The AI model is temporarily experiencing high demand. Please wait a few seconds and try your analysis again.',
          code: 'MODEL_UNAVAILABLE',
        });
        return;
      }

      res.status(500).json({
        error: `Analysis failed: ${message}`,
        code: 'ANALYSIS_ERROR',
      });
    }
  });

  const httpServer = createHttpServer(app);
  const useHttpsProxyPort = process.env.APP_URL?.startsWith('https://') ?? false;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: {
          server: httpServer,
          clientPort: useHttpsProxyPort ? 443 : PORT,
        },
        hmr: process.env.DISABLE_HMR === 'true' ? false : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('/{*splat}', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`SCAMGRAPH server listening on http://localhost:${PORT}`);
  });
}

startServer();
