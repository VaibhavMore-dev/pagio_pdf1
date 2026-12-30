'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Camera,
  ChevronDown,
  FilePlus2,
  Loader2,
  Menu,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { en } from '@/lib/copy/en';
import type { DraftSummary } from '@/lib/draft-db';
import { PagioMark } from '@/components/brand/PagioMark';
import {
  FeatureLayoutIllustration,
  FeaturePrivacyIllustration,
  FeatureSizeIllustration,
  UploadSheetsIllustration,
} from '@/components/home/HomeIllustrations';
import { ControlPreviewSection } from '@/components/home/ControlPreviewSection';
import { PaperUniverseDecor } from '@/components/home/PaperUniverseDecor';

export interface RejectedFileNotice {
  filename: string;
  message: string;
  fix: string;
}

interface HomeDirectionProps {
  onSelectFiles: (files: FileList | File[]) => void;
  onOpenSampleEditor: () => void;
  rejectedFiles: RejectedFileNotice[];
  onDismissRejected: () => void;
  draftSummary: DraftSummary | null;
  onRestoreDraft: () => void;
  onClearDraft: () => void;
  isIngesting: boolean;
}

const NAV_LINKS = [
  { href: '#converter', label: en.nav.imageToPdf },
  { href: '#how-it-works', label: en.nav.howItWorks },
  { href: '#features', label: en.nav.features },
  { href: '#faq', label: en.nav.faq },
] as const;

/**
 * Redesigned Pagio homepage preserving locked Direction A identity
 * (#0B6B70 Deep Teal, #ECEDEF Desk, #FFFFFF Paper, Hanken Grotesk).
 *
 * All real file ingestion handlers (multi-select, camera capture, drag-and-drop,
 * clipboard paste, validation alerts, and IndexedDB draft recovery) are wired
 * directly to the existing application logic.
 */
export function HomeDirectionA({
  onSelectFiles,
  rejectedFiles,
  onDismissRejected,
  draftSummary,
  onRestoreDraft,
  onClearDraft,
  isIngesting,
}: HomeDirectionProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [isDragging, setIsDragging] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dragDepthRef = useRef(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Support desktop paste (Ctrl+V / Cmd+V) of image files on the home screen
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? []);
      if (files.length > 0) {
        onSelectFiles(files);
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [onSelectFiles]);

  // Close mobile menu with Escape
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mobileMenuOpen]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      onSelectFiles(files);
    }
    // Reset value so re-selecting the exact same file triggers onChange again
    e.target.value = '';
  };

  const handleDragEnter = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    dragDepthRef.current += 1;
    setIsDragging(true);
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    dragDepthRef.current = 0;
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      onSelectFiles(files);
    }
  };

  const openFilePicker = () => {
    setMobileMenuOpen(false);
    fileInputRef.current?.click();
  };

  const openCameraPicker = () => {
    setMobileMenuOpen(false);
    cameraInputRef.current?.click();
  };

  const featureIllustration = (id: string) => {
    if (id === 'privacy') return <FeaturePrivacyIllustration />;
    if (id === 'layout') return <FeatureLayoutIllustration />;
    return <FeatureSizeIllustration />;
  };

  return (
    <div
      className="min-h-svh bg-desk text-ink"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Hidden native inputs: multi-select kept strictly separate from camera capture */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        onChange={handleFileChange}
        className="sr-only"
        aria-label={en.hero.selectImages}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="sr-only"
        aria-label={en.hero.takePhoto}
      />

      {/* Sticky translucent Neumorphic top navigation bar */}
      <header className="pagio-header-glass sticky top-0 z-30 border-b border-hairline/80">
        <div className="mx-auto flex h-16 w-full max-w-[1380px] items-center justify-between gap-4 px-5 sm:px-6 md:h-[66px] md:px-10 lg:px-12">
          {/* Brand mark + wordmark */}
          <a
            href="#top"
            aria-label={en.nav.homeAria}
            className="inline-flex shrink-0 items-center gap-3 whitespace-nowrap text-ink no-underline transition-opacity duration-150 hover:opacity-85"
          >
            <span className="pagio-neu-raised-sm inline-flex h-10 w-10 items-center justify-center rounded-[11px] p-1">
              <PagioMark size={28} />
            </span>
            <span className="text-[1.3125rem] leading-none font-bold tracking-[-0.025em] text-ink">
              {en.brand}
            </span>
          </a>

          {/* Concise single-line desktop nav (no duplicate CTA) */}
          <nav
            aria-label="Primary"
            className="hidden items-center gap-4 md:flex lg:gap-6"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="pagio-nav-link type-control inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap text-ink-muted no-underline hover:text-ink"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Mobile menu toggle only */}
          <button
            type="button"
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? en.nav.menuClose : en.nav.menuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="pagio-icon-btn inline-flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-input)] text-ink md:hidden"
          >
            {mobileMenuOpen ? (
              <X size={22} strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Menu size={22} strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Compact mobile navigation drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="pagio-neu-raised border-t border-hairline px-5 py-2.5 md:hidden"
          >
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="pagio-btn-tertiary type-control flex min-h-[48px] items-center rounded-[var(--radius-control)] px-3 text-ink no-underline hover:text-accent"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>

      <main id="top">
        {/* Hero + sculptural Paper Universe + prominent raised Neumorphic converter workspace */}
        <section
          id="converter"
          className="pagio-hero-atmosphere relative scroll-mt-16 overflow-x-clip px-4 pt-5 pb-14 sm:px-6 sm:pt-7 sm:pb-16 md:px-10 md:pt-5 md:pb-16 lg:px-12 lg:pt-6"
        >
          <PaperUniverseDecor />

          <div className="relative z-10 mx-auto w-full max-w-[1320px]">
            {/* Editorial oversized Hanken Grotesk headline with Deep Teal emphasis */}
            <div className="mx-auto mb-4 max-w-[960px] text-center sm:mb-5">
              <h1 className="type-display mx-auto text-ink">
                <span className="block">{en.hero.headlineLead}</span>
                <span className="block">
                  {en.hero.headlineMiddle}{' '}
                  <span className="pagio-accent-text whitespace-nowrap">
                    {en.hero.headlineAccent}
                  </span>
                </span>
              </h1>
              <p className="type-lead mx-auto mt-2.5 max-w-[66ch] text-balance text-ink-muted sm:mt-3">
                {en.hero.supporting}
              </p>
            </div>

            {/* Draft recovery banner styled as a soft raised notice */}
            {draftSummary && (
              <div
                role="status"
                className="pagio-neu-raised mx-auto mb-5 flex max-w-[1000px] flex-col gap-3 rounded-[var(--radius-panel)] px-5 py-4 text-ink sm:flex-row sm:items-center sm:justify-between sm:px-6 2xl:max-w-[1120px]"
              >
                <div className="flex items-start gap-3">
                  <span className="pagio-neu-inset-sm mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-control)] text-accent">
                    <RotateCcw size={18} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <span className="type-control text-ink">
                      {en.hero.draftBannerTitle(draftSummary.pageCount)}
                    </span>
                    <span className="type-caption text-ink-muted">
                      {en.hero.draftBannerMeta}
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3 pl-13 sm:pl-0">
                  <button
                    type="button"
                    onClick={onRestoreDraft}
                    className="pagio-btn-primary type-control min-h-[46px] cursor-pointer rounded-[var(--radius-button)] px-5"
                  >
                    {en.hero.draftRestore}
                  </button>
                  <button
                    type="button"
                    onClick={onClearDraft}
                    className="pagio-btn-secondary type-control min-h-[46px] cursor-pointer rounded-[var(--radius-button)] px-5 text-ink-muted"
                  >
                    {en.hero.draftClear}
                  </button>
                </div>
              </div>
            )}

            {/* Main soft-raised near-white Neumorphic converter workspace framed by floating paper objects */}
            <div className="pagio-workspace mx-auto w-full max-w-[1020px] rounded-[22px] p-3.5 sm:rounded-[24px] sm:p-5 md:px-7 md:py-4.5 2xl:max-w-[1120px]">
              {/* Clean tool identity strip */}
              <div className="mb-2.5 flex items-center justify-center gap-3 px-1 pb-0.5 sm:mb-3 sm:justify-start">
                <span className="text-[0.9375rem] leading-none font-semibold text-accent">
                  {en.hero.workspaceTag}
                </span>
                <span aria-hidden="true" className="h-4 w-px bg-hairline-strong" />
                <span className="type-caption font-medium text-ink">
                  {en.hero.workspaceFormats}
                </span>
              </div>

              {/* Recessed Neumorphic upload well */}
              <div
                role="region"
                aria-label={en.hero.sheetEmptyLabel}
                onClick={(e) => {
                  // Clicking empty dropzone area opens picker without double-firing buttons
                  if (e.target === e.currentTarget) openFilePicker();
                }}
                className={`pagio-dropzone flex min-h-[276px] cursor-pointer flex-col items-center justify-center rounded-[16px] px-5 py-6 text-center sm:min-h-[296px] sm:rounded-[18px] sm:px-10 sm:py-7 md:min-h-[304px] md:py-7 ${
                  isDragging ? 'pagio-dropzone-active' : ''
                }`}
              >
                {/* 1. Document illustration */}
                <div
                  className="mb-2.5 flex items-center justify-center sm:mb-3.5"
                  onClick={openFilePicker}
                >
                  {isIngesting ? (
                    <div className="pagio-neu-raised flex h-[104px] w-[104px] items-center justify-center rounded-full text-accent sm:h-[116px] sm:w-[116px]">
                      <Loader2
                        size={36}
                        strokeWidth={1.75}
                        className="animate-spin"
                        aria-hidden="true"
                      />
                    </div>
                  ) : (
                    <UploadSheetsIllustration active={isDragging} />
                  )}
                </div>

                {/* 2. Prominent converter heading */}
                <h2 className="type-drop-heading text-ink">
                  {isIngesting
                    ? en.hero.uploadingTitle
                    : isDragging
                    ? en.hero.dropActive
                    : en.hero.dropTitle}
                </h2>

                {/* 3. Clear concise upload prompt */}
                <p className="mt-2 max-w-[42ch] text-[1.03125rem] leading-[1.5] text-balance text-ink-muted sm:text-[1.125rem]">
                  {isIngesting ? en.hero.uploadingHint : en.hero.dropHint}
                </p>

                {/* 4 & 5. Primary raised Deep Teal & Secondary raised neutral actions */}
                <div className="mt-4 flex w-full max-w-[420px] flex-col gap-2.5 sm:mt-5 sm:w-auto sm:max-w-none sm:flex-row sm:items-center sm:gap-4">
                  <button
                    type="button"
                    disabled={isIngesting}
                    onClick={openFilePicker}
                    className="pagio-btn-primary inline-flex h-14 min-w-[218px] cursor-pointer items-center justify-center gap-2.5 whitespace-nowrap rounded-[14px] px-8 text-[1.03125rem] font-semibold tracking-[-0.008em] disabled:cursor-not-allowed disabled:opacity-60 sm:h-[58px] sm:min-w-[238px] sm:px-9 sm:text-[1.0625rem]"
                  >
                    <FilePlus2 size={20} strokeWidth={1.85} aria-hidden="true" />
                    <span>{en.hero.selectImages}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isIngesting}
                    onClick={openCameraPicker}
                    className="pagio-btn-secondary inline-flex h-14 cursor-pointer items-center justify-center gap-2.5 whitespace-nowrap rounded-[14px] px-7 text-[1rem] font-semibold disabled:cursor-not-allowed disabled:opacity-60 sm:h-[58px] sm:px-8 sm:text-[1.03125rem]"
                  >
                    <Camera size={20} strokeWidth={1.8} aria-hidden="true" />
                    <span>{en.hero.takePhoto}</span>
                  </button>
                </div>

                {/* Non-blocking validation errors when selected files cannot be added */}
                {rejectedFiles.length > 0 && (
                  <div
                    role="alert"
                    className="mt-6 w-full max-w-[660px] rounded-[var(--radius-input)] border border-danger/25 bg-danger-soft px-4 py-3.5 text-left text-ink"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2 text-danger">
                        <AlertCircle size={17} strokeWidth={1.75} aria-hidden="true" />
                        <span className="type-control">
                          {en.editor.rejectedHeading(rejectedFiles.length)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={onDismissRejected}
                        className="type-caption min-h-[34px] shrink-0 cursor-pointer rounded-[6px] px-2.5 text-ink-muted hover:bg-paper/70 hover:text-ink"
                      >
                        {en.editor.dismiss}
                      </button>
                    </div>
                    <ul className="m-0 mt-1.5 list-none space-y-1 p-0">
                      {rejectedFiles.map((item, idx) => (
                        <li key={`${item.filename}-${idx}`} className="type-caption text-ink-muted">
                          <span className="font-medium text-ink">{item.message}</span>{' '}
                          {item.fix}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* 6. Supported file-format information */}
                <p className="type-caption mt-4 max-w-[62ch] text-balance tabular-nums text-ink-subtle sm:mt-5">
                  {en.hero.formats}
                </p>

                {/* 7. Privacy reassurance separated by a fine divider */}
                <div className="mt-2.5 flex max-w-[620px] flex-col items-center gap-1 border-t border-hairline-teal/65 pt-2.5 text-center sm:max-w-none sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-1.5">
                  <ShieldCheck
                    size={16}
                    strokeWidth={1.8}
                    className="shrink-0 text-accent"
                    aria-hidden="true"
                  />
                  <span className="type-caption font-semibold text-ink">
                    {en.hero.privacyLead}
                  </span>
                  <span className="type-caption text-ink-muted">
                    {en.hero.privacyDetail}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature section — asymmetric editorial header + soft raised drafting panels */}
        <section
          id="features"
          className="pagio-band-stone scroll-mt-16 border-t border-hairline px-4 py-18 sm:px-6 md:px-10 md:py-26 lg:px-12"
        >
          <div className="mx-auto w-full max-w-[1280px]">
            <div className="mb-12 grid grid-cols-1 gap-4 md:mb-16 lg:grid-cols-12 lg:items-end lg:gap-10">
              <div className="lg:col-span-7">
                <h2 className="type-title text-ink">{en.sections.features.title}</h2>
              </div>
              <p className="type-lead max-w-[44ch] text-ink-muted lg:col-span-5 lg:justify-self-end lg:text-right">
                {en.sections.features.lead}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
              {en.sections.features.items.map((item, idx) => (
                <article
                  key={item.id}
                  className="pagio-feature-card group flex flex-col rounded-[var(--radius-panel)] p-5 sm:p-6 sm:last:col-span-2 sm:last:mx-auto sm:last:w-full sm:last:max-w-[calc(50%-0.875rem)] lg:last:col-span-1 lg:last:max-w-none"
                >
                  <div className="pagio-dotted-bg relative mb-6 flex min-h-[158px] items-center justify-center rounded-[12px] sm:min-h-[172px]">
                    <span className="absolute top-3 left-3.5 text-[0.75rem] font-semibold tabular-nums tracking-[0.04em] text-ink-subtle">
                      0{idx + 1}
                    </span>
                    {featureIllustration(item.id)}
                  </div>
                  <h3 className="type-heading text-ink">{item.title}</h3>
                  <p className="type-body mt-2.5 flex-1 text-[0.96875rem] leading-[1.58] text-ink-muted">
                    {item.body}
                  </p>
                  <a
                    href={item.href}
                    className="pagio-btn-tertiary type-control mt-5 inline-flex min-h-[40px] items-center gap-1.5 self-start rounded-[var(--radius-control)] px-2 -ml-2 text-ink no-underline hover:text-accent"
                  >
                    <span>{item.linkLabel}</span>
                    <ArrowUpRight
                      size={16}
                      strokeWidth={1.75}
                      aria-hidden="true"
                      className="transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                  </a>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* How it works — miniature application scenes + live interactive sheet formatting preview */}
        <section
          id="how-it-works"
          className="pagio-band-ivory scroll-mt-16 border-t border-hairline px-4 py-18 sm:px-6 md:px-10 md:py-26 lg:px-12"
        >
          <div className="mx-auto w-full max-w-[1280px]">
            <div className="mx-auto mb-12 max-w-[680px] text-center md:mb-14">
              <h2 className="type-title text-ink">{en.sections.howItWorks.title}</h2>
              <p className="type-lead mt-3 text-ink-muted">{en.sections.howItWorks.lead}</p>
            </div>

            <ol className="m-0 grid list-none grid-cols-1 gap-6 p-0 md:grid-cols-3 md:gap-7">
              {en.sections.howItWorks.steps.map((step, idx) => (
                <li
                  key={step.number}
                  className="pagio-neu-raised flex flex-col gap-4 rounded-[var(--radius-panel)] p-6"
                >
                  {/* Miniature visual representation of each real Pagio step */}
                  <div
                    aria-hidden="true"
                    className="pagio-neu-inset flex h-[96px] items-center justify-center rounded-[12px] px-4"
                  >
                    {idx === 0 && (
                      <div className="flex items-center gap-2">
                        <div className="h-[54px] w-[40px] -rotate-[7deg] rounded-[3px] border border-hairline-strong bg-paper shadow-sm" />
                        <div className="flex h-[60px] w-[46px] flex-col items-center justify-center gap-1 rounded-[3px] border border-accent/35 bg-teal-pale shadow-sm">
                          <span className="h-[2px] w-4 rounded-full bg-accent/60" />
                          <span className="h-[2px] w-2.5 rounded-full bg-accent/35" />
                        </div>
                        <div className="h-[52px] w-[38px] rotate-[6deg] rounded-[3px] border border-hairline-strong bg-paper shadow-sm" />
                      </div>
                    )}
                    {idx === 1 && (
                      <div className="flex items-center gap-3">
                        <div className="relative h-[62px] w-[46px] rounded-[3px] border border-accent/50 bg-paper p-1.5 shadow-sm">
                          <div className="h-[34px] w-full rounded-[2px] border border-dashed border-accent/45 bg-teal-soft" />
                          <div className="mt-1.5 h-[2.5px] w-3/4 rounded-full bg-ink/15" />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <div className="h-2.5 w-14 rounded-full bg-surface-muted" />
                          <div className="h-2.5 w-10 rounded-full bg-accent/25" />
                          <div className="h-2.5 w-12 rounded-full bg-surface-muted" />
                        </div>
                      </div>
                    )}
                    {idx === 2 && (
                      <div className="flex items-center gap-3">
                        <div className="flex h-[62px] w-[46px] flex-col justify-between rounded-[3px] border border-hairline-strong bg-paper p-1.5 shadow-sm">
                          <div className="space-y-1">
                            <div className="h-[20px] w-full rounded-[1px] bg-teal-soft" />
                            <div className="h-[2.5px] w-full rounded-full bg-ink/15" />
                            <div className="h-[2.5px] w-2/3 rounded-full bg-ink/10" />
                          </div>
                          <span className="text-center text-[7px] font-semibold text-accent">PDF</span>
                        </div>
                        <div className="w-[74px] space-y-1.5">
                          <div className="flex items-center justify-between text-[9px] font-semibold tabular-nums">
                            <span className="text-ink-subtle">Size</span>
                            <span className="text-accent">200 KB</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-teal-soft">
                            <div className="h-full w-3/4 rounded-full bg-accent" />
                          </div>
                          <div className="h-[3px] w-10 rounded-full bg-success/50" />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-baseline gap-2.5">
                    <span className="text-[0.8125rem] font-bold tabular-nums text-accent">
                      0{step.number}
                    </span>
                    <h3 className="type-heading text-ink">{step.heading}</h3>
                  </div>
                  <p className="type-body text-[0.96875rem] leading-[1.55] text-ink-muted">
                    {step.body}
                  </p>
                </li>
              ))}
            </ol>

            {/* Live interactive formatting preview inside a raised drafting card */}
            <div className="pagio-neu-raised-lg mt-12 rounded-[var(--radius-workspace)] p-5 sm:p-8 md:mt-16 md:p-10">
              <ControlPreviewSection />
            </div>
          </div>
        </section>

        {/* Supported formats and limits */}
        <section
          id="formats"
          className="pagio-band-stone scroll-mt-16 border-t border-hairline px-4 py-18 sm:px-6 md:px-10 md:py-26 lg:px-12"
        >
          <div className="mx-auto w-full max-w-[1060px]">
            <div className="mx-auto mb-12 max-w-[660px] text-center">
              <h2 className="type-title text-ink">{en.sections.formats.title}</h2>
              <p className="type-lead mt-3 text-ink-muted">{en.sections.formats.lead}</p>
            </div>

            <dl className="pagio-neu-raised m-0 divide-y divide-hairline rounded-[var(--radius-panel)] bg-paper/85 px-6 py-2 sm:px-8">
              {en.sections.formats.items.map((item) => (
                <div
                  key={item.label}
                  className="grid grid-cols-1 gap-1.5 py-4.5 sm:grid-cols-12 sm:gap-6"
                >
                  <dt className="type-control text-ink sm:col-span-4">{item.label}</dt>
                  <dd className="type-body m-0 text-[0.96875rem] leading-[1.55] text-ink-muted tabular-nums sm:col-span-8">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Privacy by Design — open teal-mist editorial band (no box around every point) */}
        <section
          id="privacy"
          className="pagio-band-teal scroll-mt-16 border-t border-hairline px-4 py-18 sm:px-6 md:px-10 md:py-26 lg:px-12"
        >
          <div className="mx-auto w-full max-w-[1280px]">
            <div className="mx-auto mb-14 max-w-[680px] text-center">
              <h2 className="type-title text-ink">{en.sections.privacy.title}</h2>
              <p className="type-lead mt-3 text-ink-muted">{en.sections.privacy.lead}</p>
            </div>

            <div className="grid grid-cols-1 gap-8 border-t border-hairline-teal/65 pt-10 md:grid-cols-3 md:gap-10">
              {en.sections.privacy.points.map((point, idx) => (
                <div key={point.heading} className="flex flex-col gap-2.5">
                  <span className="text-[0.75rem] font-semibold tabular-nums tracking-[0.04em] text-accent">
                    0{idx + 1}
                  </span>
                  <h3 className="type-control text-[1.125rem] font-semibold text-ink">
                    {point.heading}
                  </h3>
                  <p className="type-body text-[0.96875rem] leading-[1.6] text-ink-muted">
                    {point.body}
                  </p>
                </div>
              ))}
            </div>

            <p className="type-caption mx-auto mt-12 max-w-[70ch] text-center text-ink-subtle">
              {en.sections.privacy.disclosure}
            </p>
          </div>
        </section>

        {/* Accessible FAQ Accordion — asymmetric two-column editorial split on desktop */}
        <section
          id="faq"
          className="pagio-band-ivory scroll-mt-16 border-t border-hairline px-4 py-18 sm:px-6 md:px-10 md:py-26 lg:px-12"
        >
          <div className="mx-auto grid w-full max-w-[1280px] grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:sticky lg:top-24 lg:col-span-4 lg:self-start">
              <h2 className="type-title text-ink">{en.sections.faq.title}</h2>
              <p className="type-lead mt-3 max-w-[34ch] text-ink-muted">
                {en.sections.faq.lead}
              </p>
            </div>

            <div className="flex flex-col gap-3 lg:col-span-8">
              {en.sections.faq.items.map((item, idx) => {
                const isOpen = openFaq === idx;
                const answerId = `faq-answer-${idx}`;
                return (
                  <div
                    key={item.q}
                    className={`rounded-[var(--radius-panel)] transition-colors duration-200 ${
                      isOpen ? 'pagio-neu-raised bg-paper' : 'pagio-neu-raised-sm'
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={answerId}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex min-h-[60px] w-full cursor-pointer items-center justify-between gap-4 rounded-[var(--radius-panel)] px-5 py-4 text-left text-ink transition-colors hover:text-accent sm:px-6"
                    >
                      <span className="type-control text-[1rem] font-medium text-ink">
                        {item.q}
                      </span>
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                          isOpen ? 'pagio-neu-inset-sm text-accent' : 'bg-surface-muted/70 text-ink-muted'
                        }`}
                      >
                        <ChevronDown
                          size={16}
                          strokeWidth={1.75}
                          aria-hidden="true"
                          className={`transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </span>
                    </button>
                    <div
                      id={answerId}
                      data-open={isOpen}
                      className="pagio-accordion"
                    >
                      <div>
                        <p className="type-body px-5 pb-5 pr-12 text-[0.96875rem] leading-[1.6] text-ink-muted sm:px-6">
                          {item.a}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Minimal footer (only real implemented section links) */}
      <footer className="pagio-band-stone border-t border-hairline px-4 py-14 sm:px-6 md:px-10 md:py-16 lg:px-12">
        <div className="mx-auto w-full max-w-[1280px]">
          <div className="grid grid-cols-1 gap-8 pb-10 sm:grid-cols-2 md:grid-cols-12">
            <div className="flex flex-col gap-3 md:col-span-5">
              <a
                href="#top"
                className="inline-flex items-center gap-2.5 self-start text-ink no-underline"
              >
                <span className="pagio-neu-raised-sm inline-flex h-8 w-8 items-center justify-center rounded-[9px] p-1">
                  <PagioMark size={22} />
                </span>
                <span className="text-[1.125rem] leading-none font-bold tracking-[-0.022em] text-ink">
                  {en.brand}
                </span>
              </a>
              <p className="type-caption max-w-[40ch] text-[0.875rem] leading-[1.55] text-ink-muted">
                {en.footer.description}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 md:col-span-3 md:col-start-7">
              <span className="type-caption font-semibold text-ink">Product</span>
              <a href="#converter" className="type-caption text-ink-muted no-underline hover:text-accent">
                {en.nav.imageToPdf}
              </a>
              <a href="#features" className="type-caption text-ink-muted no-underline hover:text-accent">
                {en.nav.features}
              </a>
              <a href="#how-it-works" className="type-caption text-ink-muted no-underline hover:text-accent">
                {en.nav.howItWorks}
              </a>
              <a href="#formats" className="type-caption text-ink-muted no-underline hover:text-accent">
                Formats &amp; limits
              </a>
            </div>

            <div className="flex flex-col gap-2.5 md:col-span-3">
              <span className="type-caption font-semibold text-ink">Information</span>
              <a href="#privacy" className="type-caption text-ink-muted no-underline hover:text-accent">
                Privacy Policy
              </a>
              <a href="#faq" className="type-caption text-ink-muted no-underline hover:text-accent">
                {en.nav.faq}
              </a>
              <span className="type-caption text-ink-subtle">
                {en.footer.draftNotice}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2 border-t border-hairline pt-6 sm:flex-row sm:items-center sm:justify-between">
            <span className="type-caption text-ink-muted">{en.footer.note}</span>
            <span className="type-caption text-ink-subtle">{en.footer.privacyNote}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
