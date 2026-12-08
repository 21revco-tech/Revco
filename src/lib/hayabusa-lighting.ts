import * as THREE from "three";
import gsap from "gsap";
import { lerp, smoothstep } from "@/lib/hayabusa-camera";
import type { StudioFloorController } from "@/lib/three-studio";

export interface ComponentTargets {
  frontFairing: [number, number, number];
  windscreen: [number, number, number];
  fuelTank: [number, number, number];
  engine: [number, number, number];
  exhaustRear: [number, number, number];
  completeBike: [number, number, number];
}

export interface LightingKeyframe {
  spotPos: [number, number, number];
  spotTarget: [number, number, number];
  spotIntensity: number;
  spotAngle: number;
  spotPenumbra: number;
  fillIntensity: number;
  rimIntensity: number;
  hemiIntensity: number;
  beamOpacity: number;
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

function buildScrollLightingKeyframes(t: ComponentTargets): LightingKeyframe[] {
  return [
    // SCENE 1 — HERO THREE-QUARTER SHOWROOM VIEW (Matches reference image composition)
    {
      spotPos: [1.85, 3.85, 2.35],
      spotTarget: t.completeBike,
      spotIntensity: 11.8,
      spotAngle: 0.48,
      spotPenumbra: 0.82,
      fillIntensity: 0.58,
      rimIntensity: 1.08,
      hemiIntensity: 0.36,
      beamOpacity: 0.13,
      exposure: 0.98,
    },
    // SCENE 2 — FRONT VIEW (Focuses on headlight & front fairing)
    {
      spotPos: [1.25, 3.85, 2.55],
      spotTarget: t.frontFairing,
      spotIntensity: 12.2,
      spotAngle: 0.4,
      spotPenumbra: 0.76,
      fillIntensity: 0.56,
      rimIntensity: 1.05,
      hemiIntensity: 0.34,
      beamOpacity: 0.14,
      exposure: 0.99,
    },
    // SCENE 3 — SIDE VIEW (Tracks fuel tank & side fairing)
    {
      spotPos: [3.25, 3.55, 0.75],
      spotTarget: t.fuelTank,
      spotIntensity: 11.8,
      spotAngle: 0.46,
      spotPenumbra: 0.8,
      fillIntensity: 0.62,
      rimIntensity: 0.95,
      hemiIntensity: 0.38,
      beamOpacity: 0.12,
      exposure: 0.98,
    },
    // SCENE 4 — ENGINE & MECHANICAL VIEW (Focused beam on engine & chassis)
    {
      spotPos: [2.75, 2.45, 1.35],
      spotTarget: t.engine,
      spotIntensity: 12.8,
      spotAngle: 0.34,
      spotPenumbra: 0.72,
      fillIntensity: 0.52,
      rimIntensity: 1.05,
      hemiIntensity: 0.34,
      beamOpacity: 0.13,
      exposure: 0.99,
    },
    // SCENE 5 — REAR & EXHAUST VIEW (Orbits toward rear bodywork & dual exhaust)
    {
      spotPos: [2.55, 3.25, -2.45],
      spotTarget: t.exhaustRear,
      spotIntensity: 12.2,
      spotAngle: 0.43,
      spotPenumbra: 0.78,
      fillIntensity: 0.58,
      rimIntensity: 1.08,
      hemiIntensity: 0.36,
      beamOpacity: 0.13,
      exposure: 0.98,
    },
    // SCENE 6 — FINAL THREE-QUARTER SHOWROOM FINALE
    {
      spotPos: [2.35, 4.1, 2.55],
      spotTarget: t.completeBike,
      spotIntensity: 12.8,
      spotAngle: 0.54,
      spotPenumbra: 0.86,
      fillIntensity: 0.68,
      rimIntensity: 1.12,
      hemiIntensity: 0.42,
      beamOpacity: 0.14,
      exposure: 1.0,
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

function createVolumetricBeamMaterial(initialOpacity = 0): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xf2f5fb) },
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
        float fresnel = pow(abs(dot(normalize(vNormalWorld), viewDir)), 2.05);
        float along = smoothstep(0.0, 0.58, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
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

function createShowroomHazeTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size * 0.5,
      size * 0.5,
      size * 0.04,
      size * 0.5,
      size * 0.5,
      size * 0.5
    );
    grad.addColorStop(0.0, "rgba(232, 236, 244, 0.48)");
    grad.addColorStop(0.35, "rgba(215, 220, 230, 0.22)");
    grad.addColorStop(0.7, "rgba(180, 186, 198, 0.06)");
    grad.addColorStop(1.0, "rgba(180, 186, 198, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

interface PerimeterFixture {
  lensMat: THREE.MeshBasicMaterial;
  beamMat: THREE.ShaderMaterial;
  spotLight?: THREE.SpotLight;
  maxSpotIntensity: number;
}

interface HazeWisp {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  basePos: [number, number, number];
  baseOpacity: number;
  speed: number;
  phase: number;
  ampX: number;
  ampY: number;
}

/**
 * REVCO 3D Showroom Lighting Controller:
 * - Starts completely dark (subtle motorcycle silhouette only, all LED rings & spotlights OFF)
 * - Orchestrates the 5-Phase GSAP Cinematic Unveiling Sequence once the GLB + first frame are ready
 * - Uses genuine Three.js SpotLights, DirectionalLights, HemisphereLight, and red belly-pan bounce
 * - Smoothly hands off to scroll-synchronized lighting across all 6 camera angles
 */
export class HayabusaLightingController {
  private scene: THREE.Scene;
  private renderer: THREE.WebGLRenderer;
  private floorController: StudioFloorController;
  private enableVolumetrics: boolean;
  private isMobile: boolean;
  private reducedMotion: boolean;

  private hemiLight: THREE.HemisphereLight;
  private heroSpot: THREE.SpotLight;
  private fillLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private redUnderLight: THREE.PointLight;

  private keyframes: LightingKeyframe[];
  private currentState: LightingKeyframe;
  private targetState: LightingKeyframe;

  private volumetricGroup: THREE.Group | null = null;
  private heroBeamMesh: THREE.Mesh | null = null;
  private heroBeamMat: THREE.ShaderMaterial | null = null;
  private perimeterFixtures: PerimeterFixture[] = [];

  private hazeGroup: THREE.Group | null = null;
  private hazeTexture: THREE.CanvasTexture | null = null;
  private hazeWisps: HazeWisp[] = [];
  private hazeTime = 0;

  private introActive = false;
  private introPlayed = false;
  private introTimeline: gsap.core.Timeline | null = null;

  private introProxy = {
    spotX: -0.55,
    spotY: 0.25,
    spotZ: -2.15,
    targetX: 0.05,
    targetY: 3.4,
    targetZ: -2.25,
    spotIntensity: 0,
    spotAngle: 0.36,
    spotPenumbra: 0.84,
    fillIntensity: 0,
    rimIntensity: 0,
    hemiIntensity: 0.075,
    envIntensity: 0.16,
    beamOpacity: 0,
    redRingsLevel: 0,
    hazeLevel: 0,
    exposure: 0.82,
    spot0: 0,
    spot1: 0,
    spot2: 0,
    spot3: 0,
    spot4: 0,
    spot5: 0,
  };

  constructor(
    scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    floorController: StudioFloorController,
    options: { isMobile: boolean; reducedMotion: boolean }
  ) {
    this.scene = scene;
    this.renderer = renderer;
    this.floorController = floorController;
    this.isMobile = options.isMobile;
    this.enableVolumetrics = !options.reducedMotion;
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

    // 1. Hemisphere ambient light (starts dark so bike silhouette stays subtly recognizable)
    this.hemiLight = new THREE.HemisphereLight(0xe6eaf2, 0x16161a, 0.075);
    this.scene.add(this.hemiLight);

    // 2. Primary Studio SpotLight (soft shadows, realistic falloff)
    this.heroSpot = new THREE.SpotLight(0xf6f8fc, 0, 16, initial.spotAngle, initial.spotPenumbra, 1.35);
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

    // 3. Soft Fill DirectionalLight
    this.fillLight = new THREE.DirectionalLight(0xeaf0f8, 0);
    this.fillLight.position.set(-2.8, 3.2, 3.4);
    this.scene.add(this.fillLight);

    // 4. Cool-White Silver Rim DirectionalLight (carves silhouette from dark background)
    this.rimLight = new THREE.DirectionalLight(0xeef3ff, 0);
    this.rimLight.position.set(-3.8, 3.5, -4.0);
    this.scene.add(this.rimLight);

    // 5. Realistic Crimson Red Under-Bike Bounce Light (belly pan, lower fairing, exhaust pipe)
    this.redUnderLight = new THREE.PointLight(0xe31837, 0, 1.55, 2.0);
    this.redUnderLight.position.set(0.05, 0.08, 0.05);
    this.scene.add(this.redUnderLight);

    this.setupSixSpotlightsAndBeams();
    if (!this.reducedMotion) {
      this.setupAtmosphericHaze();
    }

    if (this.reducedMotion) {
      this.setSettledStaticState();
    } else {
      this.applyIntroProxy();
    }
  }

  private setupSixSpotlightsAndBeams() {
    this.volumetricGroup = new THREE.Group();

    // Primary overhead studio beam cone
    const coneLength = 5.4;
    const coneRadius = 1.36;
    const coneGeo = new THREE.ConeGeometry(coneRadius, coneLength, 40, 1, true);
    coneGeo.translate(0, -coneLength / 2, 0);
    coneGeo.rotateX(-Math.PI / 2);

    this.heroBeamMat = createVolumetricBeamMaterial(0);
    this.heroBeamMesh = new THREE.Mesh(coneGeo, this.heroBeamMat);
    this.heroBeamMesh.renderOrder = 2;
    this.volumetricGroup.add(this.heroBeamMesh);

    // 6 small cylindrical showroom spotlight fixtures arranged evenly (60° apart) around perimeter
    const housingGeo = new THREE.CylinderGeometry(0.032, 0.044, 0.078, 16);
    const housingMat = new THREE.MeshStandardMaterial({
      color: 0x151518,
      metalness: 0.78,
      roughness: 0.32,
    });
    const lensGeo = new THREE.CircleGeometry(0.027, 16);

    const upBeamLen = 2.55;
    const upBeamGeo = new THREE.ConeGeometry(0.37, upBeamLen, 28, 1, true);
    upBeamGeo.translate(0, -upBeamLen / 2, 0);
    upBeamGeo.rotateX(-Math.PI / 2);

    // Even 60-degree spacing around the stepped circular platform
    const fixtureSpecs: Array<{
      deg: number;
      target: [number, number, number];
      attachSpot: boolean;
      maxSpot: number;
    }> = [
      { deg: 25, target: [0.0, 0.56, 0.75], attachSpot: true, maxSpot: 2.8 }, // Front-right -> Front fairing/wheel
      { deg: 85, target: [0.1, 0.78, 0.15], attachSpot: true, maxSpot: 2.6 }, // Right side -> Tank & side fairing
      { deg: 145, target: [0.05, 0.52, -0.65], attachSpot: false, maxSpot: 0 }, // Rear-right -> Exhaust/tail
      { deg: -155, target: [-0.05, 0.56, -0.55], attachSpot: true, maxSpot: 2.5 }, // Rear-left -> Rear/rim
      { deg: -95, target: [-0.08, 0.65, 0.08], attachSpot: false, maxSpot: 0 }, // Left side -> Engine/tank
      { deg: -35, target: [-0.04, 0.72, 0.68], attachSpot: false, maxSpot: 0 }, // Front-left -> Headlight/windscreen
    ];

    const plinthEdgeR = 1.615;

    fixtureSpecs.forEach((spec) => {
      const rad = (spec.deg * Math.PI) / 180;
      const hx = Math.sin(rad) * plinthEdgeR;
      const hz = Math.cos(rad) * plinthEdgeR;

      const fixture = new THREE.Group();
      fixture.position.set(hx, -0.036, hz);

      const body = new THREE.Mesh(housingGeo, housingMat);
      body.position.y = 0.039;
      fixture.add(body);

      const lensMat = new THREE.MeshBasicMaterial({ color: 0x16171a });
      const lens = new THREE.Mesh(lensGeo, lensMat);
      lens.rotation.x = -Math.PI / 2;
      lens.position.y = 0.079;
      fixture.add(lens);

      const beamMat = createVolumetricBeamMaterial(0);
      const beam = new THREE.Mesh(upBeamGeo, beamMat);
      beam.position.set(0, 0.076, 0);
      beam.renderOrder = 1;
      fixture.add(beam);

      fixture.updateMatrixWorld(true);
      beam.lookAt(spec.target[0] * 0.45 + hx * 0.42, 2.55, spec.target[2] * 0.45 + hz * 0.42);

      let spotLight: THREE.SpotLight | undefined;
      if (spec.attachSpot) {
        spotLight = new THREE.SpotLight(0xeef3ff, 0, 5.2, 0.42, 0.85, 1.5);
        spotLight.position.set(hx, 0.06, hz);
        spotLight.target.position.set(...spec.target);
        this.scene.add(spotLight);
        this.scene.add(spotLight.target);
      }

      this.perimeterFixtures.push({
        lensMat,
        beamMat,
        spotLight,
        maxSpotIntensity: spec.maxSpot,
      });

      this.volumetricGroup!.add(fixture);
    });

    this.scene.add(this.volumetricGroup);
  }

  private setupAtmosphericHaze() {
    this.hazeGroup = new THREE.Group();
    this.hazeTexture = createShowroomHazeTexture();

    const wispSpecs: Array<{
      pos: [number, number, number];
      scale: [number, number];
      opacity: number;
      speed: number;
      ampX: number;
      ampY: number;
    }> = this.isMobile
      ? [
          { pos: [0.2, 1.85, -1.6], scale: [3.2, 1.9], opacity: 0.065, speed: 0.28, ampX: 0.14, ampY: 0.05 },
          { pos: [-0.8, 1.55, -1.2], scale: [2.6, 1.6], opacity: 0.055, speed: 0.22, ampX: 0.12, ampY: 0.04 },
          { pos: [0.9, 1.35, -0.9], scale: [2.4, 1.5], opacity: 0.05, speed: 0.25, ampX: 0.12, ampY: 0.04 },
        ]
      : [
          { pos: [0.15, 2.05, -1.75], scale: [3.8, 2.2], opacity: 0.075, speed: 0.26, ampX: 0.18, ampY: 0.06 },
          { pos: [-0.85, 1.75, -1.45], scale: [3.0, 1.8], opacity: 0.065, speed: 0.22, ampX: 0.16, ampY: 0.05 },
          { pos: [1.05, 1.65, -1.25], scale: [2.8, 1.7], opacity: 0.06, speed: 0.24, ampX: 0.14, ampY: 0.05 },
          { pos: [0.0, 1.35, -0.65], scale: [2.4, 1.35], opacity: 0.048, speed: 0.19, ampX: 0.15, ampY: 0.04 },
          { pos: [0.55, 1.15, 0.35], scale: [2.0, 1.1], opacity: 0.036, speed: 0.21, ampX: 0.12, ampY: 0.03 },
          { pos: [-0.45, 1.05, -0.85], scale: [2.2, 1.2], opacity: 0.045, speed: 0.23, ampX: 0.14, ampY: 0.04 },
          { pos: [0.25, 2.45, -2.1], scale: [4.2, 2.1], opacity: 0.065, speed: 0.17, ampX: 0.2, ampY: 0.05 },
        ];

    const planeGeo = new THREE.PlaneGeometry(1, 1);

    wispSpecs.forEach((spec, idx) => {
      const mat = new THREE.MeshBasicMaterial({
        map: this.hazeTexture,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.NormalBlending,
      });
      const mesh = new THREE.Mesh(planeGeo, mat);
      mesh.position.set(...spec.pos);
      mesh.scale.set(spec.scale[0], spec.scale[1], 1);
      mesh.renderOrder = 3;
      this.hazeGroup!.add(mesh);

      this.hazeWisps.push({
        mesh,
        mat,
        basePos: [...spec.pos],
        baseOpacity: spec.opacity,
        speed: spec.speed,
        phase: idx * 1.15,
        ampX: spec.ampX,
        ampY: spec.ampY,
      });
    });

    this.scene.add(this.hazeGroup);
  }

  /**
   * Binds extracted world-space Hayabusa component positions without immediately starting
   * the lights — keeps the dark showroom state intact until first frame is confirmed ready.
   */
  public bindMotorcycle(modelRoot: THREE.Object3D) {
    const targets = extractHayabusaComponentTargets(modelRoot);
    this.keyframes = buildScrollLightingKeyframes(targets);

    const scene0 = this.keyframes[0];
    this.targetState = {
      ...scene0,
      spotPos: [...scene0.spotPos],
      spotTarget: [...scene0.spotTarget],
    };

    if (this.reducedMotion) {
      this.setSettledStaticState();
    }
  }

  /**
   * Starts the 5-Phase GSAP Cinematic Unveiling Sequence once per page load
   * after the Hayabusa GLB, textures, platform, camera, and first frame are ready.
   */
  public startUnveilingSequence() {
    if (this.reducedMotion || this.introPlayed) return;
    this.introPlayed = true;
    this.playUnveilingSequence();
  }

  private setSettledStaticState() {
    this.introActive = false;
    this.introPlayed = true;
    const scene0 = this.keyframes[0];
    this.currentState = {
      ...scene0,
      spotPos: [...scene0.spotPos],
      spotTarget: [...scene0.spotTarget],
    };
    this.scene.environmentIntensity = 0.92;
    this.floorController.setRedRingsLevel(1);
    this.redUnderLight.intensity = 0.8;
    this.setPerimeterFixtureLevels([1, 1, 1, 1, 1, 1], 0.085);
    this.setHazeLevel(0.85);
    this.applyState(this.currentState);
  }

  /**
   * 5-Phase Cinematic Lighting Activation Sequence (~6.4s total, zero audio):
   * Phase 01 (0.0s–1.0s): First white studio light rises upward from dark background
   * Phase 02 (1.0s–2.7s): Six floor spotlight fixtures turn on sequentially around perimeter
   * Phase 03 (2.6s–3.45s): Dual concentric red LED rings power on with floor & under-bike bounce
   * Phase 04 (3.3s–5.0s): Main Hayabusa white studio illumination + crisp silver rim light reveal
   * Phase 05 (4.9s–6.2s): Thin atmospheric showroom haze & final settlement
   */
  private playUnveilingSequence() {
    if (this.introTimeline) this.introTimeline.kill();
    this.introActive = true;

    const finalScene = this.keyframes[0];

    this.introProxy = {
      spotX: -0.55,
      spotY: 0.25,
      spotZ: -2.15,
      targetX: 0.05,
      targetY: 3.4,
      targetZ: -2.25,
      spotIntensity: 0,
      spotAngle: 0.36,
      spotPenumbra: 0.84,
      fillIntensity: 0,
      rimIntensity: 0,
      hemiIntensity: 0.075,
      envIntensity: 0.16,
      beamOpacity: 0,
      redRingsLevel: 0,
      hazeLevel: 0,
      exposure: 0.82,
      spot0: 0,
      spot1: 0,
      spot2: 0,
      spot3: 0,
      spot4: 0,
      spot5: 0,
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

    // PHASE 01 — THE FIRST LIGHT (0.95s): Background white studio light travels slowly upward
    tl.to(this.introProxy, {
      spotY: 2.35,
      targetY: 4.15,
      spotIntensity: 3.4,
      beamOpacity: 0.145,
      hemiIntensity: 0.11,
      exposure: 0.86,
      duration: 0.95,
      ease: "power2.out",
    });

    // PHASE 02 — SIX SPOTLIGHT REVEAL (~1.7s): Sequential activation around circular perimeter
    const spotKeys = ["spot0", "spot1", "spot2", "spot3", "spot4", "spot5"] as const;
    spotKeys.forEach((key, idx) => {
      tl.to(
        this.introProxy,
        {
          [key]: 1,
          duration: 0.55,
          ease: "power2.out",
        },
        0.95 + idx * 0.22
      );
    });

    // PHASE 03 — DUAL RED LED RINGS (0.85s): Concentric red rings power on + red floor & under-bike bounce
    tl.to(
      this.introProxy,
      {
        redRingsLevel: 1,
        duration: 0.85,
        ease: "power2.inOut",
      },
      2.55
    );

    // PHASE 04 — MAIN HAYABUSA REVEAL (1.65s): Studio light + cool-white rim reveal the full bike
    tl.to(
      this.introProxy,
      {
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
        envIntensity: 0.92,
        beamOpacity: finalScene.beamOpacity,
        exposure: finalScene.exposure,
        duration: 1.65,
        ease: "power3.inOut",
      },
      3.35
    );

    // PHASE 05 — ATMOSPHERIC SMOKE & FINAL SETTLEMENT (1.2s): Thin showroom haze fades in
    tl.to(
      this.introProxy,
      {
        hazeLevel: 1,
        duration: 1.2,
        ease: "power1.out",
      },
      4.9
    );

    this.introTimeline = tl;
  }

  private setPerimeterFixtureLevels(levels: number[], maxBeamOpacity: number) {
    const offLens = new THREE.Color(0x16171a);
    const onLens = new THREE.Color(0xf4f7ff);

    this.perimeterFixtures.forEach((fix, idx) => {
      const lv = Math.max(0, Math.min(1, levels[idx] ?? 0));
      fix.lensMat.color.copy(offLens).lerp(onLens, lv);
      fix.beamMat.uniforms.uOpacity.value = this.enableVolumetrics ? maxBeamOpacity * lv : 0;
      if (fix.spotLight) {
        fix.spotLight.intensity = fix.maxSpotIntensity * lv;
      }
    });
  }

  private setHazeLevel(level: number) {
    const lv = Math.max(0, Math.min(1, level));
    for (const wisp of this.hazeWisps) {
      wisp.mat.opacity = wisp.baseOpacity * lv;
    }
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

    this.scene.environmentIntensity = p.envIntensity;
    this.floorController.setRedRingsLevel(p.redRingsLevel);
    this.redUnderLight.intensity = 0.8 * p.redRingsLevel;

    const beamBase = this.isMobile ? 0.055 : 0.095;
    this.setPerimeterFixtureLevels(
      [p.spot0, p.spot1, p.spot2, p.spot3, p.spot4, p.spot5],
      beamBase
    );
    this.setHazeLevel(p.hazeLevel);
    this.applyState(this.currentState);
  }

  /**
   * Synchronizes studio lighting smoothly with GSAP ScrollTrigger progress [0..1].
   * Gracefully finishes/hands off if the visitor scrolls early before the intro ends.
   */
  public setScrollProgress(progress: number) {
    if (this.introActive && progress > 0.025) {
      this.introActive = false;
      if (this.introTimeline) {
        this.introTimeline.kill();
        this.introTimeline = null;
      }
      this.scene.environmentIntensity = 0.92;
      this.floorController.setRedRingsLevel(1);
      this.redUnderLight.intensity = 0.8;
      this.setPerimeterFixtureLevels([1, 1, 1, 1, 1, 1], this.isMobile ? 0.055 : 0.095);
      this.setHazeLevel(1);
    }
    this.targetState = sampleLightingKeyframe(this.keyframes, progress);
  }

  /**
   * Called once per animation frame inside the existing WebGL RAF loop.
   */
  public update(camera?: THREE.Camera) {
    this.hazeTime += 0.016;
    if (camera && this.hazeWisps.length > 0) {
      for (const w of this.hazeWisps) {
        w.mesh.position.x = w.basePos[0] + Math.sin(this.hazeTime * w.speed + w.phase) * w.ampX;
        w.mesh.position.y = w.basePos[1] + Math.cos(this.hazeTime * w.speed * 0.8 + w.phase) * w.ampY;
        w.mesh.quaternion.copy(camera.quaternion);
      }
    }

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

    this.applyState(cur);
  }

  private applyState(state: LightingKeyframe) {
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

    if (this.heroBeamMesh && this.heroBeamMat) {
      this.heroBeamMesh.position.set(...state.spotPos);
      this.heroBeamMesh.lookAt(...state.spotTarget);
      const scaleSpread = Math.tan(state.spotAngle) / Math.tan(0.44);
      this.heroBeamMesh.scale.set(scaleSpread, scaleSpread, 1);
      this.heroBeamMat.uniforms.uOpacity.value = this.enableVolumetrics ? state.beamOpacity : 0;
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
    this.scene.remove(this.redUnderLight);

    for (const fix of this.perimeterFixtures) {
      if (fix.spotLight) {
        this.scene.remove(fix.spotLight);
        this.scene.remove(fix.spotLight.target);
      }
    }
    this.perimeterFixtures = [];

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

    if (this.hazeGroup) {
      this.scene.remove(this.hazeGroup);
      this.hazeGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      this.hazeGroup = null;
    }
    if (this.hazeTexture) {
      this.hazeTexture.dispose();
      this.hazeTexture = null;
    }
    this.hazeWisps = [];
  }
}
