import * as THREE from "three";

export interface StudioFloorController {
  floorGroup: THREE.Group;
  /** Sets the illumination level [0..1] for both concentric red LED rings and floor bounce */
  setRedRingsLevel: (level: number) => void;
}

/**
 * Generates a metallic-graphite luxury automotive softbox studio PMREM environment texture.
 * Tuned for REVCO's metallic grey (#A5A5A5), deep graphite (#1C1C1C), black (#111111),
 * white (#FFFFFF), and subtle Racing Red (#E31837) visual identity.
 */
export function createRevcoStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x222226);

  const roomGeo = new THREE.BoxGeometry(26, 14, 26);
  const roomMat = new THREE.MeshBasicMaterial({
    color: 0x26262a,
    side: THREE.BackSide,
  });
  const room = new THREE.Mesh(roomGeo, roomMat);
  room.position.y = 5;
  envScene.add(room);

  const addSoftbox = (
    width: number,
    height: number,
    color: number,
    intensity: number,
    position: [number, number, number],
    lookAt: [number, number, number] = [0, 0.75, 0]
  ) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
    mesh.position.set(...position);
    mesh.lookAt(...lookAt);
    envScene.add(mesh);
  };

  // Restrained studio softbox panels so reflections stay realistic and never blow out or glow
  addSoftbox(12.5, 1.35, 0xffffff, 2.75, [0, 7.6, 0.5]);
  addSoftbox(10.0, 1.0, 0xd4d6dc, 1.55, [0, 7.3, -3.4]);
  addSoftbox(8.0, 4.4, 0xb0b2b8, 1.35, [8.6, 2.8, 2.2]);
  addSoftbox(7.0, 4.0, 0x989aa0, 1.1, [-8.4, 2.6, 1.8]);
  addSoftbox(5.5, 1.8, 0xe8eaef, 1.35, [1.8, 2.5, 8.6]);
  addSoftbox(6.0, 2.0, 0xc8cad0, 1.45, [-1.4, 3.1, -8.5]);
  addSoftbox(4.2, 0.35, 0xe31837, 1.15, [5.8, 0.52, -5.8]);

  const rt = pmremGenerator.fromScene(envScene, 0.032);
  pmremGenerator.dispose();

  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
  });

  return rt.texture;
}

/**
 * Creates the multi-layered brushed metallic-graphite showroom turntable platform
 * with dual parallel concentric racing-red LED rings that start OFF and power on smoothly.
 */
export function createStudioFloor(): StudioFloorController {
  const floorGroup = new THREE.Group();

  // Soft shadow receiver plane directly under tyres
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.ShadowMaterial({ opacity: 0.62, color: 0x050506 })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.002;
  shadowPlane.receiveShadow = true;
  floorGroup.add(shadowPlane);

  // Upper dark charcoal brushed metallic platform deck
  const plinthGeo = new THREE.CylinderGeometry(1.48, 1.515, 0.04, 96);
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x26262a,
    roughness: 0.32,
    metalness: 0.68,
    envMapIntensity: 0.95,
  });
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.y = -0.02;
  plinth.receiveShadow = true;
  floorGroup.add(plinth);

  // Machined metallic silver inner bevel hairline ring (#A5A5A5)
  const innerSilverRingGeo = new THREE.RingGeometry(1.435, 1.465, 96);
  const innerSilverRingMat = new THREE.MeshStandardMaterial({
    color: 0xa5a5a5,
    roughness: 0.25,
    metalness: 0.9,
    side: THREE.DoubleSide,
  });
  const innerSilverRing = new THREE.Mesh(innerSilverRingGeo, innerSilverRingMat);
  innerSilverRing.rotation.x = -Math.PI / 2;
  innerSilverRing.position.y = 0.0025;
  floorGroup.add(innerSilverRing);

  // Middle stepped dark graphite riser tier
  const middleStepGeo = new THREE.CylinderGeometry(1.63, 1.675, 0.036, 96);
  const middleStepMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.4,
    metalness: 0.56,
    envMapIntensity: 0.68,
  });
  const middleStep = new THREE.Mesh(middleStepGeo, middleStepMat);
  middleStep.position.y = -0.054;
  middleStep.receiveShadow = true;
  floorGroup.add(middleStep);

  // Dark metallic outer bevel skirt
  const outerSkirtGeo = new THREE.CylinderGeometry(1.72, 1.81, 0.022, 96);
  const outerSkirtMat = new THREE.MeshStandardMaterial({
    color: 0x121215,
    roughness: 0.46,
    metalness: 0.48,
    envMapIntensity: 0.5,
  });
  const outerSkirt = new THREE.Mesh(outerSkirtGeo, outerSkirtMat);
  outerSkirt.position.y = -0.072;
  outerSkirt.receiveShadow = true;
  floorGroup.add(outerSkirt);

  // Dual Concentric Racing Red (#E31837) Illuminated Platform Rims — START OFF (level = 0)
  const unlitRedColor = new THREE.Color(0x1f080b);
  const litRedColor = new THREE.Color(0xe31837);

  const redRimMat = new THREE.MeshStandardMaterial({
    color: unlitRedColor.clone(),
    emissive: litRedColor.clone(),
    emissiveIntensity: 0,
    roughness: 0.26,
    metalness: 0.12,
    toneMapped: false,
  });

  // Upper concentric red LED ring
  const upperRedRimGeo = new THREE.TorusGeometry(1.522, 0.017, 16, 128);
  const upperRedRim = new THREE.Mesh(upperRedRimGeo, redRimMat);
  upperRedRim.rotation.x = Math.PI / 2;
  upperRedRim.position.y = -0.019;
  floorGroup.add(upperRedRim);

  // Lower concentric red LED ring
  const lowerRedRimGeo = new THREE.TorusGeometry(1.676, 0.019, 16, 128);
  const lowerRedRim = new THREE.Mesh(lowerRedRimGeo, redRimMat);
  lowerRedRim.rotation.x = Math.PI / 2;
  lowerRedRim.position.y = -0.058;
  floorGroup.add(lowerRedRim);

  // Subtle metallic platform rim red reflection (starts OFF)
  const redDeckGlowGeo = new THREE.RingGeometry(1.24, 1.485, 96);
  const redDeckGlowMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xe31837) },
      uInner: { value: 1.24 },
      uOuter: { value: 1.485 },
      uIntensity: { value: 0 },
    },
    vertexShader: `
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uInner;
      uniform float uOuter;
      uniform float uIntensity;
      varying vec3 vLocalPos;
      void main() {
        float r = length(vLocalPos.xy);
        float t = clamp((r - uInner) / (uOuter - uInner), 0.0, 1.0);
        float glow = pow(t, 2.4);
        float alpha = glow * 0.16 * uIntensity;
        if (alpha < 0.002) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
  });
  const redDeckGlow = new THREE.Mesh(redDeckGlowGeo, redDeckGlowMat);
  redDeckGlow.rotation.x = -Math.PI / 2;
  redDeckGlow.position.y = 0.0028;
  floorGroup.add(redDeckGlow);

  // Soft radial crimson reflection bounce onto dark graphite floor (starts OFF)
  const redFloorGlowGeo = new THREE.RingGeometry(1.48, 2.75, 96);
  const redFloorGlowMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xe31837) },
      uInner: { value: 1.5 },
      uOuter: { value: 2.75 },
      uIntensity: { value: 0 },
    },
    vertexShader: `
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uInner;
      uniform float uOuter;
      uniform float uIntensity;
      varying vec3 vLocalPos;
      void main() {
        float r = length(vLocalPos.xy);
        float t = clamp((r - uInner) / (uOuter - uInner), 0.0, 1.0);
        float glow = pow(1.0 - t, 2.35) * smoothstep(0.0, 0.07, t);
        float alpha = glow * 0.46 * uIntensity;
        if (alpha < 0.002) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
  });
  const redFloorGlow = new THREE.Mesh(redFloorGlowGeo, redFloorGlowMat);
  redFloorGlow.rotation.x = -Math.PI / 2;
  redFloorGlow.position.y = -0.078;
  floorGroup.add(redFloorGlow);

  // Surrounding obsidian/graphite architectural studio floor
  const studioPlaneGeo = new THREE.CircleGeometry(14, 64);
  const studioPlaneMat = new THREE.MeshStandardMaterial({
    color: 0x161619,
    roughness: 0.46,
    metalness: 0.4,
    envMapIntensity: 0.55,
  });
  const studioPlane = new THREE.Mesh(studioPlaneGeo, studioPlaneMat);
  studioPlane.rotation.x = -Math.PI / 2;
  studioPlane.position.y = -0.082;
  studioPlane.receiveShadow = true;
  floorGroup.add(studioPlane);

  const setRedRingsLevel = (level: number) => {
    const clamped = Math.max(0, Math.min(1, level));
    redRimMat.color.copy(unlitRedColor).lerp(litRedColor, clamped);
    redRimMat.emissiveIntensity = clamped * 1.05;
    redFloorGlowMat.uniforms.uIntensity.value = clamped;
    redDeckGlowMat.uniforms.uIntensity.value = clamped;
  };

  return { floorGroup, setRedRingsLevel };
}

/**
 * Computes a bounding box strictly over visible physical motorcycle meshes so hidden
 * motion-blur or light-flare effect meshes never skew centering, scaling, or ground contact.
 */
function computeVisibleBox(root: THREE.Object3D): THREE.Box3 {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const meshBox = new THREE.Box3();
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.visible) {
      let ancestorVisible = true;
      let p = obj.parent;
      while (p) {
        if (!p.visible) {
          ancestorVisible = false;
          break;
        }
        p = p.parent;
      }
      if (!ancestorVisible) return;
      obj.geometry.computeBoundingBox();
      if (obj.geometry.boundingBox) {
        meshBox.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
        box.union(meshBox);
      }
    }
  });
  return box;
}

/**
 * Prepares the loaded Suzuki Hayabusa GSX1300R GLB model for luxury studio rendering:
 * preserves 100% of genuine motorcycle geometry and original textures while tuning PBR finishes.
 */
export function normalizeMotorcycleModel(
  root: THREE.Object3D,
  targetLength = 2.42
): { meshCount: number; triangleCount: number } {
  let meshCount = 0;
  let triangleCount = 0;

  root.traverse((obj) => {
    const nameLower = (obj.name || "").toLowerCase();

    if (nameLower.includes("motion")) {
      obj.visible = false;
      obj.castShadow = false;
      obj.receiveShadow = false;
      return;
    }

    if (nameLower.includes("_glows") || nameLower.startsWith("lights_")) {
      obj.visible = false;
      obj.castShadow = false;
      obj.receiveShadow = false;
      return;
    }

    if (!(obj instanceof THREE.Mesh)) return;

    const srcMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    const matNameLower = (srcMat?.name || "").toLowerCase();

    if (
      matNameLower.includes("motion") ||
      matNameLower === "material.005" ||
      (srcMat && srcMat.transparent && srcMat.opacity <= 0.01)
    ) {
      obj.visible = false;
      obj.castShadow = false;
      obj.receiveShadow = false;
      if (srcMat) {
        srcMat.transparent = true;
        srcMat.opacity = 0;
        srcMat.depthWrite = false;
      }
      return;
    }

    meshCount += 1;
    obj.castShadow = true;
    obj.receiveShadow = true;

    const geo = obj.geometry;
    if (geo.index) {
      triangleCount += geo.index.count / 3;
    } else if (geo.attributes.position) {
      triangleCount += geo.attributes.position.count / 3;
    }

    if (
      srcMat instanceof THREE.MeshStandardMaterial ||
      srcMat instanceof THREE.MeshPhysicalMaterial
    ) {
      if (nameLower.includes("glass")) {
        obj.castShadow = false;
        obj.material = new THREE.MeshPhysicalMaterial({
          name: "revco_smoked_windscreen",
          color: new THREE.Color(0x141418),
          metalness: 0.12,
          roughness: 0.05,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          transparent: true,
          opacity: 0.52,
          depthWrite: false,
          side: THREE.DoubleSide,
          envMapIntensity: 2.1,
        });
        return;
      }

      const mat = srcMat.clone();

      if (nameLower.includes("exhaust") || nameLower.includes("crome")) {
        mat.color = new THREE.Color(0xcfcfd4);
        mat.metalness = 0.84;
        mat.roughness = 0.25;
        mat.envMapIntensity = 1.2;
      } else if (nameLower.includes("tyre") || nameLower.includes("tire")) {
        mat.metalness = 0.04;
        mat.roughness = 0.82;
        mat.envMapIntensity = 0.55;
      } else if (nameLower.includes("licenseplate")) {
        mat.color = new THREE.Color(0x141416);
        mat.metalness = 0.22;
        mat.roughness = 0.55;
      } else if (nameLower.includes("mate_plastic")) {
        mat.metalness = 0.12;
        mat.roughness = 0.58;
        mat.envMapIntensity = 0.8;
      } else if (nameLower.includes("rims") || nameLower.includes("details")) {
        mat.metalness = 0.68;
        mat.roughness = 0.32;
        mat.envMapIntensity = 1.15;
      } else {
        mat.metalness = 0.34;
        mat.roughness = 0.31;
        mat.envMapIntensity = 1.0;
        if (mat instanceof THREE.MeshPhysicalMaterial) {
          mat.clearcoat = 0.55;
          mat.clearcoatRoughness = 0.18;
        }
      }

      mat.needsUpdate = true;
      obj.material = mat;
    }
  });

  root.updateMatrixWorld(true);
  const initialBox = computeVisibleBox(root);
  const initialSize = new THREE.Vector3();
  initialBox.getSize(initialSize);

  if (initialSize.x > initialSize.z * 1.15) {
    root.rotation.y += Math.PI / 2;
    root.updateMatrixWorld(true);
  }

  const wheelF = root.getObjectByName("Wheel_F");
  const wheelB = root.getObjectByName("Wheel_B");
  if (wheelF && wheelB) {
    const posF = new THREE.Vector3();
    const posB = new THREE.Vector3();
    wheelF.getWorldPosition(posF);
    wheelB.getWorldPosition(posB);
    if (posF.z < posB.z) {
      root.rotation.y += Math.PI;
      root.updateMatrixWorld(true);
    }
  }

  const alignedBox = computeVisibleBox(root);
  const size = new THREE.Vector3();
  alignedBox.getSize(size);
  const maxHoriz = Math.max(size.x, size.z, 0.001);
  const scaleFactor = targetLength / maxHoriz;
  root.scale.multiplyScalar(scaleFactor);
  root.updateMatrixWorld(true);

  const finalBox = computeVisibleBox(root);
  const finalCenter = new THREE.Vector3();
  finalBox.getCenter(finalCenter);

  root.position.x -= finalCenter.x;
  root.position.z -= finalCenter.z;
  root.position.y -= finalBox.min.y;
  root.updateMatrixWorld(true);

  return { meshCount, triangleCount: Math.round(triangleCount) };
}
