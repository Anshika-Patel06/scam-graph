import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileCode2,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import type { InvestigationCase } from '../types.ts';
import {
  EvidenceLabelText,
  NODE_TYPE_CONFIG,
  RiskInlineTag,
  getRiskLabel,
} from './EntityMeta.tsx';
import {
  downloadInvestigationMarkdown,
  triggerFileDownload,
} from '../utils/reportExport.ts';

interface ReportsViewProps {
  investigation: InvestigationCase;
}

export function ReportsView({ investigation }: ReportsViewProps) {
  const r = investigation.report;
  const s = r.structuredSummary;
  const overall = getRiskLabel(r.riskAssessment.overallRisk);
  const msgMap = new Map(investigation.messages.map((m) => [m.id, m]));
  const nodeMap = new Map(investigation.nodes.map((n) => [n.id, n]));

  const entityGroups = (
    ['phone', 'website', 'payment', 'organisation', 'pattern'] as const
  ).map((type) => ({
    type,
    cfg: NODE_TYPE_CONFIG[type],
    items: investigation.nodes.filter((n) => n.type === type),
  }));

  const handleDownloadJson = () => {
    const safeSlug = investigation.id.replace(/[^a-z0-9-_]/gi, '-');
    triggerFileDownload(
      JSON.stringify(investigation, null, 2),
      `SCAMGRAPH-Case-${safeSlug}.json`,
      'application/json;charset=utf-8'
    );
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-5 sm:p-7">
      {/* Header + Export Controls */}
      <div className="flex flex-col gap-4 border-b border-slate-800/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className={overall.textClass}>{overall.label}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-slate-200 tabular-nums">
              Risk Score: {r.riskAssessment.riskScore}/100
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {investigation.isFictionalDemo
                ? 'Fictional Demo Case'
                : 'AI Investigation Report'}
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-50">
            Investigation Report
          </h1>
          <p className="mt-1 text-xs text-slate-400">{investigation.title}</p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => downloadInvestigationMarkdown(investigation)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Generate & Download Report (.md)</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/80 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:text-white whitespace-nowrap shrink-0"
          >
            <FileCode2 className="h-3.5 w-3.5" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/80 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:text-white whitespace-nowrap shrink-0"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* 1. Investigation Summary (6 structured parts) */}
      <section className="rounded-xl border border-slate-800/90 bg-[#0B1222]/90 p-5 space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-100">
          01. Investigation Summary
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-slate-800/80 bg-[#060A14] p-3.5 md:col-span-2">
            <div className="text-xs font-semibold text-sky-300">
              What Happened
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
              {s.whatHappened}
            </p>
          </div>

          <div className="rounded-lg border border-slate-800/80 bg-[#060A14] p-3.5">
            <div className="text-xs font-semibold text-sky-300">
              Important Entities
            </div>
            <ul className="mt-2 space-y-1 text-xs text-slate-300">
              {s.importantEntities.length === 0 ? (
                <li className="text-slate-500">None extracted</li>
              ) : (
                s.importantEntities.map((item, i) => <li key={i}>• {item}</li>)
              )}
            </ul>
          </div>

          <div className="rounded-lg border border-slate-800/80 bg-[#060A14] p-3.5">
            <div className="text-xs font-semibold text-violet-300">
              Connections Found
            </div>
            <ul className="mt-2 space-y-1 text-xs text-slate-300">
              {s.connectionsFound.map((item, i) => (
                <li key={i}>• {item}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-slate-800/80 bg-[#060A14] p-3.5">
            <div className="text-xs font-semibold text-amber-300">
              Suspicious Patterns
            </div>
            <ul className="mt-2 space-y-1 text-xs text-slate-300">
              {s.suspiciousPatterns.length === 0 ? (
                <li className="text-slate-500">None flagged</li>
              ) : (
                s.suspiciousPatterns.map((item, i) => <li key={i}>• {item}</li>)
              )}
            </ul>
          </div>

          <div className="rounded-lg border border-slate-800/80 bg-[#060A14] p-3.5">
            <div className="text-xs font-semibold text-slate-300">
              Missing Information
            </div>
            <ul className="mt-2 space-y-1 text-xs text-slate-400">
              {s.missingInformation.map((item, i) => (
                <li key={i}>• {item}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-slate-800/80 bg-[#060A14] p-3.5 md:col-span-2">
            <div className="text-xs font-semibold text-emerald-300">
              Recommended Safe Next Steps
            </div>
            <ul className="mt-2 space-y-1 text-xs text-slate-300">
              {s.recommendedSafeNextSteps.map((item, i) => (
                <li key={i}>• {item}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 2. Extracted Entities */}
      <section className="rounded-xl border border-slate-800/90 bg-[#0B1222]/90 p-5">
        <h2 className="font-display text-base font-semibold text-slate-100">
          02. Extracted Entities
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {entityGroups.map(({ type, cfg, items }) => (
            <div
              key={type}
              className="rounded-lg border border-slate-800/80 bg-[#060A14] p-3.5"
            >
              <div className={`text-xs font-semibold ${cfg.textClass}`}>
                {cfg.pluralLabel} ({items.length})
              </div>
              {items.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">None extracted</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {items.map((item) => (
                    <li key={item.id} className="text-xs text-slate-200">
                      <span className="font-mono text-slate-100">
                        {item.label}
                      </span>{' '}
                      <span className="text-slate-600">·</span>{' '}
                      <EvidenceLabelText label={item.confidence} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 3. Shared Indicators */}
      <section className="rounded-xl border border-slate-800/90 bg-[#0B1222]/90 p-5">
        <h2 className="font-display text-base font-semibold text-slate-100">
          03. Direct Supporting Connections
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Overlaps verified verbatim across distinct messages (separate from brand mentions)
        </p>
        {r.sharedIndicators.length === 0 ? (
          <p className="mt-3 text-xs text-slate-400">
            No shared technical indicators detected across distinct messages.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-800/70">
            {r.sharedIndicators.map((ind, idx) => (
              <div key={idx} className="py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono font-semibold text-sky-300">
                    {ind.indicator}
                  </span>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-slate-300">{ind.entityType}</span>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <EvidenceLabelText label={ind.evidenceLabel} />
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono text-slate-400">
                    {ind.sharedAcrossMessageIds
                      .map((id) => msgMap.get(id)?.label || id)
                      .join(', ')}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {ind.significance}
                </p>
                <p className="mt-1 text-[11px] text-amber-300/90">
                  {ind.cautionNote}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4. Suspicious Patterns */}
      <section className="rounded-xl border border-slate-800/90 bg-[#0B1222]/90 p-5">
        <h2 className="font-display text-base font-semibold text-slate-100">
          04. Suspicious Patterns
        </h2>
        {r.suspiciousPatterns.length === 0 ? (
          <p className="mt-3 text-xs text-slate-400">
            No distinct scam patterns flagged.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-800/70">
            {r.suspiciousPatterns.map((p) => (
              <div key={p.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-100">
                      {p.name}
                    </span>
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <EvidenceLabelText label={p.evidenceLabel} />
                  </div>
                  <RiskInlineTag risk={p.severity} />
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {p.description}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 5. Evidence */}
      <section className="rounded-xl border border-slate-800/90 bg-[#0B1222]/90 p-5">
        <h2 className="font-display text-base font-semibold text-slate-100">
          05. Graph Evidence Log ({investigation.edges.length} Links)
        </h2>
        <div className="mt-4 divide-y divide-slate-800/70">
          {investigation.edges.map((e) => (
            <div key={e.id} className="py-2.5 text-xs first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center gap-2 text-slate-200">
                <span className="font-medium">
                  {nodeMap.get(e.source)?.label || e.source}
                </span>
                <span className="text-sky-400">→ {e.label} →</span>
                <span className="font-medium">
                  {nodeMap.get(e.target)?.label || e.target}
                </span>
                <span className="text-slate-500">
                  ({msgMap.get(e.sourceMessageId)?.label || e.sourceMessageId})
                </span>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <EvidenceLabelText label={e.confidence} />
              </div>
              <div className="mt-1 font-mono text-[11px] text-slate-400">
                "{e.evidenceQuote}"
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Unverified Claims */}
      <section className="rounded-xl border border-slate-800/90 bg-[#0B1222]/90 p-5">
        <h2 className="font-display text-base font-semibold text-slate-100">
          06. Unverified Claims
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Assertions in the submitted text that have not been verified externally
        </p>
        {r.unverifiedClaims.length === 0 ? (
          <p className="mt-3 text-xs text-slate-400">
            No unverified claims logged.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {r.unverifiedClaims.map((u, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-slate-800 bg-[#060A14] p-3 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-amber-200">
                    {msgMap.get(u.messageId)?.label || u.messageId}: {u.claim}
                  </span>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <EvidenceLabelText label={u.evidenceLabel} />
                </div>
                <div className="mt-1 text-slate-400">{u.reasonUnverified}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 7. Risk Score & Assessment */}
      <section className="rounded-xl border border-rose-500/30 bg-rose-950/10 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-slate-100">
            <AlertTriangle className="h-4 w-4 text-rose-400" />
            <span>07. Risk Assessment & Indicator Score</span>
          </h2>
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-bold text-slate-100 tabular-nums">
              {r.riskAssessment.riskScore} / 100
            </span>
            <RiskInlineTag risk={r.riskAssessment.overallRisk} />
          </div>
        </div>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-200">
          {r.riskAssessment.riskScoreExplanation}
        </p>
        <p className="mt-1.5 text-xs text-amber-300/90">
          {r.riskAssessment.riskScoreDisclaimer}
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <div className="text-xs font-semibold text-slate-300">
              Primary Threats
            </div>
            <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
              {r.riskAssessment.primaryThreats.map((threat, i) => (
                <li key={i}>• {threat}</li>
              ))}
            </ul>
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-300">
              Potential Financial & Data Exposure
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              {r.riskAssessment.potentialFinancialImpact}
            </p>
          </div>
        </div>
      </section>

      {/* 8. Safety Recommendations */}
      <section className="rounded-xl border border-emerald-500/25 bg-emerald-950/10 p-5">
        <h2 className="flex items-center gap-2 font-display text-base font-semibold text-slate-100">
          <ShieldCheck className="h-4.5 w-4.5 text-emerald-400" />
          <span>08. Safety Recommendations</span>
        </h2>
        <div className="mt-4 space-y-3">
          {r.safetyRecommendations.map((rec, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-slate-800 bg-[#060A14] p-3.5"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <span className="font-semibold text-slate-100">
                  {rec.title}
                </span>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="text-sky-300">{rec.priority}</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                {rec.action}
              </p>
              {rec.indiaHelplineRef && (
                <div className="mt-1.5 font-mono text-[11px] text-emerald-300">
                  Reporting Channels: {rec.indiaHelplineRef}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
