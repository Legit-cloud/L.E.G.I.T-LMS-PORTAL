"use client";
import { useEffect, useRef } from "react";

export type ViolationKind =
  | "copy" | "paste" | "cut" | "print" | "devtools_key" | "devtools_open"
  | "tab_hidden" | "window_blur" | "fullscreen_exit";

export const KIND_LABEL: Record<string, string> = {
  copy: "tried to copy", paste: "tried to paste", cut: "tried to cut", print: "tried to print or screenshot",
  devtools_key: "tried to open developer tools", devtools_open: "opened developer tools",
  tab_hidden: "switched to another tab or app", window_blur: "left the exam window",
  fullscreen_exit: "left fullscreen", other: "broke an exam rule",
};

type Opts = {
  enabled: boolean;
  requireFullscreen: boolean;
  onViolation: (kind: ViolationKind) => void;
  onNotice: (text: string) => void;
};

/**
 * Exam integrity guard. Blocks copy/paste/cut/print/right-click/drag/select and the developer-tool shortcuts,
 * and reports leaving the page (tab switch, window blur, leaving fullscreen) or an open developer panel.
 * A browser cannot make cheating impossible; this raises the cost and records every attempt.
 */
export function useExamGuard(opts: Opts) {
  const ref = useRef(opts);
  ref.current = opts;

  useEffect(() => {
    if (!opts.enabled) return;
    const violate = (k: ViolationKind) => ref.current.onViolation(k);
    const notice = (t: string) => ref.current.onNotice(t);
    const lastAt: Record<string, number> = {};
    // One real action often fires several browser events; count each kind at most once per 800 ms.
    const count = (k: ViolationKind) => {
      const now = Date.now();
      if (now - (lastAt[k] ?? 0) < 800) return;
      lastAt[k] = now;
      violate(k);
    };
    const isField = (t: EventTarget | null) => t instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && t.getAttribute("type") !== "radio";

    const stop = (e: Event) => { e.preventDefault(); e.stopPropagation(); };
    const onCopy = (e: Event) => { stop(e); notice("Copying is disabled during the exam."); count("copy"); };
    const onCut = (e: Event) => { stop(e); notice("Cutting is disabled during the exam."); count("cut"); };
    const onPaste = (e: Event) => { stop(e); notice("Pasting is disabled during the exam."); count("paste"); };
    const onContext = (e: Event) => { stop(e); notice("Right-click is disabled during the exam."); };
    const onDrag = (e: Event) => stop(e);
    const onSelect = (e: Event) => { if (!isField(e.target)) e.preventDefault(); };
    const onBeforePrint = () => count("print");

    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      if (e.key === "F12" || (mod && e.shiftKey && ["i", "j", "c", "k"].includes(k)) || (mod && k === "u") || (e.metaKey && e.altKey && ["i", "j", "c", "u"].includes(k))) {
        stop(e); notice("Developer tools are not allowed during the exam."); return count("devtools_key");
      }
      if (e.key === "PrintScreen") {
        try { navigator.clipboard?.writeText(""); } catch { /* ignore */ }
        notice("Screenshots are not allowed during the exam."); return count("print");
      }
      if (mod && k === "c") { stop(e); notice("Copying is disabled during the exam."); return count("copy"); }
      if (mod && k === "x") { stop(e); notice("Cutting is disabled during the exam."); return count("cut"); }
      if (mod && k === "v") { stop(e); notice("Pasting is disabled during the exam."); return count("paste"); }
      if (mod && k === "p") { stop(e); notice("Printing is disabled during the exam."); return count("print"); }
      if (mod && ["a", "s", "f", "g"].includes(k)) stop(e);
    };

    // Leaving the page: one "away" episode is counted once, and re-armed when the student comes back.
    let away = false;
    const leave = (k: ViolationKind) => { if (away) return; away = true; count(k); };
    const back = () => { if (document.visibilityState === "visible" && document.hasFocus()) away = false; };
    const onVis = () => (document.visibilityState === "hidden" ? leave("tab_hidden") : back());
    const onBlur = () => leave("window_blur");
    const onFocus = () => back();

    // Fullscreen: only counted if the student had actually entered it first.
    let wasFullscreen = !!document.fullscreenElement;
    const onFs = () => {
      if (document.fullscreenElement) { wasFullscreen = true; return; }
      if (wasFullscreen && ref.current.requireFullscreen) { wasFullscreen = false; count("fullscreen_exit"); }
    };

    // Developer panel docked to the window shrinks the viewport; check on desktop only (phones resize for other reasons).
    let streak = 0, open = false;
    const poll = window.setInterval(() => {
      if (!window.matchMedia("(pointer: fine)").matches || navigator.maxTouchPoints > 0) return;
      const docked = window.outerWidth - window.innerWidth > 200 || window.outerHeight - window.innerHeight > 240;
      streak = docked ? streak + 1 : 0;
      if (streak >= 2 && !open) { open = true; count("devtools_open"); }
      if (!docked) open = false;
    }, 1000);

    document.addEventListener("copy", onCopy, true);
    document.addEventListener("cut", onCut, true);
    document.addEventListener("paste", onPaste, true);
    document.addEventListener("contextmenu", onContext, true);
    document.addEventListener("dragstart", onDrag, true);
    document.addEventListener("selectstart", onSelect, true);
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("visibilitychange", onVis);
    document.addEventListener("fullscreenchange", onFs);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    window.addEventListener("beforeprint", onBeforePrint);
    return () => {
      window.clearInterval(poll);
      document.removeEventListener("copy", onCopy, true);
      document.removeEventListener("cut", onCut, true);
      document.removeEventListener("paste", onPaste, true);
      document.removeEventListener("contextmenu", onContext, true);
      document.removeEventListener("dragstart", onDrag, true);
      document.removeEventListener("selectstart", onSelect, true);
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("visibilitychange", onVis);
      document.removeEventListener("fullscreenchange", onFs);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("beforeprint", onBeforePrint);
    };
  }, [opts.enabled]);
}
