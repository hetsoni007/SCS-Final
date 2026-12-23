"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef } from "react";
import ViewSlot from "@/components/three/ViewSlot";
import { useApp } from "@/components/providers/AppProviders";
import { useProgress } from "@/lib/use-progress";
import { site } from "@/content/site";
export default function Hero({ storeApps }: { storeApps: number }) {
  const track = useRef<HTMLElement>(null), copy = useRef<HTMLDivElement>(null), cap = useRef<HTMLDivElement>(null);
  const state = useRef({ progress: 0 });
  const { expectGl } = useApp();

  // The scroll choreography (copy fades out, caption fades in) is DOM-only, so it works before the canvas mounts.
  const onProgress = useCallback((p: number) => {
    state.current.progress = expectGl ? p : 0;
    if (!expectGl) return;
    if (copy.current) { const k = Math.min(1, p / 0.35); copy.current.style.opacity = String(1 - k); copy.current.style.transform = `translate3d(0,${-k * 60}px,0)`; copy.current.style.pointerEvents = k > 0.6 ? "none" : ""; }
    if (cap.current) { const k = Math.min(1, Math.max(0, (p - 0.78) / 0.15)); cap.current.style.opacity = String(k); cap.current.style.transform = `translate3d(0,${(1 - k) * 24}px,0)`; }
  }, [expectGl]);
  useProgress(track, onProgress);
  useEffect(() => { if (!expectGl && copy.current) { copy.current.style.opacity = ""; copy.current.style.transform = ""; copy.current.style.pointerEvents = ""; } }, [expectGl]);

  return (
    <section ref={track} className="relative" style={{ height: expectGl ? "240svh" : undefined }} data-loc="hero">
      <div className={`${expectGl ? "sticky top-0 min-h-[100svh]" : "relative min-h-[100svh]"} flex overflow-hidden`}>
        <ViewSlot scene="hero" props={{ state }} className="!absolute inset-0" />
        {/* static composition for no-WebGL / reduced motion */}
        {!expectGl && (
          <div aria-hidden className="pointer-events-none absolute inset-y-0 right-[3%] hidden w-[38%] items-center justify-center gap-5 lg:flex">
            <div className="absolute inset-[12%] rounded-full opacity-60 blur-3xl" style={{ background: "radial-gradient(closest-side,rgba(201,162,75,.55),transparent),radial-gradient(closest-side at 70% 60%,rgba(242,218,140,.35),transparent)" }} />
            {[0, 1].map((i) => (
              <div key={i} className="relative aspect-[1.5/3.1] h-[48%] rounded-[28px] border border-line-strong bg-bg-2 p-2" style={{ transform: `perspective(900px) rotateY(${i ? -18 : 18}deg) rotateZ(${i ? -3 : 3}deg)` }}>
                <div className="h-full w-full rounded-[24px]" style={{ background: i ? "linear-gradient(160deg,#151824,#F2DA8C55 60%,#0d0f16)" : "linear-gradient(160deg,#1f190d,#C9A24B66 60%,#0d0f16)" }} />
              </div>
            ))}
          </div>
        )}
        <div ref={copy} className="wrap relative z-10 flex flex-col justify-center pb-16 pt-[calc(var(--nav-h)+48px)] will-change-transform">
          <p className="eyebrow">{site.positioning}</p>
          <h1 className="display mt-5 max-w-[16ch] !text-[clamp(36px,min(5vw,8vh),88px)]">Turn Your Business Idea Into a <span className="grad-text">Working Digital Product.</span></h1>
          <p className="lead mt-7 max-w-[56ch]">
            We build custom websites, mobile applications and AI-powered software for startups and growing businesses. Get a clear scope, transparent pricing and experienced engineers from day one.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <a href="#proposal" className="btn btn-primary btn-lg" data-magnetic="0.25" data-cta>Get My Free Project Estimate</a>
            <Link href="/work/" className="btn btn-glass btn-lg" data-cta>Explore Our Work</Link>
          </div>

          <p className="dim mt-6 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-block h-2 w-2 rounded-full bg-success shadow-[0_0_10px_var(--success)]" aria-hidden />
            <span>GoodFirms 5.0 (1 review) · {storeApps} apps in our store portfolio</span>
          </p>
        </div>
        {expectGl && (
          <div ref={cap} aria-hidden className="pointer-events-none absolute inset-x-0 bottom-[7svh] z-10 text-center opacity-0">
            <p className="mono text-[12px] uppercase tracking-[.3em] text-accent-2">One codebase</p>
            <p className="font-display mt-2 text-[clamp(22px,3vw,40px)] font-semibold tracking-tight">Idea → App Store &amp; Google Play</p>
          </div>
        )}
        {expectGl && <div aria-hidden className="mono absolute bottom-6 left-1/2 z-10 -translate-x-1/2 text-[11px] uppercase tracking-[.3em] text-lo">Scroll</div>}
      </div>
    </section>
  );
}
