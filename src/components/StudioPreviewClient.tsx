"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Box, Layers, Move3d, RotateCw, Upload } from "lucide-react";
import { CAMERA_PRESETS, type CameraPresetId } from "@/lib/hayabusa-camera";
import type { Hayabusa3DStageHandle, ModelStats, Stage3DStatus } from "./Hayabusa3DStage";
import { RevcoLogo } from "./RevcoLogo";

const Hayabusa3DStage = dynamic(
  () => import("./Hayabusa3DStage").then((mod) => mod.Hayabusa3DStage),
  { ssr: false }
);

const PRESET_ORDER: CameraPresetId[] = [
  "front",
  "front34",
  "side",
  "rear34",
  "rear",
  "closeup",
];

export function StudioPreviewClient() {
  const stageRef = useRef<Hayabusa3DStageHandle | null>(null);
  const [modelUrl, setModelUrl] = useState<string>(
    process.env.NEXT_PUBLIC_HAYABUSA_MODEL_URL || "/models/hayabusa.glb"
  );
  const [fileName, setFileName] = useState<string>("public/models/hayabusa.glb");
  const [status, setStatus] = useState<Stage3DStatus>("loading");
  const [loadPct, setLoadPct] = useState<number>(0);
  const [stats, setStats] = useState<ModelStats | null>(null);
  const [activePreset, setActivePreset] = useState<CameraPresetId>("front34");
  const [autoRotate, setAutoRotate] = useState(false);
  const [rightFraming, setRightFraming] = useState(true);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  const handleStatusChange = useCallback(
    (
      nextStatus: Stage3DStatus,
      meta?: { progress?: number; stats?: ModelStats }
    ) => {
      setStatus(nextStatus);
      if (typeof meta?.progress === "number") setLoadPct(meta.progress);
      if (meta?.stats) setStats(meta.stats);
    },
    []
  );

  const handleFileLoad = (file: File | null) => {
    if (!file) return;
    if (!/\.(glb|gltf)$/i.test(file.name)) return;
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    setFileName(file.name);
    setStats(null);
    setStatus("loading");
    setModelUrl(url);
  };

  const handlePreset = (preset: CameraPresetId) => {
    setActivePreset(preset);
    stageRef.current?.animateToPreset(preset);
  };

  const handleToggleAutoRotate = () => {
    const next = !autoRotate;
    setAutoRotate(next);
    stageRef.current?.setAutoRotate(next);
  };

  return (
    <div className="revco-studio-backdrop relative min-h-[calc(100vh-5rem)] text-white">
      {/* Full-Viewport 3D Studio Canvas */}
      <div className="relative h-[82vh] min-h-[620px] w-full overflow-hidden border-b border-[#A5A5A5]/25">
        <Hayabusa3DStage
          ref={stageRef}
          modelUrl={modelUrl}
          rightOffsetFraming={rightFraming}
          initialInteractive
          initialPreset="front34"
          onStatusChange={handleStatusChange}
          className="h-full w-full cursor-grab active:cursor-grabbing"
        />

        {/* Optional Left Typography Preview Overlay */}
        {rightFraming && status === "ready" && (
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 hidden w-[42%] flex-col justify-center bg-gradient-to-r from-[#18181A] via-[#1E1E21]/75 to-transparent px-12 lg:flex">
            <RevcoLogo variant="light" className="h-9 w-auto" />
            <h1 className="mt-6 font-display text-4xl font-semibold tracking-tight text-white">
              THE ART OF PERFORMANCE.
            </h1>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#D2D2D5]">
              Drag anywhere on the right to orbit 360°, scroll to zoom, or select a studio camera
              preset below.
            </p>
          </div>
        )}

        {/* Loading Overlay */}
        {status === "loading" && (
          <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#18181A]/80 backdrop-blur-sm">
            <div className="h-[2px] w-48 overflow-hidden bg-[#A5A5A5]/25">
              <div
                className="h-full bg-[#D7192D] transition-all duration-300"
                style={{ width: `${Math.max(12, loadPct)}%` }}
              />
            </div>
            <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.26em] text-[#A5A5A5]">
              Loading 3D Asset {loadPct > 0 ? `${loadPct}%` : "..."}
            </p>
          </div>
        )}

        {/* Error / Unsupported Overlay */}
        {(status === "error" || status === "unsupported") && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#18181A]/85 p-6 backdrop-blur-sm">
            <div className="w-full max-w-xl border border-[#D7192D] bg-[#242424] p-8">
              <div className="flex items-center gap-3">
                <Box className="h-5 w-5 text-[#D7192D]" />
                <span className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#D7192D]">
                  {status === "unsupported" ? "WebGL Unavailable" : "3D Model Load Error"}
                </span>
              </div>
              <p className="mt-3 text-sm text-[#D2D2D5]">
                Unable to load <code className="text-white">{fileName}</code>. You can drop another
                GLB/GLTF file below to inspect.
              </p>
              <label className="mt-6 inline-flex cursor-pointer items-center gap-2 bg-white px-5 py-3 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#0A0A0A] hover:bg-[#D7192D] hover:text-white">
                <Upload className="h-4 w-4" />
                <span>Browse .GLB File</span>
                <input
                  type="file"
                  accept=".glb,.gltf"
                  onChange={(e) => handleFileLoad(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        )}

        {/* Bottom Studio Control Bar */}
        {status === "ready" && (
          <div className="absolute inset-x-0 bottom-6 z-20 mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-6 lg:px-12">
            <div className="flex flex-wrap items-center border border-[#A5A5A5]/30 bg-[#1B1B1E]/90 backdrop-blur-md">
              {PRESET_ORDER.map((presetId) => (
                <button
                  key={presetId}
                  type="button"
                  onClick={() => handlePreset(presetId)}
                  className={`px-3.5 py-2.5 font-mono text-[10px] uppercase tracking-[0.2em] transition-colors cursor-pointer ${
                    activePreset === presetId
                      ? "bg-[#D7192D] text-white"
                      : "text-[#A5A5A5] hover:text-white"
                  }`}
                >
                  {CAMERA_PRESETS[presetId].label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleToggleAutoRotate}
                className={`inline-flex items-center gap-2 border px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.2em] cursor-pointer ${
                  autoRotate
                    ? "border-[#D7192D] bg-[#D7192D] text-white"
                    : "border-[#A5A5A5]/35 bg-[#1B1B1E]/90 text-white hover:border-white"
                }`}
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span>360° Turntable</span>
              </button>

              <button
                type="button"
                onClick={() => setRightFraming((p) => !p)}
                className="inline-flex items-center gap-2 border border-[#A5A5A5]/35 bg-[#1B1B1E]/90 px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.2em] text-white hover:border-white cursor-pointer"
              >
                <Layers className="h-3.5 w-3.5 text-[#D7192D]" />
                <span>{rightFraming ? "Center View" : "Right-Side Framing"}</span>
              </button>

              <label className="inline-flex cursor-pointer items-center gap-2 bg-white px-4 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#0A0A0A] hover:bg-[#D7192D] hover:text-white">
                <Upload className="h-3.5 w-3.5" />
                <span>Load GLB</span>
                <input
                  type="file"
                  accept=".glb,.gltf"
                  onChange={(e) => handleFileLoad(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Telemetry & Optimization Reference Bar */}
      <div className="mx-auto max-w-[1440px] px-6 py-10 lg:px-12">
        <div className="grid gap-6 border border-[#A5A5A5]/25 bg-[#242424] p-6 sm:grid-cols-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#A5A5A5]">
              Active Asset
            </p>
            <p className="mt-1.5 font-mono text-xs text-white">{fileName}</p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#A5A5A5]">
              Geometry Telemetry
            </p>
            <p className="mt-1.5 font-mono text-xs text-white">
              {stats
                ? `${stats.meshCount} Meshes · ${stats.triangleCount.toLocaleString()} Triangles`
                : "Awaiting public/models/hayabusa.glb"}
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#A5A5A5]">
              Decoders &amp; Pipeline
            </p>
            <p className="mt-1.5 inline-flex items-center gap-2 font-mono text-xs text-white">
              <Move3d className="h-3.5 w-3.5 text-[#D7192D]" />
              <span>Draco (Self-Hosted) · Meshopt · Metallic PBR Studio</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
