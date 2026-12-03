'use client';

import { useEffect, useLayoutEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles, X } from 'lucide-react';

export interface TourStep {
  id: string;
  selector?: string;
  tab?: string;
  badge?: string;
  title: string;
  description: string;
  tip?: string;
  ctaLabel?: string;
  onCta?: () => void;
}

interface ProductTourProps {
  open: boolean;
  steps: TourStep[];
  onEnsureTab?: (tab: string) => void;
  onClose: () => void;
}

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function ProductTour({ open, steps, onEnsureTab, onClose }: ProductTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);
  const [viewport, setViewport] = useState({ width: 1024, height: 768 });

  const currentStep = steps[stepIndex];

  useEffect(() => {
    if (open) {
      setStepIndex(0);
    }
  }, [open]);

  useEffect(() => {
    if (!open || !currentStep) return;
    if (currentStep.tab && onEnsureTab) {
      onEnsureTab(currentStep.tab);
    }
  }, [open, currentStep, onEnsureTab]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useLayoutEffect(() => {
    if (!open || !currentStep) return;

    function measure() {
      setViewport({ width: window.innerWidth, height: window.innerHeight });

      if (!currentStep.selector) {
        setTargetRect(null);
        return;
      }

      const el = document.querySelector(currentStep.selector) as HTMLElement | null;
      if (!el) {
        setTargetRect(null);
        return;
      }

      const rect = el.getBoundingClientRect();
      const pad = 6;
      setTargetRect({
        top: Math.max(4, rect.top - pad),
        left: Math.max(4, rect.left - pad),
        width: rect.width + pad * 2,
        height: rect.height + pad * 2,
      });
    }

    // Small delay allows tab switch DOM to mount before scrolling & measuring
    const timer = window.setTimeout(() => {
      if (currentStep.selector) {
        const el = document.querySelector(currentStep.selector) as HTMLElement | null;
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        }
      }
      measure();
      window.setTimeout(measure, 280);
    }, 80);

    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [open, stepIndex, currentStep]);

  if (!open || !currentStep) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;
  const isMobile = viewport.width < 640;

  // Compute desktop popover coordinates safely inside viewport
  let popoverStyle: React.CSSProperties = {};
  if (!isMobile && targetRect) {
    const cardWidth = 370;
    const estimatedHeight = 250;
    const spaceBelow = viewport.height - (targetRect.top + targetRect.height);
    const showBelow = spaceBelow >= estimatedHeight + 16 || targetRect.top < estimatedHeight;

    const top = showBelow
      ? Math.min(viewport.height - estimatedHeight - 16, targetRect.top + targetRect.height + 14)
      : Math.max(16, targetRect.top - estimatedHeight - 14);

    const idealLeft = targetRect.left + targetRect.width / 2 - cardWidth / 2;
    const left = Math.max(16, Math.min(viewport.width - cardWidth - 16, idealLeft));

    popoverStyle = {
      position: 'fixed',
      top,
      left,
      width: cardWidth,
    };
  }

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Tour Guiado DuoZelo">
      {/* Backdrop: either full dim (welcome modal) or spotlight cutout around target */}
      {targetRect ? (
        <div
          className="pointer-events-none fixed rounded-2xl ring-2 ring-brand-500 transition-all duration-300"
          style={{
            top: targetRect.top,
            left: targetRect.left,
            width: targetRect.width,
            height: targetRect.height,
            boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.62)',
          }}
        />
      ) : (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-[2px]" />
      )}

      {/* Click-blocker outside card so user navigates cleanly via tour controls */}
      <div className="fixed inset-0" onClick={onClose} />

      {/* Tour Card */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={targetRect && !isMobile ? popoverStyle : undefined}
        className={
          targetRect && !isMobile
            ? 'z-10 rounded-2xl border border-sand-200 bg-white p-5 shadow-2xl transition-all duration-300'
            : isMobile && targetRect
              ? 'fixed inset-x-3 bottom-3 z-10 rounded-2xl border border-sand-200 bg-white p-5 shadow-2xl'
              : 'fixed left-1/2 top-1/2 z-10 w-[calc(100%-24px)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-sand-200 bg-white p-6 shadow-2xl'
        }
      >
        {/* Top bar: progress + close */}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-800">
            <Sparkles className="h-3 w-3" />
            {currentStep.badge ?? `Passo ${stepIndex + 1} de ${steps.length}`}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-sand-100 hover:text-slate-700"
            title="Fechar tour"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Progress dots */}
        <div className="mt-3 flex gap-1">
          {steps.map((s, idx) => (
            <div
              key={s.id}
              className={`h-1.5 flex-1 rounded-full transition-all ${
                idx <= stepIndex ? 'bg-brand-600' : 'bg-sand-200'
              }`}
            />
          ))}
        </div>

        <h3 className="mt-4 text-base font-extrabold text-slate-900">{currentStep.title}</h3>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{currentStep.description}</p>

        {currentStep.tip && (
          <div className="mt-3 rounded-xl border border-brand-100 bg-brand-50/70 px-3 py-2 text-[11px] font-medium text-brand-900">
            💡 {currentStep.tip}
          </div>
        )}

        {currentStep.ctaLabel && currentStep.onCta && (
          <button
            type="button"
            onClick={() => {
              onClose();
              currentStep.onCta?.();
            }}
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-amber-600"
          >
            <CheckCircle2 className="h-4 w-4" />
            {currentStep.ctaLabel}
          </button>
        )}

        {/* Footer navigation */}
        <div className="mt-5 flex items-center justify-between gap-2 border-t border-sand-100 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-slate-400 hover:text-slate-600"
          >
            Pular tour
          </button>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-sand-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-sand-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Voltar
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  onClose();
                } else {
                  setStepIndex((i) => Math.min(steps.length - 1, i + 1));
                }
              }}
              className="inline-flex items-center gap-1 rounded-xl bg-brand-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-800"
            >
              {isLast ? 'Concluir' : 'Próximo'}
              {!isLast && <ArrowRight className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
