import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  InvestigationCase,
  InvestigationMessageInput,
  MessageChannel,
} from '../types.ts';
import { SAMPLE_MESSAGE_PRESETS } from '../data/demoInvestigation.ts';

interface DraftMessage {
  id: string;
  channel: MessageChannel;
  sender: string;
  receivedAt: string;
  content: string;
}

interface NewInvestigationViewProps {
  activeInvestigation: InvestigationCase;
  isAnalyzing: boolean;
  analysisError: string | null;
  onAnalyze: (payload: {
    title: string;
    isFictionalDemo: boolean;
    messages: InvestigationMessageInput[];
  }) => Promise<void>;
}

const CHANNELS: MessageChannel[] = [
  'SMS',
  'WhatsApp',
  'Email',
  'Delivery Notification',
];

function createEmptyDraft(index: number): DraftMessage {
  return {
    id: `draft-${Date.now()}-${index}`,
    channel: 'SMS',
    sender: '',
    receivedAt: '',
    content: '',
  };
}

export function NewInvestigationView({
  activeInvestigation,
  isAnalyzing,
  analysisError,
  onAnalyze,
}: NewInvestigationViewProps) {
  const [title, setTitle] = useState('');
  const [mode, setMode] = useState<'new' | 'append'>('new');
  const [isFictionalPreset, setIsFictionalPreset] = useState(false);
  const [drafts, setDrafts] = useState<DraftMessage[]>([
    createEmptyDraft(1),
    createEmptyDraft(2),
  ]);
  const [localError, setLocalError] = useState<string | null>(null);
  const [loadingStage, setLoadingStage] = useState<string>(
    'Stage 1: Analyzing each message independently...'
  );

  useEffect(() => {
    if (!isAnalyzing) return;
    setLoadingStage('Stage 1: Analyzing each message independently...');
    const timer = window.setTimeout(() => {
      setLoadingStage(
        'Stage 2: Comparing indicators, building evidence links & scoring risk...'
      );
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [isAnalyzing]);

  // Detect client-side duplicate drafts to inform user early
  const duplicateDraftIndices = useMemo(() => {
    const seen = new Map<string, number>();
    const dupes = new Set<number>();
    drafts.forEach((d, idx) => {
      const normalized = `${d.sender.trim().toLowerCase()}||${d.content
        .trim()
        .replace(/\s+/g, ' ')
        .toLowerCase()}`;
      if (!d.content.trim()) return;
      if (seen.has(normalized)) {
        dupes.add(idx);
      } else {
        seen.set(normalized, idx);
      }
    });
    return dupes;
  }, [drafts]);

  const updateDraft = (id: string, patch: Partial<DraftMessage>) => {
    setDrafts((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...patch } : d))
    );
    if (localError) setLocalError(null);
  };

  const addDraftSlot = () => {
    if (drafts.length >= 12) return;
    setDrafts((prev) => [...prev, createEmptyDraft(prev.length + 1)]);
  };

  const removeDraftSlot = (id: string) => {
    if (drafts.length <= 1) return;
    setDrafts((prev) => prev.filter((d) => d.id !== id));
  };

  const loadPreset = (presetId: string) => {
    const preset = SAMPLE_MESSAGE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setMode('new');
    setIsFictionalPreset(true);
    setTitle(preset.title);
    setDrafts(
      preset.messages.map((m, i) => ({
        id: `preset-${presetId}-${i + 1}`,
        channel: m.channel,
        sender: m.sender,
        receivedAt: m.receivedAt,
        content: m.content,
      }))
    );
    setLocalError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const nonEmptyDrafts = drafts.filter((d) => d.content.trim().length > 0);
    if (nonEmptyDrafts.length === 0) {
      setLocalError(
        'No message text found. Please paste at least one suspicious message before analyzing.'
      );
      return;
    }

    const tooShortOnly = nonEmptyDrafts.every(
      (d) => d.content.trim().length < 4
    );
    if (tooShortOnly) {
      setLocalError(
        'The entered message text is too short to analyze. Please paste the full message content.'
      );
      return;
    }

    const baseMessages: InvestigationMessageInput[] =
      mode === 'append' ? activeInvestigation.messages : [];

    const combinedMessages: InvestigationMessageInput[] = [
      ...baseMessages,
      ...nonEmptyDrafts.map((d, idx) => {
        const num = baseMessages.length + idx + 1;
        return {
          id: `msg-${num}`,
          label: `MSG-${String(num).padStart(2, '0')}`,
          channel: d.channel,
          sender: d.sender.trim(),
          receivedAt: d.receivedAt.trim(),
          content: d.content.trim(),
        };
      }),
    ];

    const finalTitle =
      mode === 'append'
        ? activeInvestigation.title
        : title.trim() ||
          `Fraud Investigation (${combinedMessages.length} ${
            combinedMessages.length === 1 ? 'Message' : 'Messages'
          })`;

    await onAnalyze({
      title: finalTitle,
      isFictionalDemo:
        mode === 'append'
          ? activeInvestigation.isFictionalDemo
          : isFictionalPreset,
      messages: combinedMessages,
    });
  };

  const displayedError = localError || analysisError;

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-5 sm:p-7">
      <div className="border-b border-slate-800/80 pb-5">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50">
          New Investigation
        </h1>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-300">
          Paste multiple suspicious SMS messages, WhatsApp forwards, emails, or
          delivery notifications. Each message is analyzed individually first,
          then compared to verify direct connections and score observed risk.
        </p>
      </div>

      {/* Mode Selector + Fictional Presets */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-800/90 bg-[#0B1222]/90 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#060A14] p-1">
          <button
            type="button"
            onClick={() => setMode('new')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              mode === 'new'
                ? 'bg-sky-500/20 text-sky-200'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Start Fresh Investigation
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('append');
              setIsFictionalPreset(false);
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              mode === 'append'
                ? 'bg-violet-500/20 text-violet-200'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Add to Active Case ({activeInvestigation.messages.length} msgs)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400">Load fictional sample:</span>
          {SAMPLE_MESSAGE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => loadPreset(preset.id)}
              className="rounded-lg border border-slate-700/80 bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-sky-500/60 hover:text-sky-200 whitespace-nowrap shrink-0"
            >
              {preset.id === 'preset-parcel'
                ? 'Parcel Scam (3 msgs)'
                : 'Electricity / KYC (2 msgs)'}
            </button>
          ))}
        </div>
      </div>

      {isFictionalPreset && mode === 'new' && (
        <div className="flex items-start gap-2.5 rounded-xl border border-sky-500/30 bg-sky-950/20 p-3.5 text-xs text-sky-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
          <span>
            Loaded fictional sample messages. You can edit them or replace them
            with your own suspicious messages before clicking Analyze.
          </span>
        </div>
      )}

      {duplicateDraftIndices.size > 0 && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-950/20 p-3.5 text-xs text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <span>
            Duplicate message detected in your input. SCAMGRAPH will preserve
            the entry for display but exclude duplicates from cross-message
            connection counts to prevent false links.
          </span>
        </div>
      )}

      {displayedError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-950/30 p-4 text-xs text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <div className="space-y-1">
            <div className="font-semibold text-rose-300">
              Analysis could not be completed
            </div>
            <p className="leading-relaxed">{displayedError}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {mode === 'new' && (
          <div className="rounded-xl border border-slate-800/90 bg-[#0B1222]/90 p-4">
            <label
              htmlFor="case-title"
              className="block text-xs font-medium text-slate-300"
            >
              Investigation Title (Optional)
            </label>
            <input
              id="case-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setIsFictionalPreset(false);
              }}
              placeholder="e.g., Suspicious Courier & UPI Collect Messages"
              className="mt-2 w-full rounded-lg border border-slate-800 bg-[#060A14] px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-sky-500/70 focus:outline-none"
            />
          </div>
        )}

        <div className="space-y-4">
          {drafts.map((draft, idx) => {
            const displayNumber =
              mode === 'append'
                ? activeInvestigation.messages.length + idx + 1
                : idx + 1;
            const isDupe = duplicateDraftIndices.has(idx);

            return (
              <div
                key={draft.id}
                className="rounded-xl border border-slate-800/90 bg-[#0B1222]/90 p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-sky-300">
                      MSG-{String(displayNumber).padStart(2, '0')}
                    </span>
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-400">Message Evidence</span>
                    {isDupe && (
                      <>
                        <span className="text-slate-600" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-amber-300">Duplicate text</span>
                      </>
                    )}
                  </div>

                  {drafts.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeDraftSlot(draft.id)}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-400 hover:bg-rose-500/10 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-400">
                      Channel
                    </label>
                    <select
                      value={draft.channel}
                      onChange={(e) =>
                        updateDraft(draft.id, {
                          channel: e.target.value as MessageChannel,
                        })
                      }
                      className="mt-1.5 w-full rounded-lg border border-slate-800 bg-[#060A14] px-3 py-2 text-xs text-slate-100 focus:border-sky-500/70 focus:outline-none"
                    >
                      {CHANNELS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-400">
                      Sender Header / Phone / Email
                    </label>
                    <input
                      type="text"
                      value={draft.sender}
                      onChange={(e) =>
                        updateDraft(draft.id, { sender: e.target.value })
                      }
                      placeholder="e.g., +91-98xxx-xxxxx or VM-INDPST"
                      className="mt-1.5 w-full rounded-lg border border-slate-800 bg-[#060A14] px-3 py-2 font-mono text-xs text-slate-100 placeholder-slate-600 focus:border-sky-500/70 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-400">
                      Received Time (Optional)
                    </label>
                    <input
                      type="text"
                      value={draft.receivedAt}
                      onChange={(e) =>
                        updateDraft(draft.id, { receivedAt: e.target.value })
                      }
                      placeholder="e.g., Today 11:30 AM IST"
                      className="mt-1.5 w-full rounded-lg border border-slate-800 bg-[#060A14] px-3 py-2 text-xs text-slate-100 placeholder-slate-600 focus:border-sky-500/70 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-3">
                  <label className="block text-[11px] font-medium text-slate-400">
                    Suspicious Message Content
                  </label>
                  <textarea
                    rows={3}
                    value={draft.content}
                    onChange={(e) =>
                      updateDraft(draft.id, { content: e.target.value })
                    }
                    placeholder="Paste the exact SMS, WhatsApp text, email body, or delivery notification here..."
                    className="mt-1.5 w-full rounded-lg border border-slate-800 bg-[#060A14] px-3.5 py-2.5 text-sm leading-relaxed text-slate-100 placeholder-slate-600 focus:border-sky-500/70 focus:outline-none"
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={addDraftSlot}
            disabled={drafts.length >= 12 || isAnalyzing}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:text-white disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Add Another Message</span>
          </button>

          <button
            type="submit"
            disabled={isAnalyzing}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-5 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{loadingStage}</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>
                  {mode === 'append'
                    ? 'Add & Run Two-Stage Analysis'
                    : 'Analyze Messages with AI'}
                </span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
