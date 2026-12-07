import * as THREE from "three";
import gsap from "gsap";
import { lerp, smoothstep } from "@/lib/hayabusa-camera";

export interface ComponentTargets {
  frontFairing: [number, number, number];
  windscreen: [number, number, number];
  fuelTank: [number, number, number];
  engine: [number, number, number];
  exhaustRear: [number, number, number];
  completeBike: [number, number, number];
}

export interface LightingKeyframe {
  /** World-space position of the primary studio spotlight */
  spotPos: [number, number, number];
  /** World-space lookAt target on the motorcycle */
  spotTarget: [number, number, number];
  /** Controlled SpotLight intensity (physical units with decay 1.35) */
  spotIntensity: number;
  /** Spotlight cone half-angle in radians */
  spotAngle: number;
  /** Soft edge penumbra [0..1] */
  spotPenumbra: number;
  /** Subtle directional fill intensity */
  fillIntensity: number;
  /** Subtle silhouette rim light intensity */
  rimIntensity: number;
  /** Natural hemisphere ambient intensity */
  hemiIntensity: number;
  /** Volumetric beam atmospheric opacity (0 on mobile / reduced motion) */
  beamOpacity: number;
  /** Controlled renderer exposure (restrained to avoid washout/glow) */
  exposure: number;
}

const DEFAULT_TARGETS: ComponentTargets = {
  frontFairing: [0, 0.62, 0.84],
  windscreen: [0, 1.05, 0.78],
  fuelTank: [0.12, 0.8, 0.16],
  engine: [0.14, 0.44, 0.2],
  exhaustRear: [0.12, 0.48, -0.68],
  completeBike: [0, 0.56, 0],
};

function getVisibleCenter(obj: THREE.Object3D | undefined | null): THREE.Vector3 | null {
  if (!obj) return null;
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const mb = new THREE.Box3();
  let found = false;
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh && child.visible) {
      child.geometry.computeBoundingBox();
      if (child.geometry.boundingBox) {
        mb.copy(child.geometry.boundingBox).applyMatrix4(child.matrixWorld);
        box.union(mb);
        found = true;
      }
    }
  });
  if (!found || box.isEmpty()) return null;
  const center = new THREE.Vector3();
  box.getCenter(center);
  return center;
}

/**
 * Extracts actual normalized world-space component centers directly from the
 * loaded Suzuki Hayabusa GLB mesh hierarchy so spotlight targets lock onto real bike parts.
 */
export function extractHayabusaComponentTargets(root: THREE.Object3D): ComponentTargets {
  const glass = getVisibleCenter(root.getObjectByName("glasses_glass_chassis"));
  const frontR = getVisibleCenter(root.getObjectByName("detach_element_FR_20"));
  const frontL = getVisibleCenter(root.getObjectByName("detach_element_Fl_20"));
  const chassis = getVisibleCenter(root.getObjectByName("chassis_chassis"));
  const details = getVisibleCenter(root.getObjectByName("chassis_details"));
  const exhaustL = getVisibleCenter(root.getObjectByName("detach_exhaust_L_20"));
  const wheelB = getVisibleCenter(root.getObjectByName("Wheel_B"));
  const wheelF = getVisibleCenter(root.getObjectByName("Wheel_F"));

  const frontFairing: [number, number, number] =
    frontR && frontL && wheelF
      ? [0, (frontR.y + frontL.y) * 0.5 + 0.1, wheelF.z * 0.94]
      : DEFAULT_TARGETS.frontFairing;

  const windscreen: [number, number, number] = glass
    ? [glass.x, glass.y, glass.z]
    : DEFAULT_TARGETS.windscreen;

  const fuelTank: [number, number, number] = chassis
    ? [0.1, chassis.y + 0.14, chassis.z + 0.2]
    : DEFAULT_TARGETS.fuelTank;

  const engine: [number, number, number] = details
    ? [0.14, Math.max(0.36, details.y - 0.22), details.z + 0.3]
    : DEFAULT_TARGETS.engine;

  const exhaustRear: [number, number, number] =
    exhaustL && wheelB
      ? [exhaustL.x * 0.65, (exhaustL.y + wheelB.y) * 0.52, (exhaustL.z + wheelB.z) * 0.5]
      : DEFAULT_TARGETS.exhaustRear;

  const completeBike: [number, number, number] = chassis
    ? [0, chassis.y - 0.08, 0]
    : DEFAULT_TARGETS.completeBike;

  return {
    frontFairing,
    windscreen,
    fuelTank,
    engine,
    exhaustRear,
    completeBike,
  };
}

/**
 * Builds the 6 scroll-synchronized lighting keyframes anchored to actual Hayabusa components.
 * Intensities and exposures are carefully restrained so the motorcycle stays realistic
 * and naturally illuminated — never glowing, overexposed, or washed out.
 */
function buildScrollLightingKeyframes(t: ComponentTargets): LightingKeyframe[] {
  return [
    // SCENE 1 — FRONT FAIRING (Controlled off-axis studio spotlight revealing nose & aero)
    {
      spotPos: [2.1, 3.65, 2.75],
      spotTarget: t.frontFairing,
      spotIntensity: 11.5,
      spotAngle: 0.44,
      spotPenumbra: 0.78,
      fillIntensity: 0.62,
      rimIntensity: 0.75,
      hemiIntensity: 0.38,
      beamOpacity: 0.13,
      exposure: 0.98,
    },
    // SCENE 2 — WINDSCREEN AND COCKPIT (Higher sculpted angle highlighting windscreen contours)
    {
      spotPos: [1.35, 3.95, 2.45],
      spotTarget: t.windscreen,
      spotIntensity: 12.2,
      spotAngle: 0.4,
      spotPenumbra: 0.76,
      fillIntensity: 0.58,
      rimIntensity: 0.82,
      hemiIntensity: 0.36,
      beamOpacity: 0.14,
      exposure: 0.99,
    },
    // SCENE 3 — FUEL TANK AND SIDE FAIRING (Balanced broadside highlighting silver & black paint)
    {
      spotPos: [3.25, 3.55, 0.75],
      spotTarget: t.fuelTank,
      spotIntensity: 11.8,
      spotAngle: 0.46,
      spotPenumbra: 0.8,
      fillIntensity: 0.64,
      rimIntensity: 0.76,
      hemiIntensity: 0.4,
      beamOpacity: 0.12,
      exposure: 0.98,
    },
    // SCENE 4 — ENGINE AND MECHANICAL DETAILS (Focused lower beam creating mechanical depth)
    {
      spotPos: [2.75, 2.45, 1.35],
      spotTarget: t.engine,
      spotIntensity: 13.0,
      spotAngle: 0.34,
      spotPenumbra: 0.72,
      fillIntensity: 0.54,
      rimIntensity: 0.86,
      hemiIntensity: 0.34,
      beamOpacity: 0.13,
      exposure: 0.99,
    },
    // SCENE 5 — EXHAUST AND REAR SECTION (Orbits toward rear dual chrome exhaust & tail cowl)
    {
      spotPos: [2.55, 3.25, -2.45],
      spotTarget: t.exhaustRear,
      spotIntensity: 12.2,
      spotAngle: 0.43,
      spotPenumbra: 0.78,
      fillIntensity: 0.6,
      rimIntensity: 0.84,
      hemiIntensity: 0.37,
      beamOpacity: 0.13,
      exposure: 0.98,
    },
    // SCENE 6 — COMPLETE MOTORCYCLE (Widened balanced showroom hero illumination)
    {
      spotPos: [2.45, 4.15, 2.65],
      spotTarget: t.completeBike,
      spotIntensity: 13.2,
      spotAngle: 0.56,
      spotPenumbra: 0.86,
      fillIntensity: 0.74,
      rimIntensity: 0.82,
      hemiIntensity: 0.44,
      beamOpacity: 0.14,
      exposure: 1.02,
    },
  ];
}

function sampleLightingKeyframe(
  keyframes: LightingKeyframe[],
  progress: number
): LightingKeyframe {
  const clamped = Math.max(0, Math.min(1, progress));
  const lastIdx = keyframes.length - 1;
  const scaled = clamped * lastIdx;
  const idxA = Math.min(lastIdx, Math.floor(scaled));
  const idxB = Math.min(lastIdx, idxA + 1);
  const t = smoothstep(scaled - idxA);
  const a = keyframes[idxA];
  const b = keyframes[idxB];

  return {
    spotPos: [
      lerp(a.spotPos[0], b.spotPos[0], t),
      lerp(a.spotPos[1], b.spotPos[1], t),
      lerp(a.spotPos[2], b.spotPos[2], t),
    ],
    spotTarget: [
      lerp(a.spotTarget[0], b.spotTarget[0], t),
      lerp(a.spotTarget[1], b.spotTarget[1], t),
      lerp(a.spotTarget[2], b.spotTarget[2], t),
    ],
    spotIntensity: lerp(a.spotIntensity, b.spotIntensity, t),
    spotAngle: lerp(a.spotAngle, b.spotAngle, t),
    spotPenumbra: lerp(a.spotPenumbra, b.spotPenumbra, t),
    fillIntensity: lerp(a.fillIntensity, b.fillIntensity, t),
    rimIntensity: lerp(a.rimIntensity, b.rimIntensity, t),
    hemiIntensity: lerp(a.hemiIntensity, b.hemiIntensity, t),
    beamOpacity: lerp(a.beamOpacity, b.beamOpacity, t),
    exposure: lerp(a.exposure, b.exposure, t),
  };
}

/**
 * Creates a soft, physically feathered volumetric white studio light cone shader.
 * Uses NormalBlending with low opacity and view-angle Fresnel edge softening so the beam
 * is clearly visible against the dark graphite studio background WITHOUT creating harsh
 * white hotspots or glowing artifacts on the motorcycle's paintwork.
 */
function createVolumetricBeamMaterial(initialOpacity = 0): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xf2f4f8) },
      uOpacity: { value: initialOpacity },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalWorld;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalWorld;
      varying vec3 vWorldPos;
      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        // Smooth silhouette edge feathering (0 at grazing edges, soft peak at core)
        float fresnel = pow(abs(dot(normalize(vNormalWorld), viewDir)), 1.9);
        // Smooth axial falloff from emitter tip (vUv.y = 1) toward far end (vUv.y = 0)
        float along = smoothstep(0.0, 0.55, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
        float alpha = fresnel * along * uOpacity;
        if (alpha < 0.002) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.NormalBlending,
  });
}

/**
 * Dedicated REVCO 3D Showroom Lighting Controller:
 * - Manages the real Three.js SpotLight + Hemisphere + subtle Fill + Rim + subtle Red plinth accent
 * - Orchestrates the 3-phase initial unveiling GSAP timeline (Rise -> Tilt -> Focus)
 * - Synchronizes spotlight position, target, angle, and volumetric atmosphere smoothly with scroll
 */
export class HayabusaLightingController {
  private scene: THREE.Scene;
  private renderer: THREE.WebGLRenderer;
  private enableVolumetrics: boolean;
  private reducedMotion: boolean;

  private hemiLight: THREE.HemisphereLight;
  private heroSpot: THREE.SpotLight;
  private fillLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private redAccentLight: THREE.SpotLight;

  private keyframes: LightingKeyframe[];
  private currentState: LightingKeyframe;
  private targetState: LightingKeyframe;

  // Separate atmospheric volumetric beams (desktop only; never wash out bike surfaces)
  private volumetricGroup: THREE.Group | null = null;
  private heroBeamMesh: THREE.Mesh | null = null;
  private heroBeamMat: THREE.ShaderMaterial | null = null;
  private perimeterBeamMats: THREE.ShaderMaterial[] = [];
  private perimeterHousings: THREE.Group | null = null;

  // Unveiling intro timeline state
  private introActive = false;
  private introTimeline: gsap.core.Timeline | null = null;
  private introProxy = {
    spotX: -0.9,
    spotY: 0.25,
    spotZ: -2.4,
    targetX: 0.1,
    targetY: 3.4,
    targetZ: -2.6,
    spotIntensity: 0,
    spotAngle: 0.38,
    spotPenumbra: 0.82,
    fillIntensity: 0.18,
    rimIntensity: 0.24,
    hemiIntensity: 0.14,
    beamOpacity: 0,
    perimeterOpacity: 0,
    exposure: 0.88,
  };

  constructor(
    scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    options: { isMobile: boolean; reducedMotion: boolean }
  ) {
    this.scene = scene;
    this.renderer = renderer;
    this.enableVolumetrics = !options.isMobile && !options.reducedMotion;
    this.reducedMotion = options.reducedMotion;

    this.keyframes = buildScrollLightingKeyframes(DEFAULT_TARGETS);
    const initial = { ...this.keyframes[0] };
    this.currentState = {
      ...initial,
      spotPos: [...initial.spotPos],
      spotTarget: [...initial.spotTarget],
    };
    this.targetState = {
      ...initial,
      spotPos: [...initial.spotPos],
      spotTarget: [...initial.spotTarget],
    };

    // 1. Natural Hemisphere ambient illumination (restrained, clean shadow detail)
    this.hemiLight = new THREE.HemisphereLight(0xe6e8ee, 0x1d1d21, initial.hemiIntensity);
    this.scene.add(this.hemiLight);

    // 2. Primary Studio SpotLight (soft shadows, realistic falloff, controlled intensity)
    this.heroSpot = new THREE.SpotLight(
      0xf6f8fc,
      initial.spotIntensity,
      15,
      initial.spotAngle,
      initial.spotPenumbra,
      1.35
    );
    this.heroSpot.position.set(...initial.spotPos);
    this.heroSpot.target.position.set(...initial.spotTarget);
    this.heroSpot.castShadow = true;
    this.heroSpot.shadow.mapSize.set(1024, 1024);
    this.heroSpot.shadow.camera.near = 1.0;
    this.heroSpot.shadow.camera.far = 14;
    this.heroSpot.shadow.bias = -0.0005;
    this.heroSpot.shadow.radius = 5;
    this.scene.add(this.heroSpot);
    this.scene.add(this.heroSpot.target);

    // 3. Subtle Fill DirectionalLight (preserves realistic dark bodywork contours)
    this.fillLight = new THREE.DirectionalLight(0xe8eaef, initial.fillIntensity);
    this.fillLight.position.set(-2.8, 3.2, 3.4);
    this.scene.add(this.fillLight);

    // 4. Subtle Silver Rim DirectionalLight (cleanly separates silhouette from dark graphite wall)
    this.rimLight = new THREE.DirectionalLight(0xd2d4da, initial.rimIntensity);
    this.rimLight.position.set(-4.2, 3.4, -3.8);
    this.scene.add(this.rimLight);

    // 5. Subtle REVCO Racing Red floor-level plinth accent (never tints bike fairings)
    this.redAccentLight = new THREE.SpotLight(0xd7192d, 0.75, 10, Math.PI / 4, 0.85, 1.6);
    this.redAccentLight.position.set(3.4, 0.65, -3.2);
    this.redAccentLight.target.position.set(0, 0.05, 0);
    this.scene.add(this.redAccentLight);
    this.scene.add(this.redAccentLight.target);

    if (this.enableVolumetrics) {
      this.setupVolumetricBeams();
    }

    // Start in restrained dark unveiling readiness on desktop (or settled final on reduced-motion)
    if (this.reducedMotion) {
      this.applyState(this.keyframes[0], 0);
    } else {
      this.applyIntroProxy();
    }
  }

  private setupVolumetricBeams() {
    this.volumetricGroup = new THREE.Group();

    // Primary cinematic moving studio spotlight cone (origin at tip -> projects along -Y)
    const coneLength = 5.4;
    const coneRadius = 1.42;
    const coneGeo = new THREE.ConeGeometry(coneRadius, coneLength, 40, 1, true);
    // Shift geometry so the emitter tip sits at local (0, 0, 0) and projects along +Z
    coneGeo.translate(0, -coneLength / 2, 0);
    coneGeo.rotateX(-Math.PI / 2);

    this.heroBeamMat = createVolumetricBeamMaterial(0);
    this.heroBeamMesh = new THREE.Mesh(coneGeo, this.heroBeamMat);
    this.heroBeamMesh.renderOrder = 2;
    this.volumetricGroup.add(this.heroBeamMesh);

    // Subtle background/perimeter architectural showroom uplights around circular plinth
    this.perimeterHousings = new THREE.Group();
    const housingGeo = new THREE.CylinderGeometry(0.032, 0.044, 0.075, 14);
    const housingMat = new THREE.MeshStandardMaterial({
      color: 0x161619,
      metalness: 0.75,
      roughness: 0.35,
    });
    const lensGeo = new THREE.CircleGeometry(0.028, 16);
    const lensMat = new THREE.MeshBasicMaterial({ color: 0xdfe3ea });

    const upBeamLen = 2.65;
    const upBeamGeo = new THREE.ConeGeometry(0.46, upBeamLen, 28, 1, true);
    upBeamGeo.translate(0, -upBeamLen / 2, 0);
    upBeamGeo.rotateX(-Math.PI / 2);

    // 5 subtle background/perimeter spots perched cleanly on the stepped rim shelf
    const anglesDeg = [-155, -108, -42, 48, 152];
    const plinthEdgeR = 1.595;

    anglesDeg.forEach((deg) => {
      const rad = (deg * Math.PI) / 180;
      const hx = Math.sin(rad) * plinthEdgeR;
      const hz = Math.cos(rad) * plinthEdgeR;

      const fixture = new THREE.Group();
      fixture.position.set(hx, -0.038, hz);

      const body = new THREE.Mesh(housingGeo, housingMat);
      body.position.y = 0.038;
      fixture.add(body);

      const lens = new THREE.Mesh(lensGeo, lensMat);
      lens.rotation.x = -Math.PI / 2;
      lens.position.y = 0.077;
      fixture.add(lens);

      const mat = createVolumetricBeamMaterial(0);
      this.perimeterBeamMats.push(mat);

      const beam = new THREE.Mesh(upBeamGeo, mat);
      beam.position.set(0, 0.075, 0);
      beam.renderOrder = 1;
      fixture.add(beam);
      // Update fixture world matrix before calling lookAt so world-space aim is exact
      fixture.updateMatrixWorld(true);
      beam.lookAt(hx * 0.55, 2.75, hz * 0.55);

      this.perimeterHousings!.add(fixture);
    });

    this.volumetricGroup.add(this.perimeterHousings);
    this.scene.add(this.volumetricGroup);
  }

  /**
   * Locks lighting targets to the actual normalized Hayabusa GLB mesh positions
   * and triggers the 3-phase cinematic unveiling sequence.
   */
  public bindMotorcycleAndUnveil(modelRoot: THREE.Object3D) {
    const targets = extractHayabusaComponentTargets(modelRoot);
    this.keyframes = buildScrollLightingKeyframes(targets);

    const scene0 = this.keyframes[0];
    this.targetState = {
      ...scene0,
      spotPos: [...scene0.spotPos],
      spotTarget: [...scene0.spotTarget],
    };

    if (this.reducedMotion) {
      this.introActive = false;
      this.currentState = {
        ...scene0,
        spotPos: [...scene0.spotPos],
        spotTarget: [...scene0.spotTarget],
      };
      this.applyState(this.currentState, 0);
      return;
    }

    this.playUnveilingSequence();
  }

  /**
   * 3-Phase Initial Page-Load Unveiling Animation (Zero Audio, ~3.1s):
   * Phase 1 (Light Emergence): Soft white beam rises upward from lower background into dark graphite
   * Phase 2 (Light Movement): Spotlight arcs upward & gracefully tilts onto the Hayabusa
   * Phase 3 (Final Focus): Settles smoothly onto Scene 1 Front Fairing target with natural diffuse light
   */
  private playUnveilingSequence() {
    if (this.introTimeline) this.introTimeline.kill();
    this.introActive = true;

    const finalScene = this.keyframes[0];

    // Starting dark moody state: spotlight tucked low in rear background aiming upward
    this.introProxy = {
      spotX: -0.65,
      spotY: 0.15,
      spotZ: -2.35,
      targetX: 0.15,
      targetY: 3.5,
      targetZ: -2.4,
      spotIntensity: 0.2,
      spotAngle: 0.36,
      spotPenumbra: 0.85,
      fillIntensity: 0.16,
      rimIntensity: 0.22,
      hemiIntensity: 0.14,
      beamOpacity: 0.0,
      perimeterOpacity: 0.0,
      exposure: 0.86,
    };
    this.applyIntroProxy();

    const tl = gsap.timeline({
      onUpdate: () => this.applyIntroProxy(),
      onComplete: () => {
        this.introActive = false;
        this.currentState = {
          ...finalScene,
          spotPos: [...finalScene.spotPos],
          spotTarget: [...finalScene.spotTarget],
        };
      },
    });

    // PHASE 1 — Light Emergence: Soft white beam emerges low in background and rises upward
    tl.to(this.introProxy, {
      spotY: 2.35,
      targetY: 4.1,
      spotIntensity: 5.5,
      rimIntensity: 0.52,
      hemiIntensity: 0.22,
      beamOpacity: 0.16,
      perimeterOpacity: 0.065,
      exposure: 0.92,
      duration: 1.05,
      ease: "power2.out",
    });

    // PHASE 2 — Light Movement: Spotlight rises & smoothly tilts toward the Suzuki Hayabusa
    tl.to(this.introProxy, {
      spotX: finalScene.spotPos[0] * 0.72,
      spotY: finalScene.spotPos[1] + 0.35,
      spotZ: finalScene.spotPos[2] * 0.55,
      targetX: finalScene.spotTarget[0],
      targetY: finalScene.spotTarget[1] + 0.42,
      targetZ: finalScene.spotTarget[2] * 0.5,
      spotIntensity: finalScene.spotIntensity * 0.85,
      fillIntensity: finalScene.fillIntensity * 0.78,
      rimIntensity: finalScene.rimIntensity * 0.92,
      hemiIntensity: finalScene.hemiIntensity * 0.85,
      beamOpacity: 0.145,
      perimeterOpacity: 0.085,
      exposure: 0.96,
      duration: 1.15,
      ease: "sine.inOut",
    });

    // PHASE 3 — Final Focus: Settles smoothly onto Scene 1 Front Fairing target
    tl.to(this.introProxy, {
      spotX: finalScene.spotPos[0],
      spotY: finalScene.spotPos[1],
      spotZ: finalScene.spotPos[2],
      targetX: finalScene.spotTarget[0],
      targetY: finalScene.spotTarget[1],
      targetZ: finalScene.spotTarget[2],
      spotIntensity: finalScene.spotIntensity,
      spotAngle: finalScene.spotAngle,
      spotPenumbra: finalScene.spotPenumbra,
      fillIntensity: finalScene.fillIntensity,
      rimIntensity: finalScene.rimIntensity,
      hemiIntensity: finalScene.hemiIntensity,
      beamOpacity: finalScene.beamOpacity,
      perimeterOpacity: 0.085,
      exposure: finalScene.exposure,
      duration: 0.9,
      ease: "power2.out",
    });

    this.introTimeline = tl;
  }

  private applyIntroProxy() {
    const p = this.introProxy;
    this.currentState = {
      spotPos: [p.spotX, p.spotY, p.spotZ],
      spotTarget: [p.targetX, p.targetY, p.targetZ],
      spotIntensity: p.spotIntensity,
      spotAngle: p.spotAngle,
      spotPenumbra: p.spotPenumbra,
      fillIntensity: p.fillIntensity,
      rimIntensity: p.rimIntensity,
      hemiIntensity: p.hemiIntensity,
      beamOpacity: p.beamOpacity,
      exposure: p.exposure,
    };
    this.applyState(this.currentState, p.perimeterOpacity);
  }

  /**
   * Synchronizes the studio spotlight smoothly with GSAP ScrollTrigger progress [0..1].
   * Gracefully hands off from the intro unveiling sequence if the user scrolls early.
   */
  public setScrollProgress(progress: number) {
    if (this.introActive && progress > 0.025) {
      this.introActive = false;
      if (this.introTimeline) {
        this.introTimeline.kill();
        this.introTimeline = null;
      }
    }
    this.targetState = sampleLightingKeyframe(this.keyframes, progress);
  }

  /**
   * Called once per animation frame inside the existing WebGL RAF loop.
   * Performs silky damped interpolation with zero React re-renders.
   */
  public update() {
    if (this.introActive) return;

    const k = 0.11;
    const cur = this.currentState;
    const dst = this.targetState;

    cur.spotPos[0] += (dst.spotPos[0] - cur.spotPos[0]) * k;
    cur.spotPos[1] += (dst.spotPos[1] - cur.spotPos[1]) * k;
    cur.spotPos[2] += (dst.spotPos[2] - cur.spotPos[2]) * k;

    cur.spotTarget[0] += (dst.spotTarget[0] - cur.spotTarget[0]) * k;
    cur.spotTarget[1] += (dst.spotTarget[1] - cur.spotTarget[1]) * k;
    cur.spotTarget[2] += (dst.spotTarget[2] - cur.spotTarget[2]) * k;

    cur.spotIntensity += (dst.spotIntensity - cur.spotIntensity) * k;
    cur.spotAngle += (dst.spotAngle - cur.spotAngle) * k;
    cur.spotPenumbra += (dst.spotPenumbra - cur.spotPenumbra) * k;
    cur.fillIntensity += (dst.fillIntensity - cur.fillIntensity) * k;
    cur.rimIntensity += (dst.rimIntensity - cur.rimIntensity) * k;
    cur.hemiIntensity += (dst.hemiIntensity - cur.hemiIntensity) * k;
    cur.beamOpacity += (dst.beamOpacity - cur.beamOpacity) * k;
    cur.exposure += (dst.exposure - cur.exposure) * k;

    this.applyState(cur, this.enableVolumetrics ? 0.085 : 0);
  }

  private applyState(state: LightingKeyframe, perimeterOpacity: number) {
    this.heroSpot.position.set(...state.spotPos);
    this.heroSpot.target.position.set(...state.spotTarget);
    this.heroSpot.target.updateMatrixWorld();
    this.heroSpot.intensity = state.spotIntensity;
    this.heroSpot.angle = state.spotAngle;
    this.heroSpot.penumbra = state.spotPenumbra;

    this.fillLight.intensity = state.fillIntensity;
    this.rimLight.intensity = state.rimIntensity;
    this.hemiLight.intensity = state.hemiIntensity;
    this.renderer.toneMappingExposure = state.exposure;

    // Synchronize the atmospheric volumetric cone orientation cleanly behind/around the target
    if (this.heroBeamMesh && this.heroBeamMat) {
      this.heroBeamMesh.position.set(...state.spotPos);
      this.heroBeamMesh.lookAt(...state.spotTarget);
      const scaleSpread = Math.tan(state.spotAngle) / Math.tan(0.44);
      this.heroBeamMesh.scale.set(scaleSpread, scaleSpread, 1);
      this.heroBeamMat.uniforms.uOpacity.value = state.beamOpacity;
    }

    if (this.perimeterBeamMats.length > 0) {
      for (const mat of this.perimeterBeamMats) {
        mat.uniforms.uOpacity.value = perimeterOpacity;
      }
    }
  }

  public dispose() {
    if (this.introTimeline) {
      this.introTimeline.kill();
      this.introTimeline = null;
    }

    this.scene.remove(this.hemiLight);
    this.scene.remove(this.heroSpot);
    this.scene.remove(this.heroSpot.target);
    this.scene.remove(this.fillLight);
    this.scene.remove(this.rimLight);
    this.scene.remove(this.redAccentLight);
    this.scene.remove(this.redAccentLight.target);

    if (this.volumetricGroup) {
      this.scene.remove(this.volumetricGroup);
      this.volumetricGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      this.volumetricGroup = null;
    }
    this.perimeterBeamMats = [];
  }
}
