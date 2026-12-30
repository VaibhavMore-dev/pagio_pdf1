'use client';

import { AlertCircle, ArrowLeft, FileWarning, History, Inbox } from 'lucide-react';
import { en } from '@/lib/copy/en';

export type ErrorKindId = 'unsupported' | 'oversize' | 'draft' | 'generation' | 'empty';

interface ErrorRecoveryScreenProps {
  kind: ErrorKindId;
  onSelectKind: (kind: ErrorKindId) => void;
  onGoHome: () => void;
  onGoEditor: () => void;
  onRetryGenerating: () => void;
  onRestoreSamples: () => void;
}

const ERROR_TABS: readonly { id: ErrorKindId; label: string }[] = [
  { id: 'unsupported', label: en.errors.tabs.unsupported },
  { id: 'oversize', label: en.errors.tabs.oversize },
  { id: 'draft', label: en.errors.tabs.draft },
  { id: 'generation', label: en.errors.tabs.generation },
  { id: 'empty', label: en.errors.tabs.empty },
];

/**
 * Calm, actionable error and recovery states gallery for Phase 0 review.
 * Every message states what happened and the next step to fix it.
 */
export function ErrorRecoveryScreen({
  kind,
  onSelectKind,
  onGoHome,
  onGoEditor,
  onRetryGenerating,
  onRestoreSamples,
}: ErrorRecoveryScreenProps) {
  const isDanger = kind === 'unsupported' || kind === 'oversize' || kind === 'generation';

  const renderIcon = () => {
    if (kind === 'draft') {
      return <History size={22} strokeWidth={1.75} className="text-accent" aria-hidden="true" />;
    }
    if (kind === 'empty') {
      return <Inbox size={22} strokeWidth={1.75} className="text-ink-muted" aria-hidden="true" />;
    }
    if (kind === 'unsupported' || kind === 'oversize') {
      return <FileWarning size={22} strokeWidth={1.75} className="text-danger" aria-hidden="true" />;
    }
    return <AlertCircle size={22} strokeWidth={1.75} className="text-danger" aria-hidden="true" />;
  };

  const renderContent = () => {
    if (kind === 'unsupported') {
      return {
        title: en.errors.unsupported.title,
        body: en.errors.unsupported.body,
        fix: en.errors.unsupported.fix,
        primaryLabel: en.errors.unsupported.primary,
        secondaryLabel: en.errors.unsupported.secondary,
        onPrimary: onGoEditor,
        onSecondary: onGoEditor,
      };
    }
    if (kind === 'oversize') {
      return {
        title: en.errors.oversize.title,
        body: en.errors.oversize.body,
        fix: en.errors.oversize.fix,
        primaryLabel: en.errors.oversize.primary,
        secondaryLabel: en.errors.oversize.secondary,
        onPrimary: onGoEditor,
        onSecondary: onGoEditor,
      };
    }
    if (kind === 'draft') {
      return {
        title: en.errors.draft.title,
        body: en.errors.draft.body,
        fix: en.errors.draft.meta,
        primaryLabel: en.errors.draft.primary,
        secondaryLabel: en.errors.draft.secondary,
        onPrimary: () => {
          onRestoreSamples();
          onGoEditor();
        },
        onSecondary: onGoHome,
      };
    }
    if (kind === 'generation') {
      return {
        title: en.errors.generation.title,
        body: en.errors.generation.body,
        fix: en.errors.generation.fix,
        primaryLabel: en.errors.generation.primary,
        secondaryLabel: en.errors.generation.secondary,
        onPrimary: onRetryGenerating,
        onSecondary: onGoEditor,
      };
    }
    return {
      title: en.errors.empty.title,
      body: en.errors.empty.body,
      fix: en.errors.empty.fix,
      primaryLabel: en.errors.empty.primary,
      secondaryLabel: en.errors.empty.secondary,
      onPrimary: () => {
        onRestoreSamples();
        onGoEditor();
      },
      onSecondary: onGoHome,
    };
  };

  const state = renderContent();

  return (
    <div className="pagio-desk-atmosphere flex min-h-svh flex-col text-ink">
      <header className="pagio-bar sticky top-0 z-20 flex h-14 items-center justify-between border-b border-hairline/70 px-3 md:px-6">
        <button
          type="button"
          onClick={onGoEditor}
          className="pagio-btn-tertiary type-control inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[var(--radius-control)] px-2.5 text-ink"
        >
          <ArrowLeft size={18} strokeWidth={1.75} aria-hidden="true" />
          <span>{en.editor.back}</span>
        </button>

        <span className="type-heading text-ink">{en.brand}</span>
        <span className="w-[64px]" aria-hidden="true" />
      </header>

      <main className="mx-auto flex w-full max-w-[780px] flex-1 flex-col gap-6 px-5 py-8 md:px-8 md:py-12">
        <div className="flex flex-col gap-2">
          <h1 className="type-title text-ink">{en.errors.heading}</h1>
          <p className="type-body text-ink-muted">{en.errors.intro}</p>
        </div>

        {/* Recessed segmented tab well */}
        <div
          role="tablist"
          aria-label={en.errors.heading}
          className="pagio-neu-track flex w-fit max-w-full flex-wrap gap-1.5 rounded-[var(--radius-input)] p-1.5"
        >
          {ERROR_TABS.map((tab) => {
            const active = tab.id === kind;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectKind(tab.id)}
                className={`pagio-press type-caption min-h-[44px] cursor-pointer rounded-[var(--radius-control)] px-3.5 font-medium ${
                  active
                    ? 'pagio-neu-chip-active'
                    : 'border border-transparent bg-transparent text-ink-muted hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Soft elevated error / recovery panel */}
        <section
          role="tabpanel"
          className="pagio-neu-raised-lg flex flex-col gap-5 rounded-[var(--radius-workspace)] p-6 md:p-8"
        >
          <div className="flex items-start gap-4">
            <div
              className={`pagio-neu-inset-sm flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-input)] ${
                isDanger
                  ? 'bg-danger-soft'
                  : kind === 'draft'
                  ? 'bg-surface-teal'
                  : 'bg-surface-muted'
              }`}
            >
              {renderIcon()}
            </div>
            <div className="flex flex-col gap-2">
              <h2 className="type-heading text-ink">{state.title}</h2>
              <p className="type-body text-ink-muted">{state.body}</p>
              <p className="type-caption text-ink-subtle">{state.fix}</p>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-hairline pt-5 sm:flex-row">
            <button
              type="button"
              onClick={state.onPrimary}
              className="pagio-btn-primary type-control inline-flex h-12 cursor-pointer items-center justify-center rounded-[var(--radius-button)] px-6"
            >
              {state.primaryLabel}
            </button>
            <button
              type="button"
              onClick={state.onSecondary}
              className="pagio-btn-secondary type-control inline-flex h-12 cursor-pointer items-center justify-center rounded-[var(--radius-button)] px-6"
            >
              {state.secondaryLabel}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
