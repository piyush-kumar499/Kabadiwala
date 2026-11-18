"use client";

import { useEffect, useRef, useState } from "react";

const STORAGE_KEY = "kw_intro_banner_seen";

/**
 * Full-screen announcement shown once when a visitor lands on the site.
 * Dismissal is remembered for the browser session, so it never gets in the way
 * while someone is browsing listings.
 */
export function AnnouncementBanner() {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMounted(true);
    try {
      if (!sessionStorage.getItem(STORAGE_KEY)) setOpen(true);
    } catch {
      setOpen(true);
    }
  }, []);

  useEffect(() => {
    if (!open) return;

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function dismiss() {
    setOpen(false);
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      /* ignore private-mode storage errors */
    }
  }

  if (!mounted || !open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="intro-banner-title"
      className="intro-overlay fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-brand-900 px-5 py-14 text-center"
    >
      {/* decorative background */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_55%_at_50%_0%,rgba(67,189,128,0.4),transparent_70%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 left-1/2 size-[36rem] -translate-x-1/2 rounded-full border border-white/10"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-20 left-1/2 size-[24rem] -translate-x-1/2 rounded-full border border-white/10"
      />

      {/* small close button */}
      <button
        ref={closeRef}
        type="button"
        onClick={dismiss}
        aria-label="बैनर बंद करें"
        className="fixed right-4 top-4 grid size-9 place-items-center rounded-full border border-white/30 bg-white/10 text-white backdrop-blur transition hover:border-white/60 hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 sm:right-6 sm:top-6"
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.2}>
          <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
        </svg>
      </button>

      <div className="intro-content relative mx-auto max-w-4xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-brand-100">
          ♻️ कबाड़ीवाला
        </span>

        <h2
          id="intro-banner-title"
          className="mt-7 text-balance font-extrabold leading-[1.42] tracking-tight text-white text-[clamp(1.75rem,5.6vw,4rem)]"
        >
          आपका ध्यान किधर है,
          <br />
          <span className="text-brand-300">VIKASH कबाड़ीवाला</span> इधर है
        </h2>

        <p className="mx-auto mt-6 max-w-md text-sm leading-relaxed text-brand-200 sm:text-base">
          घर का कबाड़ बेचिए, सही दाम पाइए — सीधे आपके Wallet में।
        </p>

        <p className="mt-10 text-xs text-brand-300">बंद करने के लिए ऊपर दिए ✕ बटन को दबाएँ</p>
      </div>
    </div>
  );
}
