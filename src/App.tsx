import { useCallback, useState } from 'react';
import {
  Download,
  FileSearch,
  FileText,
  GitBranch,
  LayoutDashboard,
  Menu,
  PanelRightClose,
  PanelRightOpen,
  PlusCircle,
  RotateCcw,
  ShieldAlert,
  X,
} from 'lucide-react';
import type {
  InvestigationCase,
  InvestigationMessageInput,
  NavSection,
} from './types.ts';
import { FICTIONAL_DEMO_CASE } from './data/demoInvestigation.ts';
import { OverviewView } from './components/OverviewView.tsx';
import { NewInvestigationView } from './components/NewInvestigationView.tsx';
import { InvestigationGraph } from './components/InvestigationGraph.tsx';
import { EvidenceExplorerView } from './components/EvidenceExplorerView.tsx';
import { ScamPatternsView } from './components/ScamPatternsView.tsx';
import { ReportsView } from './components/ReportsView.tsx';
import { InspectorPanel } from './components/InspectorPanel.tsx';
import { RiskInlineTag } from './components/EntityMeta.tsx';
import { downloadInvestigationMarkdown } from './utils/reportExport.ts';

const NAV_ITEMS: {
  id: NavSection;
  label: string;
  Icon: typeof LayoutDashboard;
}[] = [
  { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
  { id: 'new-investigation', label: 'New Investigation', Icon: PlusCircle },
  { id: 'graph', label: 'Investigation Graph', Icon: GitBranch },
  { id: 'evidence', label: 'Evidence Explorer', Icon: FileSearch },
  { id: 'patterns', label: 'Scam Patterns', Icon: ShieldAlert },
  { id: 'reports', label: 'Reports', Icon: FileText },
];

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('graph');
  const [investigation, setInvestigation] =
    useState<InvestigationCase>(FICTIONAL_DEMO_CASE);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    'phone-919800000142'
  );
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [isInspectorOpen, setIsInspectorOpen] = useState(true);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const runAnalysis = useCallback(
    async (payload: {
      title: string;
      isFictionalDemo: boolean;
      messages: InvestigationMessageInput[];
    }) => {
      setIsAnalyzing(true);
      setAnalysisError(null);
      try {
        const res = await fetch('/api/investigations/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        const data = (await res.json()) as InvestigationCase & {
          error?: string;
        };

        if (!res.ok) {
          throw new Error(
            data.error || `Server responded with status ${res.status}`
          );
        }

        setInvestigation(data);
        const firstShared = data.nodes.find(
          (n) => n.type !== 'message' && n.sourceMessageIds.length >= 2
        );
        setSelectedEdgeId(null);
        setSelectedNodeId(firstShared?.id || data.nodes[0]?.id || null);
        setActiveNav('overview');
        setIsInspectorOpen(true);
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to reach AI investigation service.';
        setAnalysisError(msg);
      } finally {
        setIsAnalyzing(false);
      }
    },
    []
  );

  const handleRunLiveDemoAnalysis = useCallback(() => {
    void runAnalysis({
      title: FICTIONAL_DEMO_CASE.title,
      isFictionalDemo: true,
      messages: FICTIONAL_DEMO_CASE.messages,
    });
  }, [runAnalysis]);

  const handleResetDemo = () => {
    setInvestigation(FICTIONAL_DEMO_CASE);
    setSelectedEdgeId(null);
    setSelectedNodeId('phone-919800000142');
    setAnalysisError(null);
    setActiveNav('graph');
  };

  const handleInspectNode = (nodeId: string) => {
    setSelectedEdgeId(null);
    setSelectedNodeId(nodeId);
    setIsInspectorOpen(true);
    setActiveNav('graph');
  };

  const handleInspectEdge = (edgeId: string) => {
    setSelectedNodeId(null);
    setSelectedEdgeId(edgeId);
    setIsInspectorOpen(true);
    setActiveNav('graph');
  };

  const handleDownloadReport = useCallback(() => {
    downloadInvestigationMarkdown(investigation);
  }, [investigation]);

  const activeNavTitle =
    NAV_ITEMS.find((n) => n.id === activeNav)?.label || 'Overview';

  const showRightPanel =
    isInspectorOpen &&
    (activeNav === 'graph' ||
      activeNav === 'evidence' ||
      activeNav === 'overview');

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#060A14] text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-slate-800/80 bg-[#080D1B] transition-transform duration-200 lg:static lg:translate-x-0 ${
          isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-start justify-between border-b border-slate-800/80 px-4 py-4">
          <div>
            <div className="flex items-center gap-2.5">
              <svg
                width="26"
                height="26"
                viewBox="0 0 28 28"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <path
                  d="M14 2L24 6.5V13.8C24 19.6 19.7 24.4 14 26C8.3 24.4 4 19.6 4 13.8V6.5L14 2Z"
                  stroke="#38BDF8"
                  strokeWidth="1.75"
                  fill="rgba(56, 189, 248, 0.1)"
                />
                <circle cx="14" cy="10" r="2" fill="#38BDF8" />
                <circle cx="9.5" cy="16.5" r="2" fill="#A78BFA" />
                <circle cx="18.5" cy="16.5" r="2" fill="#A78BFA" />
                <path
                  d="M14 12L10.3 15.2M14 12L17.7 15.2M11.5 16.5H16.5"
                  stroke="#94A3B8"
                  strokeWidth="1.3"
                />
              </svg>
              <span className="font-display text-lg font-bold tracking-tight text-slate-50">
                SCAMGRAPH
              </span>
            </div>
            <p className="mt-1.5 text-[11px] leading-snug text-slate-400">
              One message is a warning. Connected patterns reveal the bigger
              picture.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(false)}
            aria-label="Close navigation"
            className="rounded-md p-1 text-slate-400 hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const isActive = activeNav === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveNav(id);
                  setIsMobileSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-sky-500/15 text-sky-200 border border-sky-500/30'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-100 border border-transparent'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-sky-400' : 'text-slate-500'
                  }`}
                />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800/80 p-3.5 space-y-2.5">
          <div className="space-y-1">
            <div className="text-[11px] font-medium text-slate-400">
              Active Case
            </div>
            <div className="truncate text-xs font-medium text-slate-200">
              {investigation.title}
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <span>
                {investigation.isFictionalDemo
                  ? 'Fictional Demo'
                  : 'Live Investigation'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {investigation.report.riskAssessment.riskScore}/100
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetDemo}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Load Fictional Demo</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print flex h-14 shrink-0 items-center justify-between gap-4 border-b border-slate-800/80 bg-[#080D1B]/90 px-4 backdrop-blur-md">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg border border-slate-800 p-1.5 text-slate-300 hover:text-white lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="flex min-w-0 items-center gap-2 text-xs">
              <span className="font-medium text-slate-400 shrink-0">
                {activeNavTitle}
              </span>
              <span className="text-slate-600 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="truncate font-medium text-slate-100 hidden sm:inline">
                {investigation.title}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden md:flex items-center gap-2 text-xs">
              <RiskInlineTag
                risk={investigation.report.riskAssessment.overallRisk}
              />
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-slate-200 tabular-nums">
                {investigation.report.riskAssessment.riskScore}/100
              </span>
            </div>

            <button
              type="button"
              onClick={handleDownloadReport}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-500/60 hover:text-white whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5 text-sky-400" />
              <span>Report</span>
            </button>

            {activeNav !== 'new-investigation' && (
              <button
                type="button"
                onClick={() => setActiveNav('new-investigation')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap shrink-0"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>New Investigation</span>
              </button>
            )}

            {(activeNav === 'graph' ||
              activeNav === 'evidence' ||
              activeNav === 'overview') && (
              <button
                type="button"
                onClick={() => setIsInspectorOpen((v) => !v)}
                aria-label={
                  isInspectorOpen ? 'Hide inspector panel' : 'Show inspector panel'
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white whitespace-nowrap shrink-0"
              >
                {isInspectorOpen ? (
                  <PanelRightClose className="h-4 w-4" />
                ) : (
                  <PanelRightOpen className="h-4 w-4" />
                )}
                <span className="hidden sm:inline">Inspector</span>
              </button>
            )}
          </div>
        </header>

        {analysisError && activeNav !== 'new-investigation' && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 border-b border-rose-500/30 bg-rose-950/30 px-4 py-2.5 text-xs text-rose-200"
          >
            <span>{analysisError}</span>
            <button
              type="button"
              onClick={() => setAnalysisError(null)}
              className="text-rose-300 hover:text-white"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="flex min-h-0 flex-1 overflow-hidden">
          <main className="min-w-0 flex-1 overflow-y-auto">
            {activeNav === 'overview' && (
              <OverviewView
                investigation={investigation}
                onNavigate={setActiveNav}
                onInspectNode={handleInspectNode}
                onRunLiveDemoAnalysis={handleRunLiveDemoAnalysis}
                onDownloadReport={handleDownloadReport}
                isAnalyzing={isAnalyzing}
              />
            )}

            {activeNav === 'new-investigation' && (
              <NewInvestigationView
                activeInvestigation={investigation}
                isAnalyzing={isAnalyzing}
                analysisError={analysisError}
                onAnalyze={runAnalysis}
              />
            )}

            {activeNav === 'graph' && (
              <InvestigationGraph
                investigation={investigation}
                selectedNodeId={selectedNodeId}
                selectedEdgeId={selectedEdgeId}
                onSelectNode={(id) => {
                  setSelectedNodeId(id);
                  if (id) setIsInspectorOpen(true);
                }}
                onSelectEdge={(id) => {
                  setSelectedEdgeId(id);
                  if (id) setIsInspectorOpen(true);
                }}
                onRunLiveDemoAnalysis={handleRunLiveDemoAnalysis}
                isAnalyzing={isAnalyzing}
              />
            )}

            {activeNav === 'evidence' && (
              <EvidenceExplorerView
                investigation={investigation}
                onInspectNode={handleInspectNode}
                onInspectEdge={handleInspectEdge}
              />
            )}

            {activeNav === 'patterns' && (
              <ScamPatternsView
                investigation={investigation}
                onInspectNode={handleInspectNode}
              />
            )}

            {activeNav === 'reports' && (
              <ReportsView investigation={investigation} />
            )}
          </main>

          {showRightPanel && (
            <aside className="no-print fixed inset-y-14 right-0 z-30 w-80 shrink-0 border-l border-slate-800/80 bg-[#080D1B]/95 backdrop-blur-md sm:w-96 xl:static xl:inset-auto xl:w-[360px]">
              <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-2 xl:hidden">
                <span className="text-xs font-medium text-slate-300">
                  Inspector
                </span>
                <button
                  type="button"
                  onClick={() => setIsInspectorOpen(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <InspectorPanel
                investigation={investigation}
                selectedNodeId={selectedNodeId}
                selectedEdgeId={selectedEdgeId}
                onSelectNode={(id) => {
                  setSelectedEdgeId(null);
                  setSelectedNodeId(id);
                }}
                onSelectEdge={(id) => {
                  setSelectedNodeId(null);
                  setSelectedEdgeId(id);
                }}
              />
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
