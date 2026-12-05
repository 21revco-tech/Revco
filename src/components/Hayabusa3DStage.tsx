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
  /** Smoothly glides camera to one of the 6 showroom angle presets */
  animateToPreset: (preset: CameraPresetId) => void;
  /** Toggles free 360-degree interactive OrbitControls vs scroll-driven choreography */
  setInteractiveMode: (interactive: boolean) => void;
  /** Toggles gentle 360-degree turntable auto-rotation */
  setAutoRotate: (enabled: boolean) => void;
}

interface Hayabusa3DStageProps {
  /** Path or Object URL to the Suzuki Hayabusa .glb model */
  modelUrl: string;
  /** When true, frames the motorcycle prominently on the RIGHT 55–60% on desktop */
  rightOffsetFraming?: boolean;
  /** Start directly in free interactive 360-degree inspection mode */
  initialInteractive?: boolean;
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
      initialInteractive = false,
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
      keyLight: THREE.DirectionalLight;
      redRimLight: THREE.SpotLight;
      gltfLoader: GLTFLoader;
      loadedModel: THREE.Object3D | null;
      interactive: boolean;
      scrollProgress: number;
      distanceScale: number;
      currentFrame: CameraKeyframe;
      targetFrame: CameraKeyframe;
      activeTween: gsap.core.Tween | null;
      applyViewOffset: () => void;
    } | null>(null);

    useImperativeHandle(ref, () => ({
      setScrollProgress(progress: number) {
        const eng = engineRef.current;
        if (!eng) return;
        eng.scrollProgress = progress;
        if (!eng.interactive) {
          eng.targetFrame = sampleScrollKeyframe(progress);
        }
      },
      animateToPreset(preset: CameraPresetId) {
        const eng = engineRef.current;
        if (!eng) return;
        const dest = CAMERA_PRESETS[preset].frame;
        if (eng.activeTween) eng.activeTween.kill();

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
            eng.keyLight.intensity = frame.keyLightIntensity;
            eng.redRimLight.intensity = frame.redRimIntensity;
            eng.renderer.toneMappingExposure = frame.exposure;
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
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
      renderer.setSize(container.clientWidth || 1, container.clientHeight || 1);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.innerHTML = "";
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();

      // Procedural metallic-graphite automotive studio PBR environment
      const envTexture = createRevcoStudioEnvironment(renderer);
      scene.environment = envTexture;
      scene.fog = new THREE.FogExp2(0x1f1f22, 0.04);

      const floorGroup = createStudioFloor();
      scene.add(floorGroup);

      // Studio Lighting Rig
      const ambientLight = new THREE.AmbientLight(0xdcdce0, 0.45);
      scene.add(ambientLight);

      const keyLight = new THREE.DirectionalLight(0xffffff, 2.55);
      keyLight.position.set(3.6, 6.8, 4.4);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 16;
      keyLight.shadow.camera.left = -3.0;
      keyLight.shadow.camera.right = 3.0;
      keyLight.shadow.camera.top = 3.0;
      keyLight.shadow.camera.bottom = -3.0;
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.radius = 4;
      scene.add(keyLight);

      const silverRim = new THREE.DirectionalLight(0xc8c8ce, 1.65);
      silverRim.position.set(-4.6, 3.8, -4.0);
      scene.add(silverRim);

      const frontFill = new THREE.DirectionalLight(0xffffff, 0.9);
      frontFill.position.set(1.5, 2.0, 5.5);
      scene.add(frontFill);

      const redRimLight = new THREE.SpotLight(0xd7192d, 0.95, 14, Math.PI / 4, 0.78, 1.4);
      redRimLight.position.set(3.8, 1.15, -3.6);
      redRimLight.target.position.set(0, 0.5, 0);
      scene.add(redRimLight);
      scene.add(redRimLight.target);

      const startFrame = initialInteractive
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
          // Mobile / stacked viewport: pull camera back cleanly so full bike + platform fit
          return aspect < 1.0 ? 1.38 : aspect < 1.35 ? 1.2 : 1.08;
        }
        // Desktop / Laptop: keep bike ~20% smaller and full circular plinth visible across aspect ratios
        if (aspect < 1.45) return 1.24;
        if (aspect < 1.65) return 1.07;
        return 1.0;
      };

      let initialDistanceScale = computeDistanceScale(
        container.clientWidth || 1440,
        container.clientHeight || 900
      );

      const applyViewOffset = () => {
        const w = container.clientWidth || 1;
        const h = container.clientHeight || 1;
        const aspect = w / Math.max(h, 1);
        camera.aspect = aspect;
        const nextScale = computeDistanceScale(w, h);
        initialDistanceScale = nextScale;
        if (engineRef.current) {
          engineRef.current.distanceScale = nextScale;
        }

        if (rightOffsetFraming && w >= 1024) {
          // Position bike + complete circular plinth cleanly in the right half without cropping
          const offsetRatio = aspect >= 1.55 ? 0.16 : 0.145;
          camera.setViewOffset(w, h, -w * offsetRatio, 0, w, h);
        } else {
          camera.clearViewOffset();
        }
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      applyViewOffset();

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
      controls.minDistance = 2.0;
      controls.maxDistance = 8.2;
      controls.minPolarAngle = 0.2;
      controls.maxPolarAngle = Math.PI / 2 - 0.04;
      controls.autoRotate = false;
      controls.autoRotateSpeed = 0.9;
      controls.enabled = initialInteractive;
      controls.update();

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
        keyLight,
        redRimLight,
        gltfLoader,
        loadedModel: null,
        interactive: initialInteractive,
        scrollProgress: 0,
        distanceScale: initialDistanceScale,
        currentFrame: { ...startFrame, target: [...startFrame.target] },
        targetFrame: { ...startFrame, target: [...startFrame.target] },
        activeTween: null,
        applyViewOffset,
      };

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

      const renderLoop = () => {
        if (disposed) return;
        rafId = window.requestAnimationFrame(renderLoop);
        if (!isVisible) return;

        const eng = engineRef.current;
        if (!eng) return;

        if (!eng.interactive && !eng.activeTween) {
          const k = 0.085;
          const cur = eng.currentFrame;
          const dst = eng.targetFrame;

          cur.azimuthDeg += (dst.azimuthDeg - cur.azimuthDeg) * k;
          cur.elevationDeg += (dst.elevationDeg - cur.elevationDeg) * k;
          cur.radius += (dst.radius - cur.radius) * k;
          cur.target[0] += (dst.target[0] - cur.target[0]) * k;
          cur.target[1] += (dst.target[1] - cur.target[1]) * k;
          cur.target[2] += (dst.target[2] - cur.target[2]) * k;
          cur.fov += (dst.fov - cur.fov) * k;
          cur.keyLightIntensity += (dst.keyLightIntensity - cur.keyLightIntensity) * k;
          cur.redRimIntensity += (dst.redRimIntensity - cur.redRimIntensity) * k;
          cur.exposure += (dst.exposure - cur.exposure) * k;

          const [x, y, z] = sphericalToCartesian(
            cur.azimuthDeg,
            cur.elevationDeg,
            cur.radius * eng.distanceScale,
            cur.target
          );
          camera.position.set(x, y, z);
          controls.target.set(cur.target[0], cur.target[1], cur.target[2]);

          if (Math.abs(camera.fov - cur.fov) > 0.01) {
            camera.fov = cur.fov;
            camera.updateProjectionMatrix();
          }
          keyLight.intensity = cur.keyLightIntensity;
          redRimLight.intensity = cur.redRimIntensity;
          renderer.toneMappingExposure = cur.exposure;
        }

        controls.update();
        renderer.render(scene, camera);
      };

      renderLoop();

      return () => {
        disposed = true;
        window.cancelAnimationFrame(rafId);
        io.disconnect();
        resizeObserver.disconnect();
        if (engineRef.current?.activeTween) {
          engineRef.current.activeTween.kill();
        }
        const loaded = engineRef.current?.loadedModel;
        engineRef.current = null;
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
    }, [rightOffsetFraming, initialInteractive, initialPreset]);

    // 2. Load the Suzuki Hayabusa GLB model directly into the persistent Three.js scene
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
          statusCallbackRef.current?.("ready", { progress: 100, stats });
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
