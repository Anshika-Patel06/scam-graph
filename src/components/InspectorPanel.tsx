import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  GitCommitHorizontal,
  Link2,
  Quote,
  ShieldCheck,
} from 'lucide-react';
import type {
  GraphEntityNode,
  GraphEvidenceEdge,
  InvestigationCase,
} from '../types.ts';
import {
  EvidenceLabelText,
  NODE_TYPE_CONFIG,
  RiskInlineTag,
  getConfidenceStyle,
} from './EntityMeta.tsx';

interface InspectorPanelProps {
  investigation: InvestigationCase;
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  onSelectEdge: (edgeId: string | null) => void;
}

export function InspectorPanel({
  investigation,
  selectedNodeId,
  selectedEdgeId,
  onSelectNode,
  onSelectEdge,
}: InspectorPanelProps) {
  const selectedNode: GraphEntityNode | undefined = selectedNodeId
    ? investigation.nodes.find((n) => n.id === selectedNodeId)
    : undefined;

  const selectedEdge: GraphEvidenceEdge | undefined = selectedEdgeId
    ? investigation.edges.find((e) => e.id === selectedEdgeId)
    : undefined;

  const nodeLookup = new Map(investigation.nodes.map((n) => [n.id, n]));
  const msgLookup = new Map(investigation.messages.map((m) => [m.id, m]));

  if (selectedEdge) {
    const sourceNode = nodeLookup.get(selectedEdge.source);
    const targetNode = nodeLookup.get(selectedEdge.target);
    const sourceMsg = msgLookup.get(selectedEdge.sourceMessageId);
    const confStyle = getConfidenceStyle(selectedEdge.confidence);

    return (
      <div className="flex h-full flex-col overflow-y-auto p-4">
        <div className="border-b border-slate-800/80 pb-3">
          <div className="text-xs font-medium text-sky-400">
            Connection Evidence
          </div>
          <h3 className="mt-1 font-display text-base font-semibold text-slate-100">
            {selectedEdge.label}
          </h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <EvidenceLabelText label={selectedEdge.confidence} />
            <span aria-hidden="true">·</span>
            <span>{sourceMsg?.label || selectedEdge.sourceMessageId}</span>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          <div className="rounded-lg border border-slate-800 bg-[#080E1C] p-3">
            <div className="text-[11px] font-medium text-slate-400">
              Connected Nodes
            </div>
            <div className="mt-2 flex flex-col gap-2">
              {sourceNode && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectEdge(null);
                    onSelectNode(sourceNode.id);
                  }}
                  className="flex items-center justify-between rounded-md border border-slate-800/80 bg-slate-900/60 px-2.5 py-2 text-left text-xs hover:border-sky-500/50"
                >
                  <span className="truncate font-medium text-slate-200">
                    {sourceNode.label}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                </button>
              )}
              {targetNode && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectEdge(null);
                    onSelectNode(targetNode.id);
                  }}
                  className="flex items-center justify-between rounded-md border border-slate-800/80 bg-slate-900/60 px-2.5 py-2 text-left text-xs hover:border-sky-500/50"
                >
                  <span className="truncate font-medium text-slate-200">
                    {targetNode.label}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                </button>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
              <Quote className="h-3.5 w-3.5 text-sky-400" />
              <span>Exact Supporting Evidence</span>
            </div>
            <blockquote className="mt-2 rounded-lg border border-slate-800 bg-[#060A14] p-3 font-mono text-xs leading-relaxed text-slate-200">
              "{selectedEdge.evidenceQuote}"
            </blockquote>
          </div>

          <div className="rounded-lg border border-slate-800/80 bg-slate-900/40 p-3">
            <div className="text-xs font-medium text-slate-300">
              Evidence Label
            </div>
            <div className={`mt-1 text-xs font-medium ${confStyle.textClass}`}>
              {selectedEdge.confidence}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              {confStyle.description}
            </p>
          </div>

          {selectedEdge.cautionNote && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
              <div className="flex items-center gap-1.5 text-xs font-medium text-amber-300">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>Attribution Caution</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                {selectedEdge.cautionNote}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (selectedNode) {
    const cfg = NODE_TYPE_CONFIG[selectedNode.type];
    const Icon = cfg.Icon;
    const confStyle = getConfidenceStyle(selectedNode.confidence);
    const connectedEdges = investigation.edges.filter(
      (e) => e.source === selectedNode.id || e.target === selectedNode.id
    );

    return (
      <div className="flex h-full flex-col overflow-y-auto p-4">
        <div className="border-b border-slate-800/80 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${cfg.iconBgClass}`}
            >
              <Icon className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className={`text-xs font-medium ${cfg.textClass}`}>
                {cfg.label}
              </div>
              <h3 className="truncate font-display text-base font-semibold text-slate-100">
                {selectedNode.label}
              </h3>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <RiskInlineTag risk={selectedNode.riskLevel} />
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <EvidenceLabelText label={selectedNode.confidence} />
          </div>
        </div>

        <div className="mt-4 space-y-4">
          <p className="text-xs leading-relaxed text-slate-300">
            {selectedNode.details}
          </p>

          {selectedNode.metadata.length > 0 && (
            <div className="rounded-lg border border-slate-800 bg-[#080E1C]">
              <div className="border-b border-slate-800/80 px-3 py-2 text-[11px] font-medium text-slate-400">
                Extracted Attributes
              </div>
              <div className="divide-y divide-slate-800/60">
                {selectedNode.metadata.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-start justify-between gap-3 px-3 py-2 text-xs"
                  >
                    <span className="text-slate-400 shrink-0">{item.key}</span>
                    <span className="text-right font-mono text-[11px] text-slate-200 break-all">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-lg border border-slate-800/80 bg-slate-900/40 p-3">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
              <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
              <span>Evidence Label: {selectedNode.confidence}</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              {confStyle.description}
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-medium text-slate-300">
              <span className="flex items-center gap-1.5">
                <Link2 className="h-3.5 w-3.5 text-violet-400" />
                <span>Connected Evidence ({connectedEdges.length})</span>
              </span>
            </div>

            <div className="mt-2 space-y-2">
              {connectedEdges.map((edge) => {
                const isOutbound = edge.source === selectedNode.id;
                const otherNode = nodeLookup.get(
                  isOutbound ? edge.target : edge.source
                );
                const otherCfg = otherNode
                  ? NODE_TYPE_CONFIG[otherNode.type]
                  : null;
                const srcMsg = msgLookup.get(edge.sourceMessageId);

                return (
                  <div
                    key={edge.id}
                    className="rounded-lg border border-slate-800 bg-[#080E1C] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (otherNode) onSelectNode(otherNode.id);
                        }}
                        className="truncate text-left text-xs font-semibold text-sky-300 hover:text-sky-200 hover:underline"
                      >
                        {otherNode?.label || 'Connected Entity'}
                      </button>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {otherCfg?.label}
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                      <GitCommitHorizontal className="h-3 w-3 text-violet-400 shrink-0" />
                      <span>{edge.label}</span>
                      <span aria-hidden="true">·</span>
                      <span>{srcMsg?.label || edge.sourceMessageId}</span>
                      <span aria-hidden="true">·</span>
                      <EvidenceLabelText label={edge.confidence} />
                    </div>

                    <blockquote className="mt-2 rounded border border-slate-800/80 bg-[#060A14] px-2.5 py-1.5 font-mono text-[11px] leading-relaxed text-slate-300">
                      "{edge.evidenceQuote}"
                    </blockquote>

                    {edge.cautionNote && (
                      <p className="mt-1.5 text-[11px] text-amber-300/90">
                        {edge.cautionNote}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const hardIndicators = investigation.report.sharedIndicators.filter(
    (s) => s.isHardIndicator
  );

  return (
    <div className="flex h-full flex-col overflow-y-auto p-4">
      <div className="border-b border-slate-800/80 pb-3">
        <div className="text-xs font-medium text-sky-400">Node Inspector</div>
        <h3 className="mt-1 font-display text-base font-semibold text-slate-100">
          Select a Node or Edge
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-400">
          Click any entity in the graph to highlight its connections, examine
          supporting evidence quotes, and inspect its evidence label.
        </p>
      </div>

      <div className="mt-4 space-y-4">
        <div className="rounded-lg border border-slate-800 bg-[#080E1C] p-3">
          <div className="text-xs text-slate-400">Investigation Risk Score</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-slate-100 tabular-nums">
              {investigation.report.riskAssessment.riskScore}
            </span>
            <span className="font-mono text-xs text-slate-500">/ 100</span>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
            {investigation.report.riskAssessment.riskScoreDisclaimer}
          </p>
        </div>

        <div>
          <div className="text-xs font-medium text-slate-300">
            Direct Cross-Message Connections ({hardIndicators.length})
          </div>
          {hardIndicators.length === 0 ? (
            <p className="mt-2 text-xs text-slate-400">
              No direct shared technical indicators detected across multiple
              messages in this investigation.
            </p>
          ) : (
            <div className="mt-2 space-y-2">
              {hardIndicators.map((ind) => {
                const matchingNode = investigation.nodes.find(
                  (n) =>
                    n.label.toLowerCase() === ind.indicator.toLowerCase() ||
                    n.metadata.some(
                      (m) => m.value.toLowerCase() === ind.indicator.toLowerCase()
                    )
                );
                return (
                  <button
                    key={ind.indicator}
                    type="button"
                    onClick={() => {
                      if (matchingNode) onSelectNode(matchingNode.id);
                    }}
                    className="w-full rounded-lg border border-slate-800 bg-[#080E1C] p-3 text-left transition-colors hover:border-sky-500/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-mono text-xs font-medium text-sky-300">
                        {ind.indicator}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400 tabular-nums shrink-0">
                        {ind.sharedAcrossMessageIds.length} msgs
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-400">
                      <span>{ind.entityType}</span>
                      <span aria-hidden="true">·</span>
                      <EvidenceLabelText label={ind.evidenceLabel} />
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                      {ind.significance}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-slate-800/80 bg-slate-900/40 p-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>Evidence-First Linking</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            SCAMGRAPH connects nodes only with direct supporting evidence. Shared
            brand mentions are labeled Not verified and never attribute two
            messages to the same actor.
          </p>
        </div>
      </div>
    </div>
  );
}
