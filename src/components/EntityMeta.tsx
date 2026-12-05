import {
  AlertTriangle,
  Building2,
  CreditCard,
  Globe,
  MessageSquareWarning,
  Phone,
  ShieldAlert,
} from 'lucide-react';
import type { EvidenceLabel, GraphNodeType, RiskLevel } from '../types.ts';

export const NODE_TYPE_CONFIG: Record<
  GraphNodeType,
  {
    label: string;
    pluralLabel: string;
    accentHex: string;
    borderClass: string;
    bgClass: string;
    textClass: string;
    iconBgClass: string;
    Icon: typeof MessageSquareWarning;
  }
> = {
  message: {
    label: 'Message',
    pluralLabel: 'Messages',
    accentHex: '#38bdf8',
    borderClass: 'border-sky-500/45',
    bgClass: 'bg-[#0B1528]/95',
    textClass: 'text-sky-300',
    iconBgClass: 'bg-sky-500/15 text-sky-400',
    Icon: MessageSquareWarning,
  },
  phone: {
    label: 'Phone Number',
    pluralLabel: 'Phone Numbers',
    accentHex: '#fbbf24',
    borderClass: 'border-amber-500/45',
    bgClass: 'bg-[#17130B]/95',
    textClass: 'text-amber-300',
    iconBgClass: 'bg-amber-500/15 text-amber-400',
    Icon: Phone,
  },
  organisation: {
    label: 'Organisation',
    pluralLabel: 'Organisations',
    accentHex: '#94a3b8',
    borderClass: 'border-slate-500/45',
    bgClass: 'bg-[#111827]/95',
    textClass: 'text-slate-300',
    iconBgClass: 'bg-slate-500/15 text-slate-300',
    Icon: Building2,
  },
  website: {
    label: 'Website',
    pluralLabel: 'Websites',
    accentHex: '#22d3ee',
    borderClass: 'border-cyan-400/50',
    bgClass: 'bg-[#091824]/95',
    textClass: 'text-cyan-300',
    iconBgClass: 'bg-cyan-500/15 text-cyan-300',
    Icon: Globe,
  },
  payment: {
    label: 'Payment Request',
    pluralLabel: 'Payment Requests',
    accentHex: '#fb7185',
    borderClass: 'border-rose-500/50',
    bgClass: 'bg-[#1B0D16]/95',
    textClass: 'text-rose-300',
    iconBgClass: 'bg-rose-500/15 text-rose-400',
    Icon: CreditCard,
  },
  pattern: {
    label: 'Scam Pattern',
    pluralLabel: 'Scam Patterns',
    accentHex: '#a78bfa',
    borderClass: 'border-violet-500/50',
    bgClass: 'bg-[#140F28]/95',
    textClass: 'text-violet-300',
    iconBgClass: 'bg-violet-500/15 text-violet-400',
    Icon: ShieldAlert,
  },
};

export function getRiskLabel(risk?: RiskLevel): {
  label: string;
  textClass: string;
  dotColor: string;
} {
  switch (risk) {
    case 'critical':
      return {
        label: 'Critical Risk',
        textClass: 'text-rose-400',
        dotColor: '#f43f5e',
      };
    case 'high':
      return {
        label: 'High Risk',
        textClass: 'text-orange-400',
        dotColor: '#fb923c',
      };
    case 'medium':
      return {
        label: 'Medium Risk',
        textClass: 'text-amber-300',
        dotColor: '#fbbf24',
      };
    case 'low':
    default:
      return {
        label: 'Low Risk',
        textClass: 'text-emerald-400',
        dotColor: '#34d399',
      };
  }
}

export function getConfidenceStyle(label: EvidenceLabel): {
  textClass: string;
  description: string;
} {
  switch (label) {
    case 'Confirmed from message':
      return {
        textClass: 'text-sky-300',
        description:
          'Directly extracted verbatim from the submitted message text or sender header.',
      };
    case 'Suspicious indicator':
      return {
        textClass: 'text-amber-300',
        description:
          'Observable warning signal in message phrasing, domain structure, or payment demand.',
      };
    case 'AI-generated hypothesis':
      return {
        textClass: 'text-violet-300',
        description:
          'Analytical interpretation inferred by AI from context; not independently proven.',
      };
    case 'Not verified':
    default:
      return {
        textClass: 'text-slate-400',
        description:
          'External ownership, authenticity, or factual claim has not been verified by any external source.',
      };
  }
}

export function RiskInlineTag({ risk }: { risk?: RiskLevel }) {
  const info = getRiskLabel(risk);
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${info.textClass}`}>
      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
      <span>{info.label}</span>
    </span>
  );
}

export function EvidenceLabelText({ label }: { label: EvidenceLabel }) {
  const style = getConfidenceStyle(label);
  return <span className={`text-xs font-medium ${style.textClass}`}>{label}</span>;
}
