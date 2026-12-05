export type CameraPresetId =
  | "front34"
  | "front"
  | "side"
  | "rear34"
  | "rear"
  | "closeup";

export interface CameraKeyframe {
  /** Horizontal orbit angle in degrees (0 = dead front, 90 = right side, 180 = dead rear) */
  azimuthDeg: number;
  /** Vertical elevation angle in degrees above horizon */
  elevationDeg: number;
  /** Distance from lookAt target in world units (bike length normalized to 2.42 units) */
  radius: number;
  /** LookAt target offset in world units */
  target: [number, number, number];
  /** Vertical field of view */
  fov: number;
  /** Key studio softbox light intensity */
  keyLightIntensity: number;
  /** Subtle racing-red rim light intensity */
  redRimIntensity: number;
  /** Renderer exposure */
  exposure: number;
}

export const CAMERA_PRESETS: Record<
  CameraPresetId,
  { label: string; frame: CameraKeyframe }
> = {
  front34: {
    label: "Front 3/4",
    frame: {
      azimuthDeg: 44,
      elevationDeg: 14.5,
      radius: 4.75,
      target: [0, 0.44, 0],
      fov: 34,
      keyLightIntensity: 2.45,
      redRimIntensity: 0.9,
      exposure: 1.14,
    },
  },
  front: {
    label: "Front",
    frame: {
      azimuthDeg: 6,
      elevationDeg: 11,
      radius: 4.1,
      target: [0, 0.52, 0.25],
      fov: 33,
      keyLightIntensity: 2.55,
      redRimIntensity: 1.15,
      exposure: 1.16,
    },
  },
  side: {
    label: "Side",
    frame: {
      azimuthDeg: 90,
      elevationDeg: 10,
      radius: 4.55,
      target: [0, 0.46, 0],
      fov: 33,
      keyLightIntensity: 2.5,
      redRimIntensity: 0.85,
      exposure: 1.15,
    },
  },
  rear34: {
    label: "Rear 3/4",
    frame: {
      azimuthDeg: 138,
      elevationDeg: 13.5,
      radius: 4.65,
      target: [0, 0.45, -0.1],
      fov: 34,
      keyLightIntensity: 2.35,
      redRimIntensity: 1.2,
      exposure: 1.14,
    },
  },
  rear: {
    label: "Rear",
    frame: {
      azimuthDeg: 178,
      elevationDeg: 12,
      radius: 4.25,
      target: [0, 0.5, -0.2],
      fov: 33,
      keyLightIntensity: 2.35,
      redRimIntensity: 1.25,
      exposure: 1.14,
    },
  },
  closeup: {
    label: "Details",
    frame: {
      azimuthDeg: 64,
      elevationDeg: 6,
      radius: 2.75,
      target: [0.04, 0.46, 0.26],
      fov: 30,
      keyLightIntensity: 2.7,
      redRimIntensity: 1.3,
      exposure: 1.18,
    },
  },
};

/**
 * 6 Scroll-synchronized cinematic keyframes:
 * Opening Hero frames the Hayabusa ~20% smaller with 100% of the circular metallic plinth visible,
 * then smoothly orbits through Front Design, Side Profile, Engineering Details, Rear 3/4, and Finale.
 */
export const SCROLL_SCENE_KEYFRAMES: CameraKeyframe[] = [
  // SCENE 01 — THE ICONIC SILHOUETTE (Balanced right-side hero, full plinth visible)
  {
    azimuthDeg: 44,
    elevationDeg: 14.5,
    radius: 4.75,
    target: [0, 0.44, 0],
    fov: 34,
    keyLightIntensity: 2.45,
    redRimIntensity: 0.9,
    exposure: 1.14,
  },
  // SCENE 02 — THE FRONT DESIGN (Moves smoothly toward front headlight & aero)
  {
    azimuthDeg: 10,
    elevationDeg: 10,
    radius: 3.85,
    target: [0, 0.54, 0.34],
    fov: 32,
    keyLightIntensity: 2.6,
    redRimIntensity: 1.2,
    exposure: 1.16,
  },
  // SCENE 03 — THE SIDE PROFILE (Complete motorcycle silhouette & plinth)
  {
    azimuthDeg: 90,
    elevationDeg: 10,
    radius: 4.5,
    target: [0, 0.46, 0],
    fov: 32,
    keyLightIntensity: 2.5,
    redRimIntensity: 0.85,
    exposure: 1.15,
  },
  // SCENE 04 — ENGINEERING DETAILS (Closer view of engine, brakes, exhaust, wheels)
  {
    azimuthDeg: 66,
    elevationDeg: 6,
    radius: 2.8,
    target: [0.04, 0.45, 0.22],
    fov: 30,
    keyLightIntensity: 2.75,
    redRimIntensity: 1.3,
    exposure: 1.18,
  },
  // SCENE 05 — REAR THREE-QUARTER VIEW (Rear bodywork, tail, rear tyre, dual exhausts)
  {
    azimuthDeg: 138,
    elevationDeg: 13.5,
    radius: 4.55,
    target: [0, 0.46, -0.12],
    fov: 34,
    keyLightIntensity: 2.4,
    redRimIntensity: 1.25,
    exposure: 1.14,
  },
  // SCENE 06 — FINAL CINEMATIC VIEW (Elevated three-quarter full-stage finale)
  {
    azimuthDeg: 36,
    elevationDeg: 16.5,
    radius: 4.95,
    target: [0, 0.44, 0],
    fov: 34,
    keyLightIntensity: 3.0,
    redRimIntensity: 1.0,
    exposure: 1.22,
  },
];

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped);
}

export function sampleScrollKeyframe(progress: number): CameraKeyframe {
  const clamped = Math.max(0, Math.min(1, progress));
  const lastIdx = SCROLL_SCENE_KEYFRAMES.length - 1;
  const scaled = clamped * lastIdx;
  const idxA = Math.min(lastIdx, Math.floor(scaled));
  const idxB = Math.min(lastIdx, idxA + 1);
  const localT = smoothstep(scaled - idxA);

  const a = SCROLL_SCENE_KEYFRAMES[idxA];
  const b = SCROLL_SCENE_KEYFRAMES[idxB];

  return {
    azimuthDeg: lerp(a.azimuthDeg, b.azimuthDeg, localT),
    elevationDeg: lerp(a.elevationDeg, b.elevationDeg, localT),
    radius: lerp(a.radius, b.radius, localT),
    target: [
      lerp(a.target[0], b.target[0], localT),
      lerp(a.target[1], b.target[1], localT),
      lerp(a.target[2], b.target[2], localT),
    ],
    fov: lerp(a.fov, b.fov, localT),
    keyLightIntensity: lerp(a.keyLightIntensity, b.keyLightIntensity, localT),
    redRimIntensity: lerp(a.redRimIntensity, b.redRimIntensity, localT),
    exposure: lerp(a.exposure, b.exposure, localT),
  };
}

export function sphericalToCartesian(
  azimuthDeg: number,
  elevationDeg: number,
  radius: number,
  target: [number, number, number]
): [number, number, number] {
  const az = (azimuthDeg * Math.PI) / 180;
  const el = (elevationDeg * Math.PI) / 180;
  const horizontal = radius * Math.cos(el);
  return [
    target[0] + horizontal * Math.sin(az),
    target[1] + radius * Math.sin(el),
    target[2] + horizontal * Math.cos(az),
  ];
}
