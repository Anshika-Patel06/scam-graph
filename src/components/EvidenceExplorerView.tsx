import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CreditCard,
  Globe,
  Link2,
  Package,
  Phone,
  Search,
} from 'lucide-react';
import type { InvestigationCase } from '../types.ts';
import { EvidenceLabelText, RiskInlineTag } from './EntityMeta.tsx';

interface EvidenceExplorerViewProps {
  investigation: InvestigationCase;
  onInspectNode: (nodeId: string) => void;
  onInspectEdge: (edgeId: string) => void;
}

function HighlightedMessageBody({
  text,
  phrases,
}: {
  text: string;
  phrases: string[];
}) {
  const uniquePhrases = useMemo(
    () =>
      Array.from(
        new Set(
          phrases
            .map((p) => p.trim())
            .filter(
              (p) =>
                p.length >= 3 && text.toLowerCase().includes(p.toLowerCase())
            )
        )
      ).sort((a, b) => b.length - a.length),
    [phrases, text]
  );

  if (uniquePhrases.length === 0) {
    return <span>{text}</span>;
  }

  const escaped = uniquePhrases.map((p) =>
    p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  );
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);

  return (
    <>
      {parts.map((part, idx) => {
        const isMatch = uniquePhrases.some(
          (p) => p.toLowerCase() === part.toLowerCase()
        );
        if (!isMatch) return <span key={idx}>{part}</span>;
        return (
          <mark
            key={idx}
            className="rounded bg-amber-500/20 px-1 py-0.5 font-mono text-[13px] text-amber-200"
          >
            {part}
          </mark>
        );
      })}
    </>
  );
}

export function EvidenceExplorerView({
  investigation,
  onInspectNode,
  onInspectEdge,
}: EvidenceExplorerViewProps) {
  const [edgeSearch, setEdgeSearch] = useState('');
  const [selectedMsgFilter, setSelectedMsgFilter] = useState<string>('all');

  const nodeLookup = useMemo(
    () => new Map(investigation.nodes.map((n) => [n.id, n])),
    [investigation.nodes]
  );
  const msgLookup = useMemo(
    () => new Map(investigation.messages.map((m) => [m.id, m])),
    [investigation.messages]
  );

  const filteredEdges = useMemo(() => {
    const q = edgeSearch.trim().toLowerCase();
    return investigation.edges.filter((edge) => {
      if (
        selectedMsgFilter !== 'all' &&
        edge.sourceMessageId !== selectedMsgFilter
      ) {
        return false;
      }
      if (!q) return true;
      const srcLabel = nodeLookup.get(edge.source)?.label.toLowerCase() || '';
      const tgtLabel = nodeLookup.get(edge.target)?.label.toLowerCase() || '';
      return (
        srcLabel.includes(q) ||
        tgtLabel.includes(q) ||
        edge.label.toLowerCase().includes(q) ||
        edge.evidenceQuote.toLowerCase().includes(q)
      );
    });
  }, [investigation.edges, edgeSearch, selectedMsgFilter, nodeLookup]);

  return (
    <div className="mx-auto max-w-6xl space-y-8 p-5 sm:p-7">
      <div className="border-b border-slate-800/80 pb-5">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50">
          Evidence Explorer
        </h1>
        <p className="mt-1.5 text-sm text-slate-300">
          Inspect isolated per-message extractions, highlighted suspicious
          phrases, evidence labels (Confirmed from message, Suspicious
          indicator, AI-generated hypothesis, Not verified), and exact quotes
          behind every graph connection.
        </p>
      </div>

      <div className="space-y-5">
        <h2 className="font-display text-lg font-semibold text-slate-100">
          Per-Message Forensic Breakdown
        </h2>

        {investigation.messages.map((msg) => {
          const ext = investigation.extractions.find(
            (e) => e.messageId === msg.id
          );

          const highlightTargets: string[] = [
            ...(ext?.phoneNumbers.map((p) => p.value) || []),
            ...(ext?.urlsAndDomains.map((u) => u.url) || []),
            ...(ext?.paymentRequests.map((p) => p.amount) || []),
            ...(ext?.paymentRequests.map((p) => p.recipientIdentifier) || []),
            ...(ext?.orderReferences.map((o) => o.referenceId) || []),
            ...(ext?.urgencyAndImpersonation.map((u) => u.phrase) || []),
          ];

          return (
            <div
              key={msg.id}
              className="rounded-xl border border-slate-800/90 bg-[#0B1222]/90 p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span className="font-mono text-sm font-semibold text-sky-300">
                    {msg.label}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-200">{msg.channel}</span>
                  {msg.sender && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-slate-300">
                        Sender: {msg.sender}
                      </span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <RiskInlineTag risk={ext?.riskLevel} />
                  {ext && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-slate-200 tabular-nums">
                        Score: {ext.messageRiskScore}/100
                      </span>
                    </>
                  )}
                  {ext?.clarityStatus === 'unclear' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-amber-300">Unclear / Insufficient Detail</span>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onInspectNode(msg.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-500/60 hover:text-sky-200 whitespace-nowrap shrink-0"
                >
                  <span>Inspect Node in Graph</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-4 rounded-lg border border-slate-800 bg-[#060A14] p-4">
                <div className="text-[11px] font-medium text-slate-400">
                  Original Message Text
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-100">
                  <HighlightedMessageBody
                    text={msg.content}
                    phrases={highlightTargets}
                  />
                </p>
                {ext?.clarityNote && (
                  <p className="mt-2 text-xs text-amber-300">
                    Clarity Note: {ext.clarityNote}
                  </p>
                )}
              </div>

              {ext && (
                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {/* Phone Numbers */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-amber-300">
                      <Phone className="h-3.5 w-3.5" />
                      <span>Phone Numbers ({ext.phoneNumbers.length})</span>
                    </div>
                    {ext.phoneNumbers.length === 0 ? (
                      <p className="text-xs text-slate-500">None extracted</p>
                    ) : (
                      ext.phoneNumbers.map((p, i) => (
                        <div key={i} className="space-y-0.5 text-xs text-slate-300">
                          <div>
                            <span className="font-mono text-slate-100">
                              {p.value}
                            </span>
                            <span className="text-slate-500"> — {p.role}</span>
                          </div>
                          <div>
                            <EvidenceLabelText label={p.evidenceLabel} />
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* URLs & Domains */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-cyan-300">
                      <Globe className="h-3.5 w-3.5" />
                      <span>URLs & Domains ({ext.urlsAndDomains.length})</span>
                    </div>
                    {ext.urlsAndDomains.length === 0 ? (
                      <p className="text-xs text-slate-500">None extracted</p>
                    ) : (
                      ext.urlsAndDomains.map((u, i) => (
                        <div
                          key={i}
                          className="space-y-0.5 text-xs text-slate-300 break-all"
                        >
                          <div className="font-mono text-cyan-200">
                            {u.domain}
                          </div>
                          <div>
                            <EvidenceLabelText label={u.evidenceLabel} />
                          </div>
                          <p className="text-[11px] text-slate-400">{u.reason}</p>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Payment Requests */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-rose-300">
                      <CreditCard className="h-3.5 w-3.5" />
                      <span>Payment Requests ({ext.paymentRequests.length})</span>
                    </div>
                    {ext.paymentRequests.length === 0 ? (
                      <p className="text-xs text-slate-500">None extracted</p>
                    ) : (
                      ext.paymentRequests.map((pay, i) => (
                        <div key={i} className="space-y-0.5 text-xs text-slate-300">
                          <div>
                            <span className="font-mono font-semibold text-rose-200">
                              {pay.amount}
                            </span>{' '}
                            <span>({pay.method})</span>
                          </div>
                          {pay.recipientIdentifier && (
                            <div className="font-mono text-[11px] text-slate-400">
                              To: {pay.recipientIdentifier}
                            </div>
                          )}
                          <div>
                            <EvidenceLabelText label={pay.evidenceLabel} />
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Mentioned Brands */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                      <Building2 className="h-3.5 w-3.5" />
                      <span>Brand / Org Names ({ext.mentionedBrands.length})</span>
                    </div>
                    {ext.mentionedBrands.length === 0 ? (
                      <p className="text-xs text-slate-500">None extracted</p>
                    ) : (
                      ext.mentionedBrands.map((b, i) => (
                        <div key={i} className="space-y-0.5 text-xs text-slate-300">
                          <div className="font-medium text-slate-100">
                            {b.name}
                          </div>
                          <div>
                            <EvidenceLabelText label={b.evidenceLabel} />
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Order References */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-sky-300">
                      <Package className="h-3.5 w-3.5" />
                      <span>Order / Tracking IDs ({ext.orderReferences.length})</span>
                    </div>
                    {ext.orderReferences.length === 0 ? (
                      <p className="text-xs text-slate-500">None extracted</p>
                    ) : (
                      ext.orderReferences.map((o, i) => (
                        <div key={i} className="space-y-0.5 text-xs text-slate-300">
                          <div>
                            <span className="font-mono text-slate-100">
                              {o.referenceId}
                            </span>
                            <span className="text-slate-400"> — {o.context}</span>
                          </div>
                          <div>
                            <EvidenceLabelText label={o.evidenceLabel} />
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Pressure & Impersonation */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-violet-300">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      <span>
                        Pressure & Impersonation ({ext.urgencyAndImpersonation.length})
                      </span>
                    </div>
                    {ext.urgencyAndImpersonation.length === 0 ? (
                      <p className="text-xs text-slate-500">None detected</p>
                    ) : (
                      ext.urgencyAndImpersonation.map((ind, i) => (
                        <div key={i} className="space-y-0.5 text-xs text-slate-300">
                          <div>
                            <span className="capitalize text-violet-200">
                              {ind.type}:
                            </span>{' '}
                            <span className="font-mono text-[11px] text-slate-200">
                              "{ind.phrase}"
                            </span>
                          </div>
                          <div>
                            <EvidenceLabelText label={ind.evidenceLabel} />
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {ext &&
                (ext.suspiciousInstructions.length > 0 ||
                  ext.unverifiedClaims.length > 0) && (
                  <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-800/80 pt-4 md:grid-cols-2">
                    <div>
                      <div className="text-xs font-medium text-slate-300">
                        Suspicious Instructions
                      </div>
                      <ul className="mt-1.5 space-y-2">
                        {ext.suspiciousInstructions.map((inst, idx) => (
                          <li key={idx} className="text-xs text-slate-300">
                            <div>
                              <span className="font-medium text-rose-200">
                                {inst.instruction}
                              </span>{' '}
                              — {inst.riskReason}
                            </div>
                            <EvidenceLabelText label={inst.evidenceLabel} />
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <div className="text-xs font-medium text-slate-300">
                        Unverified Claims (Not verified)
                      </div>
                      <ul className="mt-1.5 space-y-1.5">
                        {ext.unverifiedClaims.map((claim, idx) => (
                          <li key={idx} className="text-xs text-slate-400">
                            • {claim}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
            </div>
          );
        })}
      </div>

      {/* Section 2: Relationship Evidence Table */}
      <div className="rounded-xl border border-slate-800/90 bg-[#0B1222]/90 p-5">
        <div className="flex flex-col gap-3 border-b border-slate-800/80 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-slate-100">
              <Link2 className="h-4.5 w-4.5 text-sky-400" />
              <span>Graph Connection Evidence ({filteredEdges.length})</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Exact verbatim evidence behind every edge in the investigation graph
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedMsgFilter}
              onChange={(e) => setSelectedMsgFilter(e.target.value)}
              aria-label="Filter evidence by message"
              className="rounded-lg border border-slate-800 bg-[#060A14] px-3 py-1.5 text-xs text-slate-200 focus:border-sky-500/70 focus:outline-none"
            >
              <option value="all">All Messages</option>
              {investigation.messages.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} ({m.channel})
                </option>
              ))}
            </select>

            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={edgeSearch}
                onChange={(e) => setEdgeSearch(e.target.value)}
                placeholder="Search quotes or entities..."
                className="rounded-lg border border-slate-800 bg-[#060A14] py-1.5 pl-8 pr-3 text-xs text-slate-200 placeholder-slate-500 focus:border-sky-500/70 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] font-medium text-slate-400">
                <th className="py-2.5 pr-4">Connection</th>
                <th className="py-2.5 pr-4">Exact Evidence Quote</th>
                <th className="py-2.5 pr-4">Source</th>
                <th className="py-2.5 pr-4">Evidence Label</th>
                <th className="py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filteredEdges.map((edge) => {
                const src = nodeLookup.get(edge.source);
                const tgt = nodeLookup.get(edge.target);
                const msg = msgLookup.get(edge.sourceMessageId);

                return (
                  <tr key={edge.id} className="hover:bg-slate-900/40">
                    <td className="py-3 pr-4 align-top">
                      <div className="font-medium text-slate-200">
                        {src?.label || edge.source}
                      </div>
                      <div className="mt-0.5 text-[11px] text-sky-400">
                        → {edge.label} → {tgt?.label || edge.target}
                      </div>
                    </td>
                    <td className="max-w-sm py-3 pr-4 align-top font-mono text-[11px] leading-relaxed text-slate-300">
                      "{edge.evidenceQuote}"
                      {edge.cautionNote && (
                        <div className="mt-1 font-sans text-[11px] text-amber-300">
                          {edge.cautionNote}
                        </div>
                      )}
                    </td>
                    <td className="py-3 pr-4 align-top font-mono text-slate-300 whitespace-nowrap">
                      {msg?.label || edge.sourceMessageId}
                    </td>
                    <td className="py-3 pr-4 align-top whitespace-nowrap">
                      <EvidenceLabelText label={edge.confidence} />
                    </td>
                    <td className="py-3 text-right align-top whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onInspectEdge(edge.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300"
                      >
                        <span>Inspect</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
