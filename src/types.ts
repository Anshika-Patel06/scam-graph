export type MessageChannel =
  | 'SMS'
  | 'WhatsApp'
  | 'Email'
  | 'Delivery Notification';

export type RiskLevel = 'critical' | 'high' | 'medium' | 'low';

export type GraphNodeType =
  | 'message'
  | 'phone'
  | 'organisation'
  | 'website'
  | 'payment'
  | 'pattern';

export type EvidenceLabel =
  | 'Confirmed from message'
  | 'Suspicious indicator'
  | 'AI-generated hypothesis'
  | 'Not verified';

export type ConfidenceStatus = EvidenceLabel;

export type NavSection =
  | 'overview'
  | 'new-investigation'
  | 'graph'
  | 'evidence'
  | 'patterns'
  | 'reports';

export interface InvestigationMessageInput {
  id: string;
  label: string;
  channel: MessageChannel;
  sender: string;
  receivedAt: string;
  content: string;
}

export interface ExtractedPhone {
  value: string;
  normalized: string;
  role: string;
  evidenceQuote: string;
  evidenceLabel: EvidenceLabel;
}

export interface ExtractedUrl {
  url: string;
  domain: string;
  isSuspiciousLookalike: boolean;
  reason: string;
  evidenceQuote: string;
  evidenceLabel: EvidenceLabel;
}

export interface ExtractedBrand {
  name: string;
  likelyImpersonated: boolean;
  context: string;
  evidenceQuote: string;
  evidenceLabel: EvidenceLabel;
}

export interface ExtractedPayment {
  id: string;
  amount: string;
  currency: string;
  method: string;
  recipientIdentifier: string;
  reason: string;
  evidenceQuote: string;
  evidenceLabel: EvidenceLabel;
}

export interface ExtractedOrderRef {
  referenceId: string;
  context: string;
  evidenceQuote: string;
  evidenceLabel: EvidenceLabel;
}

export interface SuspiciousInstruction {
  instruction: string;
  riskReason: string;
  evidenceQuote: string;
  evidenceLabel: EvidenceLabel;
}

export interface IndicatorPhrase {
  type: 'urgency' | 'impersonation' | 'pressure';
  phrase: string;
  explanation: string;
  evidenceLabel: EvidenceLabel;
}

export interface MessageExtraction {
  messageId: string;
  clarityStatus: 'clear' | 'unclear';
  clarityNote?: string;
  summary: string;
  riskLevel: RiskLevel;
  messageRiskScore: number;
  phoneNumbers: ExtractedPhone[];
  urlsAndDomains: ExtractedUrl[];
  mentionedBrands: ExtractedBrand[];
  paymentRequests: ExtractedPayment[];
  orderReferences: ExtractedOrderRef[];
  suspiciousInstructions: SuspiciousInstruction[];
  urgencyAndImpersonation: IndicatorPhrase[];
  scamCategories: string[];
  unverifiedClaims: string[];
}

export interface GraphEntityNode {
  id: string;
  type: GraphNodeType;
  label: string;
  sublabel: string;
  riskLevel?: RiskLevel;
  confidence: EvidenceLabel;
  sourceMessageIds: string[];
  details: string;
  metadata: {
    key: string;
    value: string;
  }[];
}

export interface GraphEvidenceEdge {
  id: string;
  source: string;
  target: string;
  relationshipType: string;
  label: string;
  evidenceQuote: string;
  sourceMessageId: string;
  confidence: EvidenceLabel;
  cautionNote?: string;
}

export interface SharedIndicator {
  indicator: string;
  entityType: string;
  sharedAcrossMessageIds: string[];
  isHardIndicator: boolean;
  evidenceLabel: EvidenceLabel;
  evidenceQuotes: string[];
  significance: string;
  cautionNote: string;
}

export interface DetectedScamPattern {
  id: string;
  name: string;
  category: string;
  severity: RiskLevel;
  evidenceLabel: EvidenceLabel;
  description: string;
  messageIds: string[];
  evidenceQuotes: string[];
}

export interface UnverifiedClaimItem {
  claim: string;
  messageId: string;
  evidenceLabel: EvidenceLabel;
  reasonUnverified: string;
}

export interface SafetyRecommendation {
  title: string;
  action: string;
  priority: 'Immediate' | 'Recommended' | 'Preventive';
  indiaHelplineRef?: string;
}

export interface StructuredInvestigationSummary {
  whatHappened: string;
  importantEntities: string[];
  connectionsFound: string[];
  suspiciousPatterns: string[];
  missingInformation: string[];
  recommendedSafeNextSteps: string[];
}

export interface DuplicateMessageNotice {
  duplicateLabel: string;
  originalLabel: string;
  note: string;
}

export interface InvestigationReport {
  investigationSummary: string;
  structuredSummary: StructuredInvestigationSummary;
  sharedIndicators: SharedIndicator[];
  suspiciousPatterns: DetectedScamPattern[];
  unverifiedClaims: UnverifiedClaimItem[];
  riskAssessment: {
    overallRisk: RiskLevel;
    riskScore: number;
    riskScoreExplanation: string;
    riskScoreDisclaimer: string;
    rationale: string;
    primaryThreats: string[];
    potentialFinancialImpact: string;
  };
  safetyRecommendations: SafetyRecommendation[];
}

export interface InvestigationCase {
  id: string;
  title: string;
  createdAt: string;
  isFictionalDemo: boolean;
  demoDisclaimer?: string;
  analysisSource: 'fictional-demo-baseline' | 'live-gemini-ai';
  modelUsed?: string;
  analysisPipeline?: string;
  duplicateNotices: DuplicateMessageNotice[];
  messages: InvestigationMessageInput[];
  extractions: MessageExtraction[];
  nodes: GraphEntityNode[];
  edges: GraphEvidenceEdge[];
  report: InvestigationReport;
}
