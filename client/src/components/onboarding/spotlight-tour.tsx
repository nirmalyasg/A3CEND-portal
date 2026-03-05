import React, { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export interface SpotlightStep {
  target?: string;
  icon: React.ElementType;
  title: string;
  description: string;
  tip?: string;
  cardPosition?: "top" | "bottom" | "left" | "right" | "center";
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface SpotlightTourProps {
  open: boolean;
  onClose: () => void;
  steps: SpotlightStep[];
  color?: string;
  sectionLabel?: string;
}

const PADDING = 10;
const CARD_WIDTH = 360;
const CARD_HEIGHT_ESTIMATE = 240;

function getCardStyle(
  rect: SpotlightRect | null,
  preferredPos: string | undefined
): React.CSSProperties {
  if (!rect) {
    return {
      position: "fixed",
      top: "50%",
      left: "50%",
      transform: "translate(-50%, -50%)",
      width: CARD_WIDTH,
      zIndex: 60,
    };
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const spaceBelow = vh - (rect.top + rect.height + PADDING);
  const spaceAbove = rect.top - PADDING;
  const spaceRight = vw - (rect.left + rect.width + PADDING);
  const spaceLeft = rect.left - PADDING;

  let position: React.CSSProperties = {};

  const place = preferredPos || (spaceBelow >= CARD_HEIGHT_ESTIMATE ? "bottom" : spaceAbove >= CARD_HEIGHT_ESTIMATE ? "top" : spaceRight >= CARD_WIDTH ? "right" : "center");

  if (place === "bottom") {
    const left = Math.max(12, Math.min(vw - CARD_WIDTH - 12, rect.left + rect.width / 2 - CARD_WIDTH / 2));
    position = { position: "fixed", top: rect.top + rect.height + PADDING + 8, left, width: CARD_WIDTH, zIndex: 60 };
  } else if (place === "top") {
    const left = Math.max(12, Math.min(vw - CARD_WIDTH - 12, rect.left + rect.width / 2 - CARD_WIDTH / 2));
    position = { position: "fixed", bottom: vh - rect.top + PADDING + 8, left, width: CARD_WIDTH, zIndex: 60 };
  } else if (place === "right") {
    const top = Math.max(12, Math.min(vh - CARD_HEIGHT_ESTIMATE - 12, rect.top + rect.height / 2 - CARD_HEIGHT_ESTIMATE / 2));
    position = { position: "fixed", top, left: rect.left + rect.width + PADDING + 8, width: CARD_WIDTH, zIndex: 60 };
  } else if (place === "left") {
    const top = Math.max(12, Math.min(vh - CARD_HEIGHT_ESTIMATE - 12, rect.top + rect.height / 2 - CARD_HEIGHT_ESTIMATE / 2));
    position = { position: "fixed", top, right: vw - rect.left + PADDING + 8, width: CARD_WIDTH, zIndex: 60 };
  } else {
    position = { position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: CARD_WIDTH, zIndex: 60 };
  }

  return position;
}

export default function SpotlightTour({
  open,
  onClose,
  steps,
  color = "from-[#fa6793] to-[#e55a87]",
  sectionLabel = "Page Tour",
}: SpotlightTourProps) {
  const [step, setStep] = useState(0);
  const [spotlightRect, setSpotlightRect] = useState<SpotlightRect | null>(null);

  const current = steps[step];
  const isFirst = step === 0;
  const isLast = step === steps.length - 1;

  const updateSpotlight = useCallback(() => {
    if (!current?.target) {
      setSpotlightRect(null);
      return;
    }
    const el = document.querySelector(current.target);
    if (!el) {
      setSpotlightRect(null);
      return;
    }
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => {
      const r = el.getBoundingClientRect();
      setSpotlightRect({ top: r.top, left: r.left, width: r.width, height: r.height });
    }, 350);
  }, [current?.target]);

  useEffect(() => {
    if (!open) {
      setStep(0);
      setSpotlightRect(null);
      return;
    }
    updateSpotlight();
  }, [open, step, updateSpotlight]);

  useEffect(() => {
    const handleResize = () => updateSpotlight();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [updateSpotlight]);

  const handleNext = () => {
    if (isLast) { handleClose(); } else { setStep((s) => s + 1); }
  };
  const handlePrev = () => { if (!isFirst) setStep((s) => s - 1); };
  const handleClose = () => { setStep(0); setSpotlightRect(null); onClose(); };

  if (!open) return null;

  const Icon = current.icon;
  const cardStyle = getCardStyle(spotlightRect, current.cardPosition);

  return (
    <>
      {/* Dark overlay */}
      <div
        className="fixed inset-0 z-50 pointer-events-none"
        style={{ background: "rgba(0,0,0,0.65)" }}
      />

      {/* Spotlight cutout (box-shadow trick) */}
      {spotlightRect && (
        <div
          className="pointer-events-none"
          style={{
            position: "fixed",
            top: spotlightRect.top - PADDING,
            left: spotlightRect.left - PADDING,
            width: spotlightRect.width + PADDING * 2,
            height: spotlightRect.height + PADDING * 2,
            borderRadius: 10,
            boxShadow: "0 0 0 9999px rgba(0,0,0,0.65)",
            border: "2px solid rgba(250, 103, 147, 0.7)",
            zIndex: 51,
            transition: "all 0.3s ease",
          }}
        />
      )}

      {/* Click-blocker overlay (allows clicks on card only) */}
      <div
        className="fixed inset-0 z-55"
        style={{ zIndex: 55 }}
        onClick={handleClose}
      />

      {/* Tour Card */}
      <div
        style={{ ...cardStyle, zIndex: 60 }}
        onClick={(e) => e.stopPropagation()}
        className="rounded-2xl overflow-hidden shadow-2xl border-0"
      >
        {/* Gradient header */}
        <div className={`bg-gradient-to-br ${color} px-5 pt-5 pb-6 relative`}>
          <button
            onClick={handleClose}
            className="absolute top-3 right-3 text-white/70 hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-2 mb-3">
            <div className="bg-white/20 rounded-lg p-1.5">
              <Icon className="h-4 w-4 text-white" />
            </div>
            <div>
              <p className="text-white/70 text-[10px] font-semibold uppercase tracking-wider">{sectionLabel}</p>
              <h3 className="text-white font-bold text-base leading-tight">{current.title}</h3>
            </div>
          </div>

          <p className="text-white/85 text-sm leading-relaxed">{current.description}</p>
        </div>

        {/* Body */}
        <div className="px-5 py-4 bg-white">
          {current.tip && (
            <div className="rounded-lg p-3 mb-4 bg-slate-50 border border-slate-100">
              <p className="text-xs text-slate-600">
                <span className="text-[#fa6793] font-semibold">Tip: </span>
                {current.tip}
              </p>
            </div>
          )}

          {/* Step dots */}
          <div className="flex items-center justify-center gap-1.5 mb-4">
            {steps.map((_, i) => (
              <button
                key={i}
                onClick={() => setStep(i)}
                className={cn(
                  "rounded-full transition-all duration-200",
                  i === step
                    ? "w-5 h-1.5 bg-[#fa6793]"
                    : "w-1.5 h-1.5 bg-slate-200 hover:bg-slate-300"
                )}
              />
            ))}
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">{step + 1} of {steps.length}</span>
            <div className="flex items-center gap-2">
              {!isFirst && (
                <Button variant="outline" size="sm" onClick={handlePrev} className="h-8 px-3 text-xs border-slate-200">
                  <ChevronLeft className="h-3.5 w-3.5 mr-1" />Back
                </Button>
              )}
              <Button
                size="sm"
                onClick={handleNext}
                className={`h-8 px-4 text-xs text-white bg-gradient-to-r ${color} border-0 hover:opacity-90`}
              >
                {isLast ? "Done" : "Next"}
                {!isLast && <ChevronRight className="h-3.5 w-3.5 ml-1" />}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
