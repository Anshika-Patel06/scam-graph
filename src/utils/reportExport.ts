import type { InvestigationCase } from '../types.ts';
import { NODE_TYPE_CONFIG } from '../components/EntityMeta.tsx';

export function buildMarkdownReport(investigation: InvestigationCase): string {
  const msgMap = new Map(investigation.messages.map((m) => [m.id, m]));
  const nodeMap = new Map(investigation.nodes.map((n) => [n.id, n]));
  const r = investigation.report;
  const s = r.structuredSummary;

  const lines: string[] = [
    `# SCAMGRAPH Investigation Report`,
    ``,
    `**Case Title:** ${investigation.title}`,
    `**Generated:** ${new Date(investigation.createdAt).toLocaleString('en-IN')}`,
    `**Data Classification:** ${
      investigation.isFictionalDemo
        ? 'FICTIONAL DEMO CASE'
        : 'User-Submitted Evidence'
    }`,
    `**Analysis Pipeline:** ${
      investigation.analysisPipeline ||
      'Per-message extraction + cross-message comparison'
    }`,
    `**Risk Indicator Score:** ${r.riskAssessment.riskScore} / 100 (${r.riskAssessment.overallRisk.toUpperCase()})`,
    `> *Disclaimer:* ${r.riskAssessment.riskScoreDisclaimer}`,
    ``,
    `---`,
    ``,
    `## 1. Investigation Summary`,
    ``,
    `### What Happened`,
    s.whatHappened,
    ``,
    `### Important Entities`,
    ...(s.importantEntities.length > 0
      ? s.importantEntities.map((item) => `- ${item}`)
      : ['- No concrete entities extracted.']),
    ``,
    `### Connections Found`,
    ...s.connectionsFound.map((item) => `- ${item}`),
    ``,
    `### Suspicious Patterns`,
    ...(s.suspiciousPatterns.length > 0
      ? s.suspiciousPatterns.map((item) => `- ${item}`)
      : ['- No distinct suspicious patterns flagged.']),
    ``,
    `### Missing Information`,
    ...s.missingInformation.map((item) => `- ${item}`),
    ``,
    `### Recommended Safe Next Steps`,
    ...s.recommendedSafeNextSteps.map((item) => `- ${item}`),
    ``,
    ...(investigation.duplicateNotices.length > 0
      ? [
          `### Duplicate Messages Detected`,
          ...investigation.duplicateNotices.map((d) => `- ${d.note}`),
          ``,
        ]
      : []),
    `## 2. Per-Message Isolated Assessments`,
    ...investigation.messages.map((m) => {
      const ext = investigation.extractions.find((e) => e.messageId === m.id);
      return [
        `### ${m.label} (${m.channel}${m.sender ? ` · Sender: ${m.sender}` : ''})`,
        `- **Clarity:** ${ext?.clarityStatus === 'unclear' ? 'Unclear' : 'Clear'}${ext?.clarityNote ? ` — ${ext.clarityNote}` : ''}`,
        `- **Message Risk Score:** ${ext?.messageRiskScore ?? 0}/100 (${ext?.riskLevel ?? 'low'})`,
        `- **Summary:** ${ext?.summary || 'N/A'}`,
        `- **Original Text:** \`${m.content}\``,
      ].join('\n');
    }),
    ``,
    `## 3. Extracted Entities & Evidence Labels`,
    ...(['phone', 'website', 'payment', 'organisation', 'pattern'] as const).flatMap(
      (type) => {
        const items = investigation.nodes.filter((n) => n.type === type);
        const label = NODE_TYPE_CONFIG[type].pluralLabel;
        if (items.length === 0) return [`- **${label}:** None`];
        return [
          `### ${label} (${items.length})`,
          ...items.map(
            (item) =>
              `- **${item.label}** (${item.sublabel}) — **Evidence Label:** *${item.confidence}*`
          ),
        ];
      }
    ),
    ``,
    `## 4. Direct Supporting Connections`,
    ...(r.sharedIndicators.length === 0
      ? ['No direct technical connections were confirmed across separate messages.']
      : r.sharedIndicators.map(
          (ind) =>
            `- **${ind.indicator}** (${ind.entityType} · *${ind.evidenceLabel}*) — Shared across ${ind.sharedAcrossMessageIds
              .map((id) => msgMap.get(id)?.label || id)
              .join(', ')}\n  - ${ind.significance}\n  - *Evidence:* ${ind.evidenceQuotes.join(' | ')}\n  - *Caution:* ${ind.cautionNote}`
        )),
    ``,
    `## 5. Suspicious Patterns`,
    ...(r.suspiciousPatterns.length === 0
      ? ['No distinct scam patterns detected.']
      : r.suspiciousPatterns.map(
          (p) =>
            `- **${p.name}** (${p.category} · Severity: ${p.severity} · *${p.evidenceLabel}*)\n  - ${p.description}\n  - Messages: ${p.messageIds
              .map((id) => msgMap.get(id)?.label || id)
              .join(', ')}`
        )),
    ``,
    `## 6. Graph Evidence Log`,
    ...investigation.edges.map((e) => {
      const src = nodeMap.get(e.source)?.label || e.source;
      const tgt = nodeMap.get(e.target)?.label || e.target;
      const msg = msgMap.get(e.sourceMessageId)?.label || e.sourceMessageId;
      return `- **${src}** → *${e.label}* → **${tgt}** (${msg} · *${e.confidence}*)\n  - Quote: \`"${e.evidenceQuote}"\``;
    }),
    ``,
    `## 7. Unverified Claims`,
    ...(r.unverifiedClaims.length === 0
      ? ['No unverified claims logged.']
      : r.unverifiedClaims.map(
          (u) =>
            `- **${msgMap.get(u.messageId)?.label || u.messageId}** (*${u.evidenceLabel}*): ${u.claim}\n  - *Why unverified:* ${u.reasonUnverified}`
        )),
    ``,
    `## 8. Risk Score & Safety Recommendations`,
    `- **Score:** ${r.riskAssessment.riskScore}/100 (${r.riskAssessment.overallRisk.toUpperCase()})`,
    `- **Explanation:** ${r.riskAssessment.riskScoreExplanation}`,
    `- **Disclaimer:** ${r.riskAssessment.riskScoreDisclaimer}`,
    `- **Potential Financial Impact:** ${r.riskAssessment.potentialFinancialImpact}`,
    ``,
    ...r.safetyRecommendations.map(
      (rec) =>
        `- **[${rec.priority}] ${rec.title}:** ${rec.action}${
          rec.indiaHelplineRef ? ` (Helpline: ${rec.indiaHelplineRef})` : ''
        }`
    ),
  ];

  return lines.join('\n');
}

export function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadInvestigationMarkdown(investigation: InvestigationCase) {
  const md = buildMarkdownReport(investigation);
  const safeSlug = investigation.id.replace(/[^a-z0-9-_]/gi, '-');
  triggerFileDownload(
    md,
    `SCAMGRAPH-Report-${safeSlug}.md`,
    'text/markdown;charset=utf-8'
  );
}
