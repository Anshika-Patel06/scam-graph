import '@xyflow/react/dist/style.css';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  useEdgesState,
  useNodesState,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import {
  Info,
  Maximize2,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  GraphEntityNode,
  GraphEvidenceEdge,
  GraphNodeType,
  InvestigationCase,
} from '../types.ts';
import { NODE_TYPE_CONFIG, getRiskLabel } from './EntityMeta.tsx';

interface CustomNodeData extends Record<string, unknown> {
  entity: GraphEntityNode;
  isSelected: boolean;
  isHighlighted: boolean;
  isDimmed: boolean;
  degree: number;
}

function EntityGraphNode({ data }: NodeProps<Node<CustomNodeData>>) {
  const { entity, isSelected, isHighlighted, isDimmed, degree } = data;
  const cfg = NODE_TYPE_CONFIG[entity.type];
  const Icon = cfg.Icon;
  const riskInfo = getRiskLabel(entity.riskLevel);
  const isShared = entity.type !== 'message' && entity.sourceMessageIds.length >= 2;

  return (
    <div
      className={`group relative w-[236px] rounded-xl border px-3.5 py-3 backdrop-blur-md transition-all duration-150 ${
        cfg.bgClass
      } ${
        isSelected
          ? 'border-sky-400 shadow-[0_0_28px_rgba(56,189,248,0.35)] ring-1 ring-sky-400/60'
          : isHighlighted
            ? 'border-violet-400/80 shadow-[0_0_20px_rgba(139,92,246,0.28)]'
            : `${cfg.borderClass} shadow-[0_8px_24px_rgba(2,6,23,0.55)] hover:border-slate-400/70`
      } ${isDimmed ? 'opacity-25' : 'opacity-100'}`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !border-2 !border-slate-900 !bg-sky-400"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-2 !border-slate-900 !bg-violet-400"
      />

      <div className="flex items-start gap-2.5">
        <div
          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${cfg.iconBgClass}`}
        >
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-400">
            <span className={cfg.textClass}>{cfg.label}</span>
            {isShared && (
              <span className="font-mono text-[10px] text-sky-300 tabular-nums">
                {entity.sourceMessageIds.length} msgs
              </span>
            )}
          </div>
          <div className="mt-0.5 truncate font-display text-[13px] font-semibold text-slate-100">
            {entity.label}
          </div>
          <div className="mt-0.5 truncate text-[11px] text-slate-400">
            {entity.sublabel}
          </div>
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between border-t border-slate-800/80 pt-2 text-[11px] text-slate-400">
        <span className={riskInfo.textClass}>{riskInfo.label}</span>
        <span className="font-mono text-[10px] text-slate-400 tabular-nums">
          {degree} {degree === 1 ? 'link' : 'links'}
        </span>
      </div>
    </div>
  );
}

const nodeTypes = {
  entityNode: EntityGraphNode,
};

const ALL_ENTITY_TYPES: GraphNodeType[] = [
  'message',
  'phone',
  'website',
  'payment',
  'organisation',
  'pattern',
];

function computeInitialPositions(
  entityNodes: GraphEntityNode[],
  edges: GraphEvidenceEdge[]
): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>();

  const messages = entityNodes.filter((n) => n.type === 'message');
  const sharedEntities = entityNodes.filter(
    (n) => n.type !== 'message' && n.sourceMessageIds.length >= 2
  );
  const singleEntities = entityNodes.filter(
    (n) => n.type !== 'message' && n.sourceMessageIds.length < 2
  );

  // Column 1: Messages on left
  const msgSpacingY = 180;
  const msgStartY = Math.max(40, ((Math.max(sharedEntities.length, singleEntities.length) - messages.length) * 75) / 2);
  messages.forEach((m, idx) => {
    positions.set(m.id, { x: 40, y: msgStartY + idx * msgSpacingY });
  });

  // Column 2: Shared hard indicators & cross-message patterns in the center bridge
  const sharedStartY = 50;
  sharedEntities.forEach((node, idx) => {
    positions.set(node.id, { x: 420, y: sharedStartY + idx * 155 });
  });

  // Column 3: Single-message entities sorted by connected message index so edges stay clean & untangled
  const msgIndexMap = new Map<string, number>();
  messages.forEach((m, idx) => msgIndexMap.set(m.id, idx));

  const sortedSingles = [...singleEntities].sort((a, b) => {
    const aIdx = msgIndexMap.get(a.sourceMessageIds[0] || '') ?? 99;
    const bIdx = msgIndexMap.get(b.sourceMessageIds[0] || '') ?? 99;
    if (aIdx !== bIdx) return aIdx - bIdx;
    return a.type.localeCompare(b.type);
  });

  // Also check if edges connect them nicely
  void edges;
  sortedSingles.forEach((node, idx) => {
    const colOffset = idx % 2 === 0 ? 790 : 840;
    positions.set(node.id, { x: colOffset, y: 30 + idx * 138 });
  });

  return positions;
}

interface InvestigationGraphProps {
  investigation: InvestigationCase;
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  onSelectEdge: (edgeId: string | null) => void;
  onRunLiveDemoAnalysis?: () => void;
  isAnalyzing?: boolean;
}

export function InvestigationGraph({
  investigation,
  selectedNodeId,
  selectedEdgeId,
  onSelectNode,
  onSelectEdge,
  onRunLiveDemoAnalysis,
  isAnalyzing = false,
}: InvestigationGraphProps) {
  const [activeTypes, setActiveTypes] = useState<Set<GraphNodeType>>(
    () => new Set(ALL_ENTITY_TYPES)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [layoutVersion, setLayoutVersion] = useState(0);

  const toggleType = (type: GraphNodeType) => {
    setActiveTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) {
        if (next.size > 1) next.delete(type);
      } else {
        next.add(type);
      }
      return next;
    });
  };

  // Compute adjacency for highlighting connected nodes/edges on selection
  const connectedNodeIds = useMemo(() => {
    const set = new Set<string>();
    if (selectedNodeId) {
      set.add(selectedNodeId);
      for (const e of investigation.edges) {
        if (e.source === selectedNodeId) set.add(e.target);
        if (e.target === selectedNodeId) set.add(e.source);
      }
    } else if (selectedEdgeId) {
      const edge = investigation.edges.find((e) => e.id === selectedEdgeId);
      if (edge) {
        set.add(edge.source);
        set.add(edge.target);
      }
    }
    return set;
  }, [investigation.edges, selectedNodeId, selectedEdgeId]);

  const degreeMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of investigation.edges) {
      map.set(e.source, (map.get(e.source) || 0) + 1);
      map.set(e.target, (map.get(e.target) || 0) + 1);
    }
    return map;
  }, [investigation.edges]);

  const visibleEntityIds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const visible = new Set<string>();
    for (const node of investigation.nodes) {
      if (!activeTypes.has(node.type)) continue;
      if (
        q &&
        !node.label.toLowerCase().includes(q) &&
        !node.sublabel.toLowerCase().includes(q) &&
        !node.details.toLowerCase().includes(q)
      ) {
        continue;
      }
      visible.add(node.id);
    }
    return visible;
  }, [investigation.nodes, activeTypes, searchQuery]);

  const initialPositions = useMemo(
    () => computeInitialPositions(investigation.nodes, investigation.edges),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [investigation.id, investigation.nodes, investigation.edges, layoutVersion]
  );

  const [rfNodes, setRfNodes, onNodesChange] = useNodesState<Node<CustomNodeData>>([]);
  const [rfEdges, setRfEdges, onEdgesChange] = useEdgesState<Edge>([]);

  // Sync when investigation changes or layout resets
  useEffect(() => {
    const hasSelection = Boolean(selectedNodeId || selectedEdgeId);
    const nextNodes: Node<CustomNodeData>[] = investigation.nodes
      .filter((n) => visibleEntityIds.has(n.id))
      .map((entity) => {
        const isSelected = selectedNodeId === entity.id;
        const isHighlighted = hasSelection && connectedNodeIds.has(entity.id);
        const isDimmed = hasSelection && !connectedNodeIds.has(entity.id);

        return {
          id: entity.id,
          type: 'entityNode',
          position: initialPositions.get(entity.id) || { x: 200, y: 200 },
          data: {
            entity,
            isSelected,
            isHighlighted,
            isDimmed,
            degree: degreeMap.get(entity.id) || 0,
          },
        };
      });

    setRfNodes((prev) => {
      const prevPos = new Map(prev.map((p) => [p.id, p.position]));
      return nextNodes.map((n) => ({
        ...n,
        position:
          layoutVersion > 0
            ? initialPositions.get(n.id) || n.position
            : prevPos.get(n.id) || n.position,
      }));
    });
  }, [
    investigation.nodes,
    visibleEntityIds,
    selectedNodeId,
    selectedEdgeId,
    connectedNodeIds,
    degreeMap,
    initialPositions,
    layoutVersion,
    setRfNodes,
  ]);

  useEffect(() => {
    const hasSelection = Boolean(selectedNodeId || selectedEdgeId);

    const nextEdges: Edge[] = investigation.edges
      .filter((e) => visibleEntityIds.has(e.source) && visibleEntityIds.has(e.target))
      .map((e) => {
        const isConnectedToSelectedNode =
          Boolean(selectedNodeId) &&
          (e.source === selectedNodeId || e.target === selectedNodeId);
        const isSelectedEdge = selectedEdgeId === e.id;
        const isHighlighted = isConnectedToSelectedNode || isSelectedEdge;
        const isDimmed = hasSelection && !isHighlighted;
        const isBrandMention = e.relationshipType === 'mentions_brand';

        const strokeColor = isSelectedEdge
          ? '#38bdf8'
          : isConnectedToSelectedNode
            ? '#a78bfa'
            : isBrandMention
              ? '#64748b'
              : e.relationshipType === 'demands_payment'
                ? '#fb7185'
                : '#38bdf8';

        return {
          id: e.id,
          source: e.source,
          target: e.target,
          label: e.label,
          type: 'smoothstep',
          animated: isHighlighted && !isBrandMention,
          style: {
            stroke: strokeColor,
            strokeWidth: isHighlighted ? 2.5 : 1.5,
            strokeDasharray: isBrandMention ? '5 4' : undefined,
            opacity: isDimmed ? 0.14 : isHighlighted ? 1 : 0.72,
          },
          labelStyle: {
            fill: isHighlighted ? '#f8fafc' : '#94a3b8',
            fontSize: 11,
            fontFamily: 'DM Sans, sans-serif',
            fontWeight: isHighlighted ? 600 : 400,
          },
          labelBgStyle: {
            fill: '#080e1c',
            fillOpacity: isDimmed ? 0.25 : 0.88,
          },
          labelBgPadding: [6, 3] as [number, number],
          labelBgBorderRadius: 4,
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: strokeColor,
            width: 16,
            height: 16,
          },
          className: isHighlighted ? 'scamgraph-edge-glow' : undefined,
        };
      });

    setRfEdges(nextEdges);
  }, [
    investigation.edges,
    visibleEntityIds,
    selectedNodeId,
    selectedEdgeId,
    setRfEdges,
  ]);

  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      onSelectEdge(null);
      onSelectNode(node.id === selectedNodeId ? null : node.id);
    },
    [onSelectEdge, onSelectNode, selectedNodeId]
  );

  const handleEdgeClick = useCallback(
    (_: React.MouseEvent, edge: Edge) => {
      onSelectNode(null);
      onSelectEdge(edge.id === selectedEdgeId ? null : edge.id);
    },
    [onSelectEdge, onSelectNode, selectedEdgeId]
  );

  const handlePaneClick = useCallback(() => {
    onSelectNode(null);
    onSelectEdge(null);
  }, [onSelectNode, onSelectEdge]);

  const handleResetLayout = () => {
    setLayoutVersion((v) => v + 1);
  };

  const sharedHardCount = investigation.report.sharedIndicators.filter(
    (s) => s.isHardIndicator
  ).length;

  return (
    <div className="flex h-full flex-col">
      {/* Top Graph Stats + Filter Toolbar */}
      <div className="flex flex-col gap-3 border-b border-slate-800/80 bg-[#0A1020]/90 px-4 py-3 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-400">
            <span>
              <strong className="font-mono text-sm text-slate-100 tabular-nums">
                {investigation.messages.length}
              </strong>{' '}
              Messages
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="font-mono text-sm text-sky-300 tabular-nums">
                {investigation.nodes.length - investigation.messages.length}
              </strong>{' '}
              Extracted Entities
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="font-mono text-sm text-violet-300 tabular-nums">
                {investigation.edges.length}
              </strong>{' '}
              Verified Edges
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="font-mono text-sm text-amber-300 tabular-nums">
                {sharedHardCount}
              </strong>{' '}
              Shared Hard Indicators
            </span>
          </div>

          <div className="flex items-center gap-2">
            {investigation.isFictionalDemo &&
              investigation.analysisSource === 'fictional-demo-baseline' &&
              onRunLiveDemoAnalysis && (
                <button
                  type="button"
                  onClick={onRunLiveDemoAnalysis}
                  disabled={isAnalyzing}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-200 transition-colors hover:bg-sky-500/20 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Sparkles className="h-3.5 w-3.5 text-sky-400" />
                  <span>{isAnalyzing ? 'Analyzing with AI...' : 'Re-run Live AI Extraction'}</span>
                </button>
              )}

            <button
              type="button"
              onClick={handleResetLayout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-600 hover:text-white whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Layout</span>
            </button>
          </div>
        </div>

        {/* Entity Filter Controls + Search */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#060A14]/90 p-1 border border-slate-800/80">
            {ALL_ENTITY_TYPES.map((type) => {
              const cfg = NODE_TYPE_CONFIG[type];
              const isActive = activeTypes.has(type);
              const count = investigation.nodes.filter((n) => n.type === type).length;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => toggleType(type)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-slate-800 text-slate-100 shadow-sm'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{
                      backgroundColor: isActive ? cfg.accentHex : '#475569',
                    }}
                  />
                  <span>{cfg.pluralLabel}</span>
                  <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative min-w-[200px] flex-1 max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter entities by text..."
              aria-label="Filter graph entities"
              className="w-full rounded-lg border border-slate-800 bg-[#060A14] py-1.5 pl-8 pr-7 text-xs text-slate-200 placeholder-slate-500 focus:border-sky-500/70 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear filter"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Graph Canvas */}
      <div className="relative flex-1 bg-[#060A14]">
        <ReactFlow
          nodes={rfNodes}
          edges={rfEdges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={handleNodeClick}
          onEdgeClick={handleEdgeClick}
          onPaneClick={handlePaneClick}
          fitView
          fitViewOptions={{ padding: 0.22 }}
          minZoom={0.25}
          maxZoom={1.8}
          proOptions={{ hideAttribution: true }}
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={22}
            size={1.2}
            color="#1e293b"
          />
          <Controls showInteractive={false} />
          <MiniMap
            pannable
            zoomable
            nodeColor={(node) => {
              const entity = (node.data as CustomNodeData | undefined)?.entity;
              return entity ? NODE_TYPE_CONFIG[entity.type].accentHex : '#38bdf8';
            }}
            maskColor="rgba(6, 10, 20, 0.72)"
          />
        </ReactFlow>

        {/* Bottom-left subtle graph legend / attribution caution */}
        <div className="pointer-events-none absolute bottom-3 left-14 z-10 hidden max-w-md rounded-lg border border-slate-800/80 bg-[#0A1020]/85 px-3 py-2 text-[11px] text-slate-400 backdrop-blur-md lg:flex lg:items-start lg:gap-2">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-400" />
          <span>
            Click any node or edge to inspect evidence. Dashed links indicate{' '}
            <strong className="font-medium text-slate-200">Brand Mention Only</strong>{' '}
            and never link two messages to the same perpetrator on their own.
          </span>
        </div>

        {(selectedNodeId || selectedEdgeId) && (
          <button
            type="button"
            onClick={() => {
              onSelectNode(null);
              onSelectEdge(null);
            }}
            className="absolute right-4 top-4 z-10 inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#0F172A]/90 px-3 py-1.5 text-xs font-medium text-slate-200 shadow-lg backdrop-blur-md hover:border-sky-500/60"
          >
            <Maximize2 className="h-3.5 w-3.5 text-sky-400" />
            <span>Clear Highlight</span>
          </button>
        )}
      </div>
    </div>
  );
}
