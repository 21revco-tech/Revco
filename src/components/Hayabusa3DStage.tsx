"use client";

import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import gsap from "gsap";
import {
  CAMERA_PRESETS,
  type CameraKeyframe,
  type CameraPresetId,
  sampleScrollKeyframe,
  sphericalToCartesian,
} from "@/lib/hayabusa-camera";
import { HayabusaLightingController } from "@/lib/hayabusa-lighting";
import {
  createRevcoStudioEnvironment,
  createStudioFloor,
  normalizeMotorcycleModel,
} from "@/lib/three-studio";

export interface ModelStats {
  meshCount: number;
  triangleCount: number;
}

export type Stage3DStatus = "loading" | "ready" | "error" | "unsupported";

export interface Hayabusa3DStageHandle {
  /** Called directly by GSAP ScrollTrigger onUpdate (zero React re-renders) */
  setScrollProgress: (progress: number) => void;
  /** Smoothly glides camera & spotlight to one of the 6 showroom angle presets */
  animateToPreset: (preset: CameraPresetId) => void;
  /** Toggles free 360-degree interactive OrbitControls vs scroll-driven choreography */
  setInteractiveMode: (interactive: boolean) => void;
  /** Toggles gentle 360-degree turntable auto-rotation */
  setAutoRotate: (enabled: boolean) => void;
}

const PRESET_LIGHTING_PROGRESS: Record<CameraPresetId, number> = {
  front: 1 / 3,
  front34: 0.0,
  side: 2 / 3,
  closeup: 2 / 3,
  rear34: 1.0,
  rear: 1.0,
};

interface Hayabusa3DStageProps {
  /** Path or Object URL to the Suzuki Hayabusa .glb model */
  modelUrl: string;
  /** When true, frames the motorcycle on the RIGHT side on desktop */
  rightOffsetFraming?: boolean;
  /** Keep the 3D motorcycle smoothly revolving on its showroom turntable */
  continuousRevolve?: boolean;
  /** Start directly in free interactive 360-degree inspection mode */
  initialInteractive?: boolean;
  /** Allow mouse-wheel zoom in OrbitControls (disable on scroll-driven hero) */
  enableZoom?: boolean;
  /** Initial camera preset when not driven by scroll */
  initialPreset?: CameraPresetId;
  /** Lifecycle status callback */
  onStatusChange?: (
    status: Stage3DStatus,
    meta?: { progress?: number; stats?: ModelStats; error?: string }
  ) => void;
  className?: string;
}

export const Hayabusa3DStage = forwardRef<Hayabusa3DStageHandle, Hayabusa3DStageProps>(
  function Hayabusa3DStage(
    {
      modelUrl,
      rightOffsetFraming = true,
      continuousRevolve = false,
      initialInteractive = false,
      enableZoom = true,
      initialPreset = "front34",
      onStatusChange,
      className = "h-full w-full",
    },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const statusCallbackRef = useRef(onStatusChange);
    statusCallbackRef.current = onStatusChange;

    const engineRef = useRef<{
      renderer: THREE.WebGLRenderer;
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      controls: OrbitControls;
      lighting: HayabusaLightingController;
      gltfLoader: GLTFLoader;
      loadedModel: THREE.Object3D | null;
      interactive: boolean;
      userOverride: boolean;
      isDragging: boolean;
      scrollProgress: number;
      lastScrollProgress: number;
      distanceScale: number;
      currentOffsetRatio: number;
      targetOffsetRatio: number;
      currentFrame: CameraKeyframe;
      targetFrame: CameraKeyframe;
      activeTween: gsap.core.Tween | null;
      applyViewOffset: () => void;
    } | null>(null);

    const syncFrameFromCamera = (eng: NonNullable<typeof engineRef.current>) => {
      const dx = eng.camera.position.x - eng.controls.target.x;
      const dy = eng.camera.position.y - eng.controls.target.y;
      const dz = eng.camera.position.z - eng.controls.target.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      eng.currentFrame = {
        ...eng.currentFrame,
        azimuthDeg: (Math.atan2(dx, dz) * 180) / Math.PI,
        elevationDeg: (Math.asin(Math.max(-1, Math.min(1, dy / dist))) * 180) / Math.PI,
        radius: dist / Math.max(eng.distanceScale, 0.1),
        target: [eng.controls.target.x, eng.controls.target.y, eng.controls.target.z],
        fov: eng.camera.fov,
      };
    };

    useImperativeHandle(ref, () => ({
      setScrollProgress(progress: number) {
        const eng = engineRef.current;
        if (!eng) return;
        const scrolled = Math.abs(progress - eng.lastScrollProgress) > 0.001;
        eng.scrollProgress = progress;
        if (scrolled) {
          eng.lastScrollProgress = progress;
          if (eng.userOverride) {
            syncFrameFromCamera(eng);
            eng.userOverride = false;
            const prevDamping = eng.controls.enableDamping;
            eng.controls.enableDamping = false;
            eng.controls.update();
            eng.controls.enableDamping = prevDamping;
          }
        }
        eng.targetFrame = sampleScrollKeyframe(progress);
        eng.lighting.setScrollProgress(progress);
      },
      animateToPreset(preset: CameraPresetId) {
        const eng = engineRef.current;
        if (!eng) return;
        const dest = CAMERA_PRESETS[preset].frame;
        if (eng.activeTween) eng.activeTween.kill();

        // Synchronize spotlight smoothly with selected interactive viewing angle
        eng.lighting.setScrollProgress(PRESET_LIGHTING_PROGRESS[preset]);

        const proxy = {
          azimuthDeg: eng.currentFrame.azimuthDeg,
          elevationDeg: eng.currentFrame.elevationDeg,
          radius: eng.currentFrame.radius,
          tx: eng.currentFrame.target[0],
          ty: eng.currentFrame.target[1],
          tz: eng.currentFrame.target[2],
          fov: eng.currentFrame.fov,
          keyLightIntensity: eng.currentFrame.keyLightIntensity,
          redRimIntensity: eng.currentFrame.redRimIntensity,
          exposure: eng.currentFrame.exposure,
        };

        eng.activeTween = gsap.to(proxy, {
          azimuthDeg: dest.azimuthDeg,
          elevationDeg: dest.elevationDeg,
          radius: dest.radius,
          tx: dest.target[0],
          ty: dest.target[1],
          tz: dest.target[2],
          fov: dest.fov,
          keyLightIntensity: dest.keyLightIntensity,
          redRimIntensity: dest.redRimIntensity,
          exposure: dest.exposure,
          duration: 1.05,
          ease: "power3.inOut",
          onUpdate: () => {
            const frame: CameraKeyframe = {
              azimuthDeg: proxy.azimuthDeg,
              elevationDeg: proxy.elevationDeg,
              radius: proxy.radius,
              target: [proxy.tx, proxy.ty, proxy.tz],
              fov: proxy.fov,
              keyLightIntensity: proxy.keyLightIntensity,
              redRimIntensity: proxy.redRimIntensity,
              exposure: proxy.exposure,
            };
            eng.currentFrame = frame;
            eng.targetFrame = frame;
            const [x, y, z] = sphericalToCartesian(
              frame.azimuthDeg,
              frame.elevationDeg,
              frame.radius * eng.distanceScale,
              frame.target
            );
            eng.camera.position.set(x, y, z);
            eng.controls.target.set(...frame.target);
            eng.camera.fov = frame.fov;
            eng.camera.updateProjectionMatrix();
            eng.controls.update();
          },
        });
      },
      setInteractiveMode(interactive: boolean) {
        const eng = engineRef.current;
        if (!eng) return;
        eng.interactive = interactive;
        eng.controls.enabled = interactive;
        if (!interactive) {
          eng.controls.autoRotate = false;
          eng.targetFrame = sampleScrollKeyframe(eng.scrollProgress);
          eng.lighting.setScrollProgress(eng.scrollProgress);
        }
      },
      setAutoRotate(enabled: boolean) {
        const eng = engineRef.current;
        if (!eng) return;
        eng.controls.autoRotate = enabled;
      },
    }));

    // 1. Mount ONE persistent Three.js WebGL studio scene
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      let disposed = false;
      let rafId = 0;
      let isVisible = true;

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        });
      } catch {
        statusCallbackRef.current?.("unsupported", { error: "WebGL is unavailable on this device." });
        return;
      }

      const isMobile = window.innerWidth < 1024;
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
      renderer.setSize(container.clientWidth || 1, container.clientHeight || 1);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.98;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.innerHTML = "";
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();

      // Restrained metallic-graphite automotive studio PBR environment
      const envTexture = createRevcoStudioEnvironment(renderer);
      scene.environment = envTexture;
      scene.fog = new THREE.FogExp2(0x141417, 0.044);

      // Multi-layered circular brushed metallic-graphite display platform with controllable red LED rings
      const floorController = createStudioFloor();
      const { floorGroup } = floorController;
      scene.add(floorGroup);

      // Dedicated 5-Phase Cinematic Spotlight & Scroll-Synchronized Lighting Controller
      const lighting = new HayabusaLightingController(scene, renderer, floorController, {
        isMobile,
        reducedMotion,
      });

      const startFrame = continuousRevolve
        ? { ...sampleScrollKeyframe(0) }
        : initialInteractive
          ? { ...CAMERA_PRESETS[initialPreset].frame }
          : { ...sampleScrollKeyframe(0) };

      const camera = new THREE.PerspectiveCamera(
        startFrame.fov,
        (container.clientWidth || 1) / (container.clientHeight || 1),
        0.1,
        60
      );

      const computeDistanceScale = (w: number, h: number) => {
        const aspect = w / Math.max(h, 1);
        if (!rightOffsetFraming || w < 1024) {
          return aspect < 0.7 ? 1.56 : aspect < 1.0 ? 1.38 : aspect < 1.35 ? 1.2 : 1.08;
        }
        if (aspect < 1.45) return 1.16;
        if (aspect < 1.65) return 1.04;
        return 1.0;
      };

      const computeOffsetRatio = (w: number, h: number, scrollProgress: number) => {
        if (!rightOffsetFraming || w < 1024) return 0;
        const aspect = w / Math.max(h, 1);
        const scrollRatio = aspect >= 1.55 ? 0.165 : 0.145;
        if (!continuousRevolve) return scrollRatio;
        // Hero scene (scrollProgress ~ 0): keep motorcycle centered directly behind the headline,
        // then ease smoothly onto the right side for Scenes 02–05 as the user scrolls.
        const heroRatio = 0;
        const blend = Math.max(0, Math.min(1, scrollProgress / 0.22));
        const eased = blend * blend * (3 - 2 * blend);
        return heroRatio + (scrollRatio - heroRatio) * eased;
      };

      let initialDistanceScale = computeDistanceScale(
        container.clientWidth || 1440,
        container.clientHeight || 900
      );
      const initialOffsetRatio = computeOffsetRatio(
        container.clientWidth || 1440,
        container.clientHeight || 900,
        0
      );

      const applyViewOffset = (overrideRatio?: number) => {
        const w = container.clientWidth || 1;
        const h = container.clientHeight || 1;
        const aspect = w / Math.max(h, 1);
        camera.aspect = aspect;
        const nextScale = computeDistanceScale(w, h);
        initialDistanceScale = nextScale;
        if (engineRef.current) {
          engineRef.current.distanceScale = nextScale;
          engineRef.current.targetOffsetRatio = computeOffsetRatio(
            w,
            h,
            engineRef.current.scrollProgress
          );
        }

        const ratio =
          typeof overrideRatio === "number"
            ? overrideRatio
            : engineRef.current
              ? engineRef.current.currentOffsetRatio
              : initialOffsetRatio;

        if (rightOffsetFraming && w >= 1024 && ratio > 0.001) {
          camera.setViewOffset(w, h, -w * ratio, 0, w, h);
        } else {
          camera.clearViewOffset();
        }
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      applyViewOffset(initialOffsetRatio);

      const [initX, initY, initZ] = sphericalToCartesian(
        startFrame.azimuthDeg,
        startFrame.elevationDeg,
        startFrame.radius * initialDistanceScale,
        startFrame.target
      );
      camera.position.set(initX, initY, initZ);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(...startFrame.target);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.enablePan = false;
      controls.enableZoom = enableZoom;
      controls.mouseButtons = {
        LEFT: THREE.MOUSE.ROTATE,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.ROTATE,
      };
      controls.minDistance = 2.0;
      controls.maxDistance = 8.2;
      controls.minPolarAngle = 0.2;
      controls.maxPolarAngle = Math.PI / 2 - 0.04;
      controls.autoRotate = false;
      controls.autoRotateSpeed = 0.9;
      controls.enabled = initialInteractive;
      controls.update();

      const preventContextMenu = (e: MouseEvent) => {
        if (engineRef.current?.interactive) {
          e.preventDefault();
        }
      };
      renderer.domElement.addEventListener("contextmenu", preventContextMenu);

      const dracoLoader = new DRACOLoader();
      dracoLoader.setDecoderPath("/draco/");
      const gltfLoader = new GLTFLoader();
      gltfLoader.setDRACOLoader(dracoLoader);
      gltfLoader.setMeshoptDecoder(MeshoptDecoder);

      engineRef.current = {
        renderer,
        scene,
        camera,
        controls,
        lighting,
        gltfLoader,
        loadedModel: null,
        interactive: initialInteractive,
        userOverride: false,
        isDragging: false,
        scrollProgress: 0,
        lastScrollProgress: 0,
        distanceScale: initialDistanceScale,
        currentOffsetRatio: initialOffsetRatio,
        targetOffsetRatio: initialOffsetRatio,
        currentFrame: { ...startFrame, target: [...startFrame.target] },
        targetFrame: { ...startFrame, target: [...startFrame.target] },
        activeTween: null,
        applyViewOffset: () => applyViewOffset(),
      };

      const onControlStart = () => {
        const eng = engineRef.current;
        if (!eng) return;
        if (eng.activeTween) {
          eng.activeTween.kill();
          eng.activeTween = null;
        }
        eng.userOverride = true;
        eng.isDragging = true;
      };

      const onControlEnd = () => {
        const eng = engineRef.current;
        if (!eng) return;
        eng.isDragging = false;
        syncFrameFromCamera(eng);
      };

      controls.addEventListener("start", onControlStart);
      controls.addEventListener("end", onControlEnd);

      const io = new IntersectionObserver(
        (entries) => {
          isVisible = entries[0]?.isIntersecting ?? true;
        },
        { threshold: 0.01 }
      );
      io.observe(container);

      const resizeObserver = new ResizeObserver(() => {
        applyViewOffset();
      });
      resizeObserver.observe(container);

      let lastFrameTime = performance.now();

      const renderLoop = (now: number) => {
        if (disposed) return;
        rafId = window.requestAnimationFrame(renderLoop);
        const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
        lastFrameTime = now;
        if (!isVisible) return;

        const eng = engineRef.current;
        if (!eng) return;

        // Smooth continuous 360° turntable revolution of the 3D Hayabusa on its pedestal
        if (continuousRevolve && !reducedMotion && eng.loadedModel && !eng.isDragging) {
          // Serene luxury showroom pace on Hero (Scene 01), easing gently during close-up scroll scenes
          const heroFactor = 1 - Math.min(1, eng.scrollProgress / 0.25);
          const revolveRadPerSec = 0.08 + 0.14 * heroFactor;
          eng.loadedModel.rotation.y += dt * revolveRadPerSec;
        }

        // Smoothly interpolate horizontal center -> right-side view offset between Hero and Scroll scenes
        if (rightOffsetFraming) {
          const w = container.clientWidth || 1;
          const h = container.clientHeight || 1;
          if (w >= 1024) {
            eng.targetOffsetRatio = computeOffsetRatio(w, h, eng.scrollProgress);
            if (Math.abs(eng.targetOffsetRatio - eng.currentOffsetRatio) > 0.0004) {
              eng.currentOffsetRatio += (eng.targetOffsetRatio - eng.currentOffsetRatio) * 0.085;
              if (eng.currentOffsetRatio > 0.001) {
                camera.setViewOffset(w, h, -w * eng.currentOffsetRatio, 0, w, h);
              } else {
                eng.currentOffsetRatio = 0;
                camera.clearViewOffset();
              }
              camera.updateProjectionMatrix();
            }
          }
        }

        if (!eng.userOverride && !eng.activeTween) {
          const k = 0.085;
          const cur = eng.currentFrame;
          const dst = eng.targetFrame;

          const dAz = ((dst.azimuthDeg - cur.azimuthDeg + 540) % 360) - 180;
          cur.azimuthDeg += dAz * k;
          cur.elevationDeg += (dst.elevationDeg - cur.elevationDeg) * k;
          cur.radius += (dst.radius - cur.radius) * k;
          cur.target[0] += (dst.target[0] - cur.target[0]) * k;
          cur.target[1] += (dst.target[1] - cur.target[1]) * k;
          cur.target[2] += (dst.target[2] - cur.target[2]) * k;
          cur.fov += (dst.fov - cur.fov) * k;

          const [x, y, z] = sphericalToCartesian(
            cur.azimuthDeg,
            cur.elevationDeg,
            cur.radius * eng.distanceScale,
            cur.target
          );
          camera.position.set(x, y, z);
          controls.target.set(cur.target[0], cur.target[1], cur.target[2]);
          camera.lookAt(controls.target);

          if (Math.abs(camera.fov - cur.fov) > 0.01) {
            camera.fov = cur.fov;
            camera.updateProjectionMatrix();
          }
        }

        // Smoothly interpolate spotlight position, target, angle & atmospheric haze
        eng.lighting.update(camera);

        if (eng.userOverride) {
          controls.update();
        }
        renderer.render(scene, camera);
      };

      rafId = window.requestAnimationFrame(renderLoop);

      return () => {
        disposed = true;
        window.cancelAnimationFrame(rafId);
        io.disconnect();
        resizeObserver.disconnect();
        renderer.domElement.removeEventListener("contextmenu", preventContextMenu);
        controls.removeEventListener("start", onControlStart);
        controls.removeEventListener("end", onControlEnd);
        if (engineRef.current?.activeTween) {
          engineRef.current.activeTween.kill();
        }
        const loaded = engineRef.current?.loadedModel;
        engineRef.current = null;
        lighting.dispose();
        controls.dispose();
        dracoLoader.dispose();
        envTexture.dispose();

        if (loaded) {
          loaded.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              obj.geometry.dispose();
              const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
              mats.forEach((m) => m.dispose());
            }
          });
        }

        floorGroup.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
            if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
            else obj.material.dispose();
          }
        });

        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, [rightOffsetFraming, continuousRevolve, initialInteractive, enableZoom, initialPreset]);

    // 2. Load the Suzuki Hayabusa GLB model and trigger cinematic spotlight unveiling
    useEffect(() => {
      const eng = engineRef.current;
      if (!eng || !modelUrl) return;

      let cancelled = false;
      statusCallbackRef.current?.("loading", { progress: 0 });

      const clearPreviousModel = () => {
        if (!eng.loadedModel) return;
        eng.scene.remove(eng.loadedModel);
        eng.loadedModel.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((m) => m.dispose());
          }
        });
        eng.loadedModel = null;
      };

      eng.gltfLoader.load(
        modelUrl,
        (gltf) => {
          if (cancelled) return;
          clearPreviousModel();
          const model = gltf.scene;
          const stats = normalizeMotorcycleModel(model, 2.42);
          eng.scene.add(model);
          eng.loadedModel = model;

          // Bind lighting targets to actual Hayabusa mesh hierarchy in dark state
          eng.lighting.bindMotorcycle(model);
          statusCallbackRef.current?.("ready", { progress: 100, stats });

          // Render first dark frame, then trigger the 5-phase showroom unveiling sequence
          eng.renderer.render(eng.scene, eng.camera);
          window.requestAnimationFrame(() => {
            if (!cancelled) {
              eng.lighting.startUnveilingSequence();
            }
          });
        },
        (xhr) => {
          if (cancelled || !xhr.total) return;
          const pct = Math.min(99, Math.round((xhr.loaded / xhr.total) * 100));
          statusCallbackRef.current?.("loading", { progress: pct });
        },
        (err) => {
          if (cancelled) return;
          clearPreviousModel();
          const msg =
            err instanceof Error
              ? err.message
              : `Failed to load 3D model from ${modelUrl}`;
          console.error("[REVCO 3D] GLTFLoader error:", err);
          statusCallbackRef.current?.("error", { error: msg });
        }
      );

      return () => {
        cancelled = true;
      };
    }, [modelUrl]);

    return (
      <div
        ref={containerRef}
        className={className}
        aria-label="Interactive 3D Suzuki Hayabusa GSX1300R Studio Canvas"
      />
    );
  }
);
