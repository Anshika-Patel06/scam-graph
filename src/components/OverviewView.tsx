import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Download,
  FileSearch,
  FileText,
  GitBranch,
  Plus,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type { InvestigationCase, NavSection } from '../types.ts';
import {
  EvidenceLabelText,
  NODE_TYPE_CONFIG,
  RiskInlineTag,
  getRiskLabel,
} from './EntityMeta.tsx';

interface OverviewViewProps {
  investigation: InvestigationCase;
  onNavigate: (section: NavSection) => void;
  onInspectNode: (nodeId: string) => void;
  onRunLiveDemoAnalysis: () => void;
  onDownloadReport: () => void;
  isAnalyzing: boolean;
}

export function OverviewView({
  investigation,
  onNavigate,
  onInspectNode,
  onRunLiveDemoAnalysis,
  onDownloadReport,
  isAnalyzing,
}: OverviewViewProps) {
  const entityCount = investigation.nodes.filter((n) => n.type !== 'message').length;
  const hardIndicators = investigation.report.sharedIndicators.filter(
    (s) => s.isHardIndicator
  );
  const risk = investigation.report.riskAssessment;
  const overallRisk = getRiskLabel(risk.overallRisk);
  const summary = investigation.report.structuredSummary;

  const entityTypeBreakdown = (
    ['phone', 'website', 'payment', 'organisation', 'pattern'] as const
  ).map((t) => ({
    type: t,
    cfg: NODE_TYPE_CONFIG[t],
    count: investigation.nodes.filter((n) => n.type === t).length,
  }));

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-5 sm:p-7">
      {/* Fictional Demo Banner */}
      {investigation.isFictionalDemo && (
        <div className="flex flex-col gap-3 rounded-xl border border-sky-500/30 bg-sky-950/20 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-sky-300">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>Fictional Demo Investigation</span>
              <span className="text-slate-500" aria-hidden="true">
                ·
              </span>
              <span className="font-normal text-slate-300">
                {investigation.analysisSource === 'live-gemini-ai'
                  ? `Analyzed live with ${investigation.modelUsed || 'Gemini AI'}`
                  : 'Pre-loaded sample extraction'}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              {investigation.demoDisclaimer}
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onRunLiveDemoAnalysis}
              disabled={isAnalyzing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/15 px-3.5 py-2 text-xs font-medium text-sky-100 transition-colors hover:bg-sky-500/25 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-3.5 w-3.5 text-sky-300" />
              <span>{isAnalyzing ? 'Running Two-Stage AI...' : 'Run Live AI Analysis'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Duplicate Message Notice */}
      {investigation.duplicateNotices.length > 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-4 text-xs text-amber-200">
          <div className="flex items-center gap-2 font-semibold text-amber-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>Duplicate Messages Handled</span>
          </div>
          <ul className="mt-1.5 space-y-1 text-slate-300">
            {investigation.duplicateNotices.map((d, idx) => (
              <li key={idx}>• {d.note}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Case Hero Header */}
      <div className="flex flex-col gap-4 border-b border-slate-800/80 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className={overallRisk.textClass}>{overallRisk.label}</span>
            <span aria-hidden="true">·</span>
            <span>
              {investigation.analysisSource === 'live-gemini-ai'
                ? 'Two-Stage Live AI Analysis'
                : 'Reference Demo Dataset'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {new Date(investigation.createdAt).toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
            {investigation.title}
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            {investigation.report.investigationSummary}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('graph')}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap shrink-0"
          >
            <GitBranch className="h-4 w-4" />
            <span>Investigation Graph</span>
          </button>
          <button
            type="button"
            onClick={onDownloadReport}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-sky-500/60 hover:text-white whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4 text-sky-400" />
            <span>Download Report</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('new-investigation')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:text-white whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Analyze Messages</span>
          </button>
        </div>
      </div>

      {/* Risk Score (0-100) + Key Metrics Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-800/90 bg-[#0B1222]/90 p-5 lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-400">
                Observed Risk Indicator Score
              </div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="font-mono text-3xl font-bold text-slate-50 tabular-nums">
                  {risk.riskScore}
                </span>
                <span className="font-mono text-sm text-slate-500">/ 100</span>
              </div>
            </div>
            <RiskInlineTag risk={risk.overallRisk} />
          </div>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${risk.riskScore}%`,
                backgroundColor: overallRisk.dotColor,
              }}
            />
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-300">
            {risk.riskScoreExplanation}
          </p>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
            {risk.riskScoreDisclaimer}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:col-span-7">
          <div className="rounded-xl border border-slate-800/90 bg-[#0B1222]/90 p-4">
            <div className="text-xs text-slate-400">Submitted Messages</div>
            <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-50 tabular-nums">
              {investigation.messages.length}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              Analyzed individually first
            </div>
          </div>

          <div className="rounded-xl border border-slate-800/90 bg-[#0B1222]/90 p-4">
            <div className="text-xs text-slate-400">Extracted Entities</div>
            <div className="mt-1.5 font-mono text-2xl font-semibold text-sky-300 tabular-nums">
              {entityCount}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              Phones, domains, payments & patterns
            </div>
          </div>

          <div className="rounded-xl border border-slate-800/90 bg-[#0B1222]/90 p-4">
            <div className="text-xs text-slate-400">Verified Graph Links</div>
            <div className="mt-1.5 font-mono text-2xl font-semibold text-violet-300 tabular-nums">
              {investigation.edges.length}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              Direct supporting evidence only
            </div>
          </div>

          <div className="rounded-xl border border-slate-800/90 bg-[#0B1222]/90 p-4">
            <div className="text-xs text-slate-400">Cross-Message Links</div>
            <div className="mt-1.5 font-mono text-2xl font-semibold text-amber-300 tabular-nums">
              {hardIndicators.length}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              Shared technical indicators
            </div>
          </div>
        </div>
      </div>

      {/* 6-Part Investigation Summary */}
      <div className="rounded-xl border border-slate-800/90 bg-[#0B1222]/90 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3.5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-100">
              Investigation Summary
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Structured breakdown separating confirmed evidence from missing information
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300 whitespace-nowrap shrink-0"
          >
            <span>Open Full Report</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-sky-300">
              What Happened
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              {summary.whatHappened}
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-sky-300">
              Important Entities
            </div>
            <ul className="space-y-1 text-xs text-slate-300">
              {summary.importantEntities.length === 0 ? (
                <li className="text-slate-500">No concrete entities extracted.</li>
              ) : (
                summary.importantEntities.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))
              )}
            </ul>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-violet-300">
              Connections Found
            </div>
            <ul className="space-y-1 text-xs text-slate-300">
              {summary.connectionsFound.map((item, i) => (
                <li key={i}>• {item}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-amber-300">
              Suspicious Patterns
            </div>
            <ul className="space-y-1 text-xs text-slate-300">
              {summary.suspiciousPatterns.length === 0 ? (
                <li className="text-slate-500">No suspicious patterns flagged.</li>
              ) : (
                summary.suspiciousPatterns.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))
              )}
            </ul>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-slate-300">
              Missing Information
            </div>
            <ul className="space-y-1 text-xs text-slate-400">
              {summary.missingInformation.map((item, i) => (
                <li key={i}>• {item}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-emerald-300">
              Recommended Safe Next Steps
            </div>
            <ul className="space-y-1 text-xs text-slate-300">
              {summary.recommendedSafeNextSteps.map((item, i) => (
                <li key={i}>• {item}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Main Split: Shared Indicators & Entity Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-800/90 bg-[#0B1222]/90 p-5 lg:col-span-2">
          <div className="flex items-center justify-between gap-4 border-b border-slate-800/80 pb-3.5">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-100">
                Direct Supporting Connections
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Cross-message links backed by verbatim overlapping identifiers
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('graph')}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300 whitespace-nowrap shrink-0"
            >
              <span>Inspect Graph</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {investigation.report.sharedIndicators.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No shared technical indicators appear across multiple distinct messages in this case.
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-800/70">
              {investigation.report.sharedIndicators.map((item) => {
                const matchingNode = investigation.nodes.find(
                  (n) =>
                    n.label.toLowerCase() === item.indicator.toLowerCase() ||
                    n.metadata.some(
                      (m) => m.value.toLowerCase() === item.indicator.toLowerCase()
                    )
                );
                return (
                  <div
                    key={`${item.entityType}-${item.indicator}`}
                    className="flex flex-col gap-2 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-semibold text-sky-300">
                          {item.indicator}
                        </span>
                        <span className="text-slate-600" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-300">{item.entityType}</span>
                        <span className="text-slate-600" aria-hidden="true">
                          ·
                        </span>
                        <EvidenceLabelText label={item.evidenceLabel} />
                      </div>
                      <p className="text-xs leading-relaxed text-slate-300">
                        {item.significance}
                      </p>
                      {item.evidenceQuotes?.length > 0 && (
                        <div className="space-y-1">
                          {item.evidenceQuotes.map((q, idx) => (
                            <div
                              key={idx}
                              className="font-mono text-[11px] text-slate-400"
                            >
                              {q}
                            </div>
                          ))}
                        </div>
                      )}
                      <p className="text-[11px] text-amber-300/90">
                        {item.cautionNote}
                      </p>
                    </div>

                    {matchingNode && (
                      <button
                        type="button"
                        onClick={() => onInspectNode(matchingNode.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-500/60 hover:text-sky-200 whitespace-nowrap shrink-0"
                      >
                        <span>Focus Node</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0B1222]/90 p-5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-100">
              Entity Distribution
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Breakdown of extracted graph node types
            </p>

            <div className="mt-4 space-y-3">
              {entityTypeBreakdown.map(({ type, cfg, count }) => {
                const Icon = cfg.Icon;
                return (
                  <div
                    key={type}
                    className="flex items-center justify-between border-b border-slate-800/60 pb-2.5 last:border-b-0 last:pb-0"
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`flex h-7 w-7 items-center justify-center rounded-md ${cfg.iconBgClass}`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <span className="text-xs font-medium text-slate-200">
                        {cfg.pluralLabel}
                      </span>
                    </div>
                    <span className="font-mono text-sm font-semibold text-slate-100 tabular-nums">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5 space-y-2 border-t border-slate-800/80 pt-4">
            <button
              type="button"
              onClick={() => onNavigate('evidence')}
              className="flex w-full items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:border-sky-500/50"
            >
              <span className="flex items-center gap-2">
                <FileSearch className="h-4 w-4 text-sky-400" />
                <span>Open Evidence Explorer</span>
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="flex w-full items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:border-violet-500/50"
            >
              <span className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-violet-400" />
                <span>View Full AI Report & Export</span>
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
            </button>
          </div>
        </div>
      </div>

      {/* Messages Summary Table */}
      <div className="rounded-xl border border-slate-800/90 bg-[#0B1222]/90 p-5">
        <div className="flex items-center justify-between gap-4 border-b border-slate-800/80 pb-3.5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-100">
              Individual Message Assessments ({investigation.messages.length})
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Stage 1 analyzes each message independently before cross-message comparison
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('evidence')}
            className="text-xs font-medium text-sky-400 hover:text-sky-300 whitespace-nowrap shrink-0"
          >
            View All Evidence
          </button>
        </div>

        <div className="mt-4 divide-y divide-slate-800/70">
          {investigation.messages.map((msg) => {
            const ext = investigation.extractions.find(
              (e) => e.messageId === msg.id
            );
            return (
              <div
                key={msg.id}
                className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span className="font-mono font-semibold text-sky-300">
                      {msg.label}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{msg.channel}</span>
                    {msg.sender && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-slate-300">
                          {msg.sender}
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <RiskInlineTag risk={ext?.riskLevel} />
                    {ext && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-slate-300 tabular-nums">
                          Score: {ext.messageRiskScore}/100
                        </span>
                      </>
                    )}
                    {ext?.clarityStatus === 'unclear' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-300">Unclear message</span>
                      </>
                    )}
                  </div>
                  <p className="text-xs leading-relaxed text-slate-200">
                    {msg.content}
                  </p>
                  {ext?.clarityNote && (
                    <p className="text-[11px] text-amber-300">
                      Note: {ext.clarityNote}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onInspectNode(msg.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-500/60 hover:text-sky-200 whitespace-nowrap shrink-0"
                  >
                    <span>Focus in Graph</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Primary Risk Assessment */}
      <div className="rounded-xl border border-rose-500/25 bg-rose-950/10 p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <div className="space-y-1">
            <div className="text-xs font-semibold text-rose-300">
              Risk Assessment Rationale
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              {investigation.report.riskAssessment.rationale}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
