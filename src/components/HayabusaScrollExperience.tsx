"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AlertTriangle, ArrowRight } from "lucide-react";
import type { Hayabusa3DStageHandle, Stage3DStatus } from "./Hayabusa3DStage";

gsap.registerPlugin(ScrollTrigger);

// Lazy-load persistent Three.js WebGL stage strictly client-side
const Hayabusa3DStage = dynamic(
  () => import("./Hayabusa3DStage").then((mod) => mod.Hayabusa3DStage),
  { ssr: false }
);

export interface HayabusaScene {
  id: string;
  headlineLines: string[];
  body?: string;
  isHero?: boolean;
  isFinale?: boolean;
}

/**
 * 4-scene storytelling choreography synchronized with the persistent revolving
 * 3D Suzuki Hayabusa GSX1300R (centrally framed behind the hero headline, then
 * smoothly gliding right for Scenes 02–04), flowing directly into The REVCO Philosophy.
 */
export const HAYABUSA_SCENES: HayabusaScene[] = [
  {
    id: "scene-hero",
    headlineLines: ["SUPERBIKES, READY", "FOR A SECOND STORY."],
    body: "Pre-owned superbikes, handpicked for condition and character",
    isHero: true,
  },
  {
    id: "scene-precision",
    headlineLines: ["POWER MEETS", "PRECISION."],
    body: "A perfect balance of engineering, provenance, and performance.",
  },
  {
    id: "scene-honest-deals",
    headlineLines: ["SERIOUS MACHINES.", "HONEST DEALS."],
    body: "Pre-owned superbikes for riders who care about what they're buying.",
  },
  {
    id: "scene-rider-to-next",
    headlineLines: ["FROM ONE RIDER", "TO THE NEXT."],
    body: "We bring buyers and sellers together, with trust built into every sale.",
  },
];

const HAYABUSA_MODEL_URL =
  process.env.NEXT_PUBLIC_HAYABUSA_MODEL_URL || "/models/hayabusa.glb";

export function HayabusaScrollExperience() {
  const router = useRouter();
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const stage3DRef = useRef<Hayabusa3DStageHandle | null>(null);
  const heroScrimRef = useRef<HTMLDivElement | null>(null);
  const sideScrimRef = useRef<HTMLDivElement | null>(null);
  const textRefs = useRef<Array<HTMLDivElement | null>>([]);
  const indicatorRefs = useRef<Array<HTMLSpanElement | null>>([]);

  const [stageStatus, setStageStatus] = useState<Stage3DStatus>("loading");
  const [loadProgress, setLoadProgress] = useState<number>(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [exploreLoading, setExploreLoading] = useState(false);

  const handle3DStatus = useCallback(
    (status: Stage3DStatus, meta?: { progress?: number; error?: string }) => {
      setStageStatus(status);
      if (typeof meta?.progress === "number") setLoadProgress(meta.progress);
      if (meta?.error) setLoadError(meta.error);
      if (status === "ready") setLoadError(null);
    },
    []
  );

  useEffect(() => {
    const mm = gsap.matchMedia();

    mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
      const container = sectionRef.current;
      const stage = stageRef.current;
      if (!container || !stage) return;

      const totalScenes = HAYABUSA_SCENES.length;

      HAYABUSA_SCENES.forEach((_, idx) => {
        const txtEl = textRefs.current[idx];
        const dotEl = indicatorRefs.current[idx];
        if (txtEl) {
          gsap.set(txtEl, {
            autoAlpha: idx === 0 ? 1 : 0,
            y: idx === 0 ? 0 : 22,
            force3D: true,
            pointerEvents: "none",
            zIndex: idx === 0 ? 10 : 0,
          });
        }
        if (dotEl) {
          gsap.set(dotEl, {
            backgroundColor: idx === 0 ? "#D7192D" : "rgba(165,165,165,0.35)",
            scaleX: idx === 0 ? 1 : 0.45,
          });
        }
      });

      const firstText = textRefs.current[0];
      if (firstText) {
        gsap.fromTo(
          firstText.querySelectorAll("[data-hero-stagger]"),
          { opacity: 0, y: 16 },
          {
            opacity: 1,
            y: 0,
            duration: 0.9,
            stagger: 0.08,
            ease: "power3.out",
            clearProps: "transform",
          }
        );
      }

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: container,
          start: "top top",
          end: `+=${(totalScenes - 1) * 85}%`,
          pin: stage,
          scrub: 1.05,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            // Synchronize persistent Three.js orbital camera with scroll progress (0 React re-renders)
            stage3DRef.current?.setScrollProgress(self.progress);

            // Smoothly cross-fade hero depth scrim -> left editorial vignette as user leaves Hero
            const heroBlend = Math.max(0, Math.min(1, self.progress / 0.18));
            if (heroScrimRef.current) {
              heroScrimRef.current.style.opacity = String(1 - heroBlend);
            }
            if (sideScrimRef.current) {
              sideScrimRef.current.style.opacity = String(0.35 + 0.65 * heroBlend);
            }

            const activeIdx = Math.min(
              totalScenes - 1,
              Math.max(0, Math.round(self.progress * (totalScenes - 1)))
            );
            indicatorRefs.current.forEach((dot, idx) => {
              if (!dot) return;
              const isAct = idx === activeIdx;
              dot.style.backgroundColor = isAct ? "#D7192D" : "rgba(165,165,165,0.35)";
              dot.style.transform = `scaleX(${isAct ? 1 : 0.45})`;
            });
            textRefs.current.forEach((txtEl, idx) => {
              if (!txtEl) return;
              const isAct = idx === activeIdx;
              txtEl.style.pointerEvents = "none";
              txtEl.style.zIndex = isAct ? "10" : "0";
            });
          },
        },
      });

      for (let i = 0; i < totalScenes - 1; i++) {
        const currentTxt = textRefs.current[i];
        const nextTxt = textRefs.current[i + 1];
        const pos = i * 1.15;

        if (currentTxt) {
          tl.to(
            currentTxt,
            {
              autoAlpha: 0,
              y: -18,
              pointerEvents: "none",
              zIndex: 0,
              duration: 0.48,
              ease: "power2.inOut",
              force3D: true,
            },
            pos + 0.16
          );
        }

        if (nextTxt) {
          tl.fromTo(
            nextTxt,
            { autoAlpha: 0, y: 22, pointerEvents: "none", zIndex: 0, force3D: true },
            {
              autoAlpha: 1,
              y: 0,
              pointerEvents: "none",
              zIndex: 10,
              duration: 0.58,
              ease: "power2.out",
              force3D: true,
            },
            pos + 0.44
          );
        }
      }

      // Brief settle on Slide 5 before smoothly unpinning into The REVCO Philosophy
      tl.to({}, { duration: 0.25 });
    });

    return () => {
      mm.revert();
    };
  }, []);

  const handleExploreRevco = async () => {
    setExploreLoading(true);
    try {
      await fetch("/api/inventory/status", { cache: "no-store" });
    } catch {
      // /inventory dynamically evaluates published bikes on the server
    } finally {
      setExploreLoading(false);
      router.push("/inventory");
    }
  };

  return (
    <section
      ref={sectionRef}
      aria-label="REVCO Interactive 3D Suzuki Hayabusa Experience"
      className="revco-studio-backdrop relative text-white"
    >
      {/* ================================================================= */}
      {/* DESKTOP PERSISTENT RIGHT-SIDE 3D + SCROLL STORYTELLING (>=1024px) */}
      {/* ================================================================= */}
      <div
        ref={stageRef}
        className="revco-studio-backdrop relative hidden h-screen w-full overflow-hidden lg:block"
      >
        {/* Subtle Metallic Grey Architectural Mist behind right 3D stage */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 56% 58% at 74% 52%, rgba(165,165,165,0.2) 0%, rgba(36,36,36,0.08) 54%, rgba(10,10,10,0) 80%)",
          }}
        />

        {/* ONE PERSISTENT THREE.JS WEBGL CANVAS (Continuously revolving 3D Hayabusa on right) */}
        <div className="pointer-events-auto absolute inset-0 z-10 cursor-grab active:cursor-grabbing">
          <Hayabusa3DStage
            ref={stage3DRef}
            modelUrl={HAYABUSA_MODEL_URL}
            rightOffsetFraming
            continuousRevolve
            initialInteractive
            enableZoom={false}
            initialPreset="front34"
            onStatusChange={handle3DStatus}
            className="h-full w-full"
          />
        </div>

        {/* Hero Depth-of-Field Atmospheric Scrim: keeps centered headline dominant & crisp while bike revolves behind on right */}
        <div
          ref={heroScrimRef}
          className="pointer-events-none absolute inset-0 z-[15] transition-opacity duration-300"
          style={{
            background:
              "radial-gradient(ellipse 56% 56% at 50% 50%, rgba(16,16,19,0.78) 0%, rgba(18,18,21,0.5) 50%, rgba(18,18,21,0.12) 85%, rgba(18,18,21,0) 100%)",
          }}
        />

        {/* Left Graphite Atmospheric Vignette keeping Scenes 02–05 editorial typography crisp */}
        <div
          ref={sideScrimRef}
          style={{ opacity: 0.35 }}
          className="pointer-events-none absolute inset-y-0 left-0 z-[15] w-[46%] bg-gradient-to-r from-[#141417]/95 via-[#1B1B1E]/72 to-transparent"
        />

        {/* Subtle Top-Right Racing Red Micro-Accent */}
        <div className="pointer-events-none absolute right-12 top-24 z-20 h-[2px] w-20 bg-[#D7192D]" />

        {/* Minimal Sleek Loading Indicator while GLB streams */}
        {stageStatus === "loading" && (
          <div className="pointer-events-none absolute bottom-10 right-12 z-30 flex items-center gap-4">
            <div className="h-[2px] w-32 overflow-hidden bg-[#A5A5A5]/25">
              <div
                className="h-full bg-[#D7192D] transition-all duration-200"
                style={{ width: `${Math.max(12, loadProgress)}%` }}
              />
            </div>
            <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#A5A5A5]">
              Loading 3D Model {loadProgress > 0 ? `${loadProgress}%` : ""}
            </span>
          </div>
        )}

        {/* Clear Error Banner ONLY if GLB loading actually fails or WebGL is unsupported */}
        {(stageStatus === "error" || stageStatus === "unsupported") && (
          <div className="pointer-events-auto absolute bottom-10 right-12 z-30 max-w-md border border-[#D7192D] bg-[#18181A]/95 p-5 shadow-2xl">
            <div className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.22em] text-[#D7192D]">
              <AlertTriangle className="h-4 w-4" />
              <span>
                {stageStatus === "unsupported" ? "WebGL Unsupported" : "3D Model Load Error"}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#D2D2D5]">
              {loadError || `Unable to load ${HAYABUSA_MODEL_URL}.`}
            </p>
          </div>
        )}

        {/* FOREGROUND EDITORIAL LAYER: Centered Hero (Scene 01) + Left-Aligned Storytelling (Scenes 02–05) */}
        <div className="pointer-events-none relative z-20 mx-auto h-full max-w-[1440px] px-12">
          {HAYABUSA_SCENES.map((scene, idx) => (
            <div
              key={scene.id}
              ref={(el) => {
                textRefs.current[idx] = el;
              }}
              style={
                idx === 0
                  ? { opacity: 1, pointerEvents: "none", visibility: "visible", zIndex: 10 }
                  : {
                    opacity: 0,
                    pointerEvents: "none",
                    visibility: "hidden",
                    zIndex: 0,
                    transform: "translate3d(0, 28px, 0)",
                  }
              }
              className={
                scene.isHero
                  ? "pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-8 pt-10 text-center will-change-transform"
                  : "pointer-events-none absolute inset-y-0 left-12 flex w-full max-w-[500px] flex-col justify-center will-change-transform"
              }
            >
              {scene.isHero ? (
                <div className="mx-auto flex max-w-[980px] flex-col items-center">
                  <div data-hero-stagger className="mb-6 flex items-center gap-3">
                    <span className="inline-block h-1.5 w-1.5 bg-[#D7192D]" />
                    <span className="font-mono text-[11px] uppercase tracking-[0.34em] text-[#C8C8CE]">
                      PRIVATE SUPERBIKE CONCIERGE
                    </span>
                    <span className="inline-block h-1.5 w-1.5 bg-[#D7192D]" />
                  </div>

                  <h1
                    data-hero-stagger
                    className="font-display text-6xl font-semibold leading-[0.98] tracking-[-0.025em] text-white drop-shadow-[0_12px_40px_rgba(0,0,0,0.72)] xl:text-[78px] 2xl:text-[88px]"
                  >
                    {scene.headlineLines.map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                  </h1>

                  <p
                    data-hero-stagger
                    className="mt-6 max-w-xl text-base leading-relaxed text-[#DCDCE0] drop-shadow-[0_4px_18px_rgba(0,0,0,0.7)] xl:text-[18px]"
                  >
                    {scene.body}
                  </p>

                  <div
                    data-hero-stagger
                    className="pointer-events-auto mt-10 flex items-center justify-center gap-4"
                  >
                    <button
                      type="button"
                      suppressHydrationWarning
                      onClick={handleExploreRevco}
                      disabled={exploreLoading}
                      className="group inline-flex items-center gap-3 bg-white px-8 py-4 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#0A0A0A] shadow-[0_12px_32px_rgba(0,0,0,0.45)] transition-colors duration-300 hover:bg-[#D7192D] hover:text-white disabled:opacity-70 cursor-pointer"
                    >
                      <span>
                        {exploreLoading ? "Checking Inventory..." : "Buy Your Next Bike"}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                    </button>

                    <Link
                      href="/sell"
                      className="inline-flex items-center gap-2.5 border border-[#A5A5A5]/60 bg-[#18181B]/80 px-8 py-4 font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-white backdrop-blur-md transition-colors duration-300 hover:border-white hover:bg-[#0A0A0A]"
                    >
                      <span>Sell Your Bike</span>
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  <div className="mb-6 h-[2px] w-10 bg-[#D7192D]" />

                  <h2 className="font-display text-4xl font-semibold leading-[1.06] tracking-tight text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.55)] xl:text-5xl">
                    {scene.headlineLines.map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                  </h2>

                  {scene.body && (
                    <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[#D8D8DC]">
                      {scene.body}
                    </p>
                  )}
                </>
              )}
            </div>
          ))}

          {/* Minimal Horizontal Active Section Indicator */}
          <div
            className="pointer-events-none absolute bottom-10 left-12 z-20 flex items-center gap-2.5"
            aria-hidden="true"
          >
            {HAYABUSA_SCENES.map((s, idx) => (
              <span
                key={s.id}
                ref={(el) => {
                  indicatorRefs.current[idx] = el;
                }}
                className="block h-[2px] w-7 origin-left transition-all duration-300"
                style={{
                  backgroundColor: idx === 0 ? "#D7192D" : "rgba(165,165,165,0.35)",
                  transform: idx === 0 ? "scaleX(1)" : "scaleX(0.45)",
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* MOBILE & TABLET ADAPTIVE 3D EXPERIENCE (< 1024px)                 */}
      {/* ================================================================= */}
      <div className="revco-studio-backdrop lg:hidden">
        {/* Full-screen immersive 3D hero with headline & CTA buttons floating directly over the revolving 3D Hayabusa */}
        <div className="relative flex min-h-[100svh] w-full flex-col justify-center overflow-hidden">
          {/* Subtle Metallic Grey Architectural Mist behind mobile 3D stage */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 85% 58% at 50% 48%, rgba(165,165,165,0.2) 0%, rgba(36,36,36,0.08) 54%, rgba(10,10,10,0) 82%)",
            }}
          />

          {/* Full-Bleed Continuously Revolving 3D Hayabusa Canvas (non-blocking so touch scrolling stays silky smooth) */}
          <div className="pointer-events-none absolute inset-0 z-10">
            <Hayabusa3DStage
              modelUrl={HAYABUSA_MODEL_URL}
              rightOffsetFraming={false}
              continuousRevolve
              initialInteractive={false}
              enableZoom={false}
              initialPreset="front34"
              onStatusChange={handle3DStatus}
              className="h-full w-full"
            />
          </div>

          {/* Subtle Atmospheric Depth Scrim: keeps floating white typography crisp while keeping the 3D bike & red LED rings visible */}
          <div
            className="pointer-events-none absolute inset-0 z-[15]"
            style={{
              background:
                "radial-gradient(ellipse 78% 54% at 50% 52%, rgba(16,16,19,0.72) 0%, rgba(18,18,21,0.42) 55%, rgba(18,18,21,0.16) 85%, rgba(18,18,21,0.48) 100%)",
            }}
          />

          {/* Subtle Top-Right Racing Red Micro-Accent */}
          <div className="pointer-events-none absolute right-6 top-24 z-20 h-[2px] w-14 bg-[#D7192D]" />

          {/* Minimal Loading Indicator while GLB streams */}
          {stageStatus === "loading" && (
            <div className="pointer-events-none absolute bottom-6 inset-x-6 z-30 flex items-center justify-center gap-3">
              <div className="h-[2px] w-24 overflow-hidden bg-[#A5A5A5]/25">
                <div
                  className="h-full bg-[#D7192D] transition-all duration-200"
                  style={{ width: `${Math.max(12, loadProgress)}%` }}
                />
              </div>
              <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#A5A5A5]">
                Loading 3D Model {loadProgress > 0 ? `${loadProgress}%` : ""}
              </span>
            </div>
          )}

          {(stageStatus === "error" || stageStatus === "unsupported") && (
            <div className="absolute inset-x-4 bottom-6 z-30 border border-[#D7192D] bg-[#18181A]/95 p-4 text-xs text-[#D2D2D5]">
              {loadError || "Unable to load 3D model."}
            </div>
          )}

          {/* Floating Hero Typography & CTA Buttons directly over the full-screen 3D Hayabusa */}
          <div className="relative z-20 mx-auto flex w-full max-w-xl flex-col items-center px-6 pt-28 pb-16 text-center">
            <div className="flex items-center gap-2.5">
              <span className="inline-block h-1.5 w-1.5 bg-[#D7192D]" />
              <span className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#D0D0D6]">
                PRIVATE SUPERBIKE CONCIERGE
              </span>
              <span className="inline-block h-1.5 w-1.5 bg-[#D7192D]" />
            </div>

            <h1 className="mt-5 font-display text-4xl font-semibold leading-[1.02] tracking-tight text-white drop-shadow-[0_10px_32px_rgba(0,0,0,0.78)] sm:text-5xl">
              SUPERBIKES, READY FOR A SECOND STORY.
            </h1>

            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#E2E2E6] drop-shadow-[0_4px_16px_rgba(0,0,0,0.75)] sm:text-base">
              Pre-owned superbikes, handpicked for condition and character
            </p>

            <div className="mt-8 flex w-full max-w-xs flex-col justify-center gap-3 sm:max-w-none sm:w-auto sm:flex-row">
              <button
                type="button"
                suppressHydrationWarning
                onClick={handleExploreRevco}
                disabled={exploreLoading}
                className="inline-flex items-center justify-center gap-2.5 bg-white px-7 py-4 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#0A0A0A] shadow-[0_10px_28px_rgba(0,0,0,0.5)] transition-colors hover:bg-[#D7192D] hover:text-white disabled:opacity-70 cursor-pointer"
              >
                <span>{exploreLoading ? "Checking Inventory..." : "Buy Your Next Bike"}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <Link
                href="/sell"
                className="inline-flex items-center justify-center border border-[#A5A5A5]/65 bg-[#18181B]/75 px-7 py-4 font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-white backdrop-blur-md transition-colors hover:border-white hover:bg-[#0A0A0A]"
              >
                Sell Your Bike
              </Link>
            </div>
          </div>
        </div>

        {/* Subsequent storytelling slides scroll naturally below the full-screen 3D hero */}
        <div className="divide-y divide-[#A5A5A5]/20 border-t border-[#A5A5A5]/20 bg-[#1E1E21]">
          {HAYABUSA_SCENES.slice(1).map((scene) => (
            <article key={scene.id} className="px-6 py-10">
              <div className="mb-4 h-[2px] w-8 bg-[#D7192D]" />
              <h2 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                {scene.headlineLines.join(" ")}
              </h2>
              {scene.body && (
                <p className="mt-3 text-sm leading-relaxed text-[#D2D2D5]">{scene.body}</p>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
