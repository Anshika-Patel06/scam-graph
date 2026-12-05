import {
  ArrowRight,
  Clock,
  Quote,
  ShieldAlert,
  UserX,
} from 'lucide-react';
import type { InvestigationCase } from '../types.ts';
import { EvidenceLabelText, RiskInlineTag } from './EntityMeta.tsx';

interface ScamPatternsViewProps {
  investigation: InvestigationCase;
  onInspectNode: (nodeId: string) => void;
}

export function ScamPatternsView({
  investigation,
  onInspectNode,
}: ScamPatternsViewProps) {
  const patterns = investigation.report.suspiciousPatterns;
  const msgLookup = new Map(investigation.messages.map((m) => [m.id, m]));

  const allTactics = investigation.extractions.flatMap((ext) => {
    const msg = msgLookup.get(ext.messageId);
    return ext.urgencyAndImpersonation.map((t) => ({
      ...t,
      messageId: ext.messageId,
      messageLabel: msg?.label || ext.messageId,
      channel: msg?.channel || 'Message',
    }));
  });

  const categoryStats = new Map<string, string[]>();
  for (const ext of investigation.extractions) {
    const msgLabel = msgLookup.get(ext.messageId)?.label || ext.messageId;
    for (const cat of ext.scamCategories) {
      const list = categoryStats.get(cat) || [];
      if (!list.includes(msgLabel)) list.push(msgLabel);
      categoryStats.set(cat, list);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 p-5 sm:p-7">
      <div className="border-b border-slate-800/80 pb-5">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50">
          Scam Patterns
        </h1>
        <p className="mt-1.5 text-sm text-slate-300">
          Pressure tactics, behavioral patterns, and fraud categories detected
          across the submitted investigation messages, each tagged with its
          evidence label.
        </p>
      </div>

      <div className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-slate-100">
          Active Behavioral Patterns ({patterns.length})
        </h2>

        {patterns.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-[#0B1222]/90 p-8 text-center text-xs text-slate-400">
            No distinct scam patterns were flagged across these messages.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {patterns.map((pat) => {
              const matchingNode = investigation.nodes.find(
                (n) =>
                  n.type === 'pattern' &&
                  n.label.toLowerCase() === pat.name.toLowerCase()
              );

              return (
                <div
                  key={pat.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0B1222]/90 p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-500/15 text-violet-300">
                          <ShieldAlert className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="text-violet-300">
                              {pat.category}
                            </span>
                            <span className="text-slate-600" aria-hidden="true">
                              ·
                            </span>
                            <EvidenceLabelText label={pat.evidenceLabel} />
                          </div>
                          <h3 className="mt-0.5 font-display text-base font-semibold text-slate-100">
                            {pat.name}
                          </h3>
                        </div>
                      </div>
                      <RiskInlineTag risk={pat.severity} />
                    </div>

                    <p className="mt-3 text-xs leading-relaxed text-slate-300">
                      {pat.description}
                    </p>

                    {pat.evidenceQuotes.length > 0 && (
                      <div className="mt-4 space-y-2">
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                          <Quote className="h-3 w-3 text-sky-400" />
                          <span>Supporting Evidence</span>
                        </div>
                        {pat.evidenceQuotes.map((q, i) => (
                          <blockquote
                            key={i}
                            className="rounded-lg border border-slate-800 bg-[#060A14] px-3 py-2 font-mono text-[11px] leading-relaxed text-slate-300"
                          >
                            "{q}"
                          </blockquote>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs">
                    <span className="text-slate-400">
                      Observed in:{' '}
                      <strong className="font-mono text-slate-200">
                        {pat.messageIds
                          .map((id) => msgLookup.get(id)?.label || id)
                          .join(', ')}
                      </strong>
                    </span>

                    {matchingNode && (
                      <button
                        type="button"
                        onClick={() => onInspectNode(matchingNode.id)}
                        className="inline-flex items-center gap-1 font-medium text-sky-400 hover:text-sky-300 whitespace-nowrap shrink-0"
                      >
                        <span>View in Graph</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-800/90 bg-[#0B1222]/90 p-5">
          <h2 className="font-display text-base font-semibold text-slate-100">
            Scam Categories
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Classifications assigned per message
          </p>
          {categoryStats.size === 0 ? (
            <p className="mt-4 text-xs text-slate-500">
              No scam categories assigned.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-800/70">
              {Array.from(categoryStats.entries()).map(([cat, msgs]) => (
                <div
                  key={cat}
                  className="flex items-center justify-between gap-3 py-2.5 text-xs first:pt-0 last:pb-0"
                >
                  <span className="font-medium text-slate-200">{cat}</span>
                  <span className="font-mono text-[11px] text-sky-300 tabular-nums shrink-0">
                    {msgs.join(', ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0B1222]/90 p-5 lg:col-span-2">
          <h2 className="font-display text-base font-semibold text-slate-100">
            Pressure & Impersonation Tactics ({allTactics.length})
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Manipulative cues engineered to pressure rapid action
          </p>

          {allTactics.length === 0 ? (
            <p className="mt-4 text-xs text-slate-400">
              No explicit pressure or impersonation phrases extracted.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-800/70">
              {allTactics.map((t, idx) => (
                <div
                  key={idx}
                  className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {t.type === 'impersonation' ? (
                      <span className="inline-flex items-center gap-1 font-medium text-rose-300">
                        <UserX className="h-3.5 w-3.5" />
                        <span>Authority Impersonation</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-medium text-amber-300">
                        <Clock className="h-3.5 w-3.5" />
                        <span>
                          {t.type === 'pressure'
                            ? 'Pressure Tactic'
                            : 'Urgency Pressure'}
                        </span>
                      </span>
                    )}
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono text-slate-300">
                      {t.messageLabel} ({t.channel})
                    </span>
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <EvidenceLabelText label={t.evidenceLabel} />
                  </div>
                  <div className="font-mono text-xs text-slate-100">
                    "{t.phrase}"
                  </div>
                  <p className="text-xs text-slate-400">{t.explanation}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
