"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AlertTriangle, ArrowRight } from "lucide-react";
import type { Hayabusa3DStageHandle, Stage3DStatus } from "./Hayabusa3DStage";
import { RevcoLogo } from "./RevcoLogo";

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
 * 6-scene storytelling choreography synchronized with the persistent
 * right-side Three.js camera orbiting the Suzuki Hayabusa GSX1300R.
 */
export const HAYABUSA_SCENES: HayabusaScene[] = [
  {
    id: "scene-silhouette",
    headlineLines: ["THE ART OF", "PERFORMANCE."],
    body: "Curated, professionally inspected superbikes backed by absolute transparency and confidence.",
    isHero: true,
  },
  {
    id: "scene-front",
    headlineLines: ["ENGINEERED TO", "COMMAND ATTENTION."],
    body: "Every curve represents precision, purpose and performance.",
  },
  {
    id: "scene-side",
    headlineLines: ["POWER MEETS", "PRECISION."],
    body: "A perfect balance of engineering and design.",
  },
  {
    id: "scene-details",
    headlineLines: ["BUILT BEYOND", "EXPECTATIONS."],
    body: "Engine architecture, sculpted exhaust, forged wheels, and radial braking precision viewed up close.",
  },
  {
    id: "scene-rear",
    headlineLines: ["EVERY ANGLE.", "EVERY DETAIL.", "EVERY EXPERIENCE."],
    body: "Sculpted rear bodywork, commanding tyre stance, and signature exhaust geometry.",
  },
  {
    id: "scene-finale",
    headlineLines: ["EXCEPTIONAL MACHINES.", "EXTRAORDINARY JOURNEYS.", "REVCO."],
    isFinale: true,
  },
];

const HAYABUSA_MODEL_URL =
  process.env.NEXT_PUBLIC_HAYABUSA_MODEL_URL || "/models/hayabusa.glb";

export function HayabusaScrollExperience() {
  const router = useRouter();
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const stage3DRef = useRef<Hayabusa3DStageHandle | null>(null);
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
            opacity: idx === 0 ? 1 : 0,
            y: idx === 0 ? 0 : 28,
            force3D: true,
            pointerEvents: idx === 0 ? "auto" : "none",
            visibility: idx === 0 ? "visible" : "hidden",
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
          end: `+=${(totalScenes - 1) * 72}%`,
          pin: stage,
          scrub: 0.7,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            // Synchronize persistent Three.js orbital camera with scroll progress (0 React re-renders)
            stage3DRef.current?.setScrollProgress(self.progress);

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
              txtEl.style.pointerEvents = isAct ? "auto" : "none";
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
              opacity: 0,
              y: -22,
              pointerEvents: "none",
              visibility: "hidden",
              zIndex: 0,
              duration: 0.42,
              ease: "sine.in",
              force3D: true,
            },
            pos + 0.14
          );
        }

        if (nextTxt) {
          tl.fromTo(
            nextTxt,
            { opacity: 0, y: 26, pointerEvents: "none", visibility: "hidden", zIndex: 0, force3D: true },
            {
              opacity: 1,
              y: 0,
              pointerEvents: "auto",
              visibility: "visible",
              zIndex: 10,
              duration: 0.56,
              ease: "sine.out",
              force3D: true,
            },
            pos + 0.5
          );
        }
      }

      tl.to({}, { duration: 0.35 });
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
              "radial-gradient(ellipse 56% 58% at 70% 50%, rgba(165,165,165,0.22) 0%, rgba(36,36,36,0.08) 54%, rgba(10,10,10,0) 80%)",
          }}
        />

        {/* ONE PERSISTENT THREE.JS WEBGL CANVAS (Always 360° interactive by default) */}
        <div className="pointer-events-auto absolute inset-0 z-10 cursor-grab active:cursor-grabbing">
          <Hayabusa3DStage
            ref={stage3DRef}
            modelUrl={HAYABUSA_MODEL_URL}
            rightOffsetFraming
            initialInteractive
            enableZoom={false}
            initialPreset="front34"
            onStatusChange={handle3DStatus}
            className="h-full w-full"
          />
        </div>

        {/* Left Graphite Atmospheric Vignette keeping editorial typography crisp */}
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-[44%] bg-gradient-to-r from-[#18181A]/95 via-[#1E1E21]/72 to-transparent" />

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

        {/* LEFT EDITORIAL STORYTELLING COLUMN (~42% width) */}
        <div className="pointer-events-none relative z-20 mx-auto flex h-full max-w-[1440px] items-center px-12">
          <div className="relative h-[500px] w-full max-w-[510px]">
            {HAYABUSA_SCENES.map((scene, idx) => (
              <div
                key={scene.id}
                ref={(el) => {
                  textRefs.current[idx] = el;
                }}
                style={
                  idx === 0
                    ? { opacity: 1, pointerEvents: "auto", visibility: "visible", zIndex: 10 }
                    : {
                        opacity: 0,
                        pointerEvents: "none",
                        visibility: "hidden",
                        zIndex: 0,
                        transform: "translate3d(0, 28px, 0)",
                      }
                }
                className="absolute inset-0 flex flex-col justify-center will-change-transform"
              >
                {scene.isHero ? (
                  <>
                    <div data-hero-stagger className="mb-7 flex items-center gap-3">
                      <span className="inline-block h-2 w-2 bg-[#D7192D]" />
                      <span className="font-mono text-[11px] uppercase tracking-[0.3em] text-[#A5A5A5]">
                        PRIVATE SUPERBIKE CONCIERGE
                      </span>
                    </div>

                    <div data-hero-stagger className="mb-7">
                      <RevcoLogo variant="light" className="h-12 w-auto xl:h-14" />
                    </div>

                    <h1
                      data-hero-stagger
                      className="font-display text-5xl font-semibold leading-[1.03] tracking-tight text-white xl:text-[58px]"
                    >
                      {scene.headlineLines.map((line) => (
                        <span key={line} className="block">
                          {line}
                        </span>
                      ))}
                    </h1>

                    <p
                      data-hero-stagger
                      className="mt-5 max-w-md text-[15px] leading-relaxed text-[#D2D2D5]"
                    >
                      {scene.body}
                    </p>

                    <div data-hero-stagger className="mt-9 flex items-center gap-4">
                      <button
                        type="button"
                        suppressHydrationWarning
                        onClick={handleExploreRevco}
                        disabled={exploreLoading}
                        className="group inline-flex items-center gap-3 bg-white px-7 py-4 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#0A0A0A] transition-colors duration-300 hover:bg-[#D7192D] hover:text-white disabled:opacity-70 cursor-pointer"
                      >
                        <span>{exploreLoading ? "Checking Inventory..." : "Explore REVCO"}</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                      </button>

                      <Link
                        href="/sell"
                        className="inline-flex items-center gap-2.5 border border-[#A5A5A5]/55 bg-[#242424]/75 px-7 py-4 font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-white backdrop-blur-sm transition-colors duration-300 hover:border-white hover:bg-[#0A0A0A]"
                      >
                        <span>Sell Your Bike</span>
                      </Link>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="mb-6 h-[2px] w-10 bg-[#D7192D]" />

                    <h2 className="font-display text-4xl font-semibold leading-[1.06] tracking-tight text-white xl:text-5xl">
                      {scene.headlineLines.map((line, lIdx) => (
                        <span
                          key={line}
                          className={`block ${
                            scene.isFinale && lIdx === scene.headlineLines.length - 1
                              ? "mt-3 text-[#A5A5A5]"
                              : ""
                          }`}
                        >
                          {line}
                        </span>
                      ))}
                    </h2>

                    {scene.body && (
                      <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[#D2D2D5]">
                        {scene.body}
                      </p>
                    )}

                    {scene.isFinale && (
                      <div className="mt-9 flex items-center gap-4">
                        <Link
                          href="/contact"
                          className="group inline-flex items-center gap-3 bg-white px-7 py-3.5 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#0A0A0A] transition-colors hover:bg-[#D7192D] hover:text-white"
                        >
                          <span>Contact REVCO</span>
                          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                        </Link>
                        <Link
                          href="/inventory"
                          className="inline-flex items-center gap-2 border border-[#A5A5A5]/45 px-6 py-3.5 font-mono text-[11px] uppercase tracking-[0.22em] text-white transition-colors hover:border-white"
                        >
                          <span>Explore Inventory</span>
                        </Link>
                      </div>
                    )}
                  </>
                )}
              </div>
            ))}

            {/* Minimal Horizontal Active Section Indicator */}
            <div className="absolute -bottom-8 left-0 flex items-center gap-2.5" aria-hidden="true">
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
      </div>

      {/* ================================================================= */}
      {/* MOBILE & TABLET ADAPTIVE 3D EXPERIENCE (< 1024px)                 */}
      {/* ================================================================= */}
      <div className="revco-graphite-surface lg:hidden">
        <div className="relative flex min-h-[100svh] flex-col justify-between pt-20">
          {/* Interactive Mobile 3D Hayabusa Stage */}
          <div className="relative h-[46svh] min-h-[320px] w-full overflow-hidden border-b border-[#A5A5A5]/20 bg-[#242424]">
            <Hayabusa3DStage
              modelUrl={HAYABUSA_MODEL_URL}
              rightOffsetFraming={false}
              initialInteractive
              enableZoom={false}
              initialPreset="front34"
              onStatusChange={handle3DStatus}
              className="h-full w-full"
            />
            {(stageStatus === "error" || stageStatus === "unsupported") && (
              <div className="absolute inset-x-4 bottom-4 border border-[#D7192D] bg-[#18181A]/95 p-4 text-xs text-[#D2D2D5]">
                {loadError || "Unable to load 3D model."}
              </div>
            )}
          </div>

          <div className="px-6 py-10">
            <div className="flex items-center gap-2.5">
              <span className="inline-block h-2 w-2 bg-[#D7192D]" />
              <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#A5A5A5]">
                PRIVATE SUPERBIKE CONCIERGE
              </span>
            </div>

            <div className="mt-5">
              <RevcoLogo variant="light" className="h-9 w-auto" />
            </div>

            <h1 className="mt-5 font-display text-4xl font-semibold leading-[1.05] tracking-tight text-white">
              THE ART OF PERFORMANCE.
            </h1>

            <p className="mt-4 text-sm leading-relaxed text-[#D2D2D5]">
              Curated, professionally inspected superbikes backed by absolute transparency and
              confidence.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                suppressHydrationWarning
                onClick={handleExploreRevco}
                disabled={exploreLoading}
                className="inline-flex items-center justify-center gap-2.5 bg-white px-6 py-4 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#0A0A0A] disabled:opacity-70 cursor-pointer"
              >
                <span>{exploreLoading ? "Checking Inventory..." : "Explore REVCO"}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <Link
                href="/sell"
                className="inline-flex items-center justify-center border border-[#A5A5A5]/50 px-6 py-4 font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-white"
              >
                Sell Your Bike
              </Link>
            </div>
          </div>
        </div>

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
