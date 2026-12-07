import * as THREE from "three";

/**
 * Generates a metallic-graphite luxury automotive softbox studio PMREM environment texture.
 * Tuned for REVCO's metallic grey (#A5A5A5), deep graphite (#242424), black (#0A0A0A),
 * white (#FFFFFF), and subtle Racing Red (#D7192D) visual identity.
 */
export function createRevcoStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x28282c);

  const roomGeo = new THREE.BoxGeometry(26, 14, 26);
  const roomMat = new THREE.MeshBasicMaterial({
    color: 0x2c2c30,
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
  addSoftbox(4.2, 0.35, 0xd7192d, 1.25, [5.8, 0.52, -5.8]);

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
 * Creates the brushed metallic-graphite architectural studio plinth floor
 * with soft shadow catcher and machined silver showroom ring.
 */
export function createStudioFloor(): THREE.Group {
  const floorGroup = new THREE.Group();

  // Soft shadow receiver plane directly under tyres
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.ShadowMaterial({ opacity: 0.55, color: 0x050506 })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.002;
  shadowPlane.receiveShadow = true;
  floorGroup.add(shadowPlane);

  // Upper brushed metallic graphite platform deck
  const plinthGeo = new THREE.CylinderGeometry(1.49, 1.52, 0.04, 96);
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x2c2c30,
    roughness: 0.34,
    metalness: 0.64,
    envMapIntensity: 0.95,
  });
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.y = -0.02;
  plinth.receiveShadow = true;
  floorGroup.add(plinth);

  // Subtle machined metallic silver inner hairline ring (#A5A5A5)
  const innerSilverRingGeo = new THREE.RingGeometry(1.445, 1.468, 96);
  const innerSilverRingMat = new THREE.MeshStandardMaterial({
    color: 0xa5a5a5,
    roughness: 0.26,
    metalness: 0.88,
    side: THREE.DoubleSide,
  });
  const innerSilverRing = new THREE.Mesh(innerSilverRingGeo, innerSilverRingMat);
  innerSilverRing.rotation.x = -Math.PI / 2;
  innerSilverRing.position.y = 0.0025;
  floorGroup.add(innerSilverRing);

  // Lower stepped dark graphite riser tier
  const lowerStepGeo = new THREE.CylinderGeometry(1.63, 1.68, 0.036, 96);
  const lowerStepMat = new THREE.MeshStandardMaterial({
    color: 0x1a1a1d,
    roughness: 0.42,
    metalness: 0.52,
    envMapIntensity: 0.65,
  });
  const lowerStep = new THREE.Mesh(lowerStepGeo, lowerStepMat);
  lowerStep.position.y = -0.056;
  lowerStep.receiveShadow = true;
  floorGroup.add(lowerStep);

  // Dual Concentric Racing Red (#D7192D) Illuminated Platform Rims
  // toneMapped: false preserves exact #D7192D hue without ACES Filmic lightening/pink shift
  const redRimMat = new THREE.MeshStandardMaterial({
    color: 0xd7192d,
    emissive: 0xd7192d,
    emissiveIntensity: 0.92,
    roughness: 0.28,
    metalness: 0.1,
    toneMapped: false,
  });

  // Upper stepped red rim
  const upperRedRimGeo = new THREE.TorusGeometry(1.52, 0.017, 16, 128);
  const upperRedRim = new THREE.Mesh(upperRedRimGeo, redRimMat);
  upperRedRim.rotation.x = Math.PI / 2;
  upperRedRim.position.y = -0.018;
  floorGroup.add(upperRedRim);

  // Lower stepped red rim
  const lowerRedRimGeo = new THREE.TorusGeometry(1.675, 0.019, 16, 128);
  const lowerRedRim = new THREE.Mesh(lowerRedRimGeo, redRimMat);
  lowerRedRim.rotation.x = Math.PI / 2;
  lowerRedRim.position.y = -0.058;
  floorGroup.add(lowerRedRim);

  // Soft radial exact #D7192D reflection glow onto dark graphite floor (NormalBlending + toneMapped:false avoids pink shift)
  const redFloorGlowGeo = new THREE.RingGeometry(1.48, 2.55, 96);
  const redFloorGlowMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xd7192d) },
      uInner: { value: 1.5 },
      uOuter: { value: 2.55 },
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
      varying vec3 vLocalPos;
      void main() {
        float r = length(vLocalPos.xy);
        float t = clamp((r - uInner) / (uOuter - uInner), 0.0, 1.0);
        float glow = pow(1.0 - t, 2.5) * smoothstep(0.0, 0.07, t);
        float alpha = glow * 0.44;
        if (alpha < 0.003) discard;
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
  redFloorGlow.position.y = -0.072;
  floorGroup.add(redFloorGlow);

  // Surrounding graphite architectural studio floor
  const studioPlaneGeo = new THREE.CircleGeometry(12, 64);
  const studioPlaneMat = new THREE.MeshStandardMaterial({
    color: 0x1d1d20,
    roughness: 0.48,
    metalness: 0.38,
    envMapIntensity: 0.5,
  });
  const studioPlane = new THREE.Mesh(studioPlaneGeo, studioPlaneMat);
  studioPlane.rotation.x = -Math.PI / 2;
  studioPlane.position.y = -0.075;
  studioPlane.receiveShadow = true;
  floorGroup.add(studioPlane);

  return floorGroup;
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
 * 1. Respects alpha=0 transparent wheel-motion meshes (`motion`, `tire_motion`) by disabling
 *    rendering, depthWrite, and shadow casting so no transparent ghost geometry appears.
 * 2. Disables the 4 game-engine floating light-flare billboard meshes (`lights_*_glows` / `Material.005`)
 *    whose RGB black-background flare sprites lacked alpha blending and protruded 0.45m past the nose
 *    as opaque white polygonal artifacts (genuine headlight & taillight housings remain untouched).
 * 3. Gives the UV-(0,0) windscreen (`glasses_glass_chassis`) clean smoked reflective polycarbonate glass.
 * 4. Preserves 100% of genuine motorcycle geometry and all original textures while tuning PBR metallic,
 *    graphite, chrome exhaust, and tyre finishes.
 * 5. Auto-aligns front wheel (`Wheel_F`) to +Z, centers accurately, and rests tyres cleanly on y=0.
 */
export function normalizeMotorcycleModel(
  root: THREE.Object3D,
  targetLength = 2.42
): { meshCount: number; triangleCount: number } {
  let meshCount = 0;
  let triangleCount = 0;

  root.traverse((obj) => {
    const nameLower = (obj.name || "").toLowerCase();

    // 1. Hide spinning-wheel motion-blur duplicate groups (motion / tire_motion)
    if (nameLower.includes("motion")) {
      obj.visible = false;
      obj.castShadow = false;
      obj.receiveShadow = false;
      return;
    }

    // 2. Hide non-physical floating light-flare billboard/cone meshes (`lights_*_glows`)
    //    which use an opaque RGB black-background flare sheet (Material.005) and cause
    //    large white polygonal artifacts protruding in front of the headlight.
    if (nameLower.includes("_glows") || nameLower.startsWith("lights_")) {
      obj.visible = false;
      obj.castShadow = false;
      obj.receiveShadow = false;
      return;
    }

    if (!(obj instanceof THREE.Mesh)) return;

    const srcMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    const matNameLower = (srcMat?.name || "").toLowerCase();

    // Respect alpha=0 BLEND materials (`motion`, `tire_motion`) and `Material.005` glow sprites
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
      // 3. Dedicated clean smoked polycarbonate glass for windscreen (whose UVs are all 0,0)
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
          envMapIntensity: 2.2,
        });
        return;
      }

      // Clone per mesh so each component gets tailored PBR reflection while preserving original textures
      const mat = srcMat.clone();

      if (nameLower.includes("exhaust") || nameLower.includes("crome")) {
        // Brushed chrome / metallic silver exhaust canisters (controlled realistic sheen)
        mat.color = new THREE.Color(0xcfcfd4);
        mat.metalness = 0.84;
        mat.roughness = 0.25;
        mat.envMapIntensity = 1.25;
      } else if (nameLower.includes("tyre") || nameLower.includes("tire")) {
        // Realistic matte dark rubber tyres (preserving sidewall & tread texture)
        mat.metalness = 0.04;
        mat.roughness = 0.82;
        mat.envMapIntensity = 0.55;
      } else if (nameLower.includes("licenseplate")) {
        // Deep matte obsidian bracket
        mat.color = new THREE.Color(0x141416);
        mat.metalness = 0.22;
        mat.roughness = 0.55;
      } else if (nameLower.includes("mate_plastic")) {
        // Satin deep graphite inner trim, mirrors & seat
        mat.metalness = 0.12;
        mat.roughness = 0.58;
        mat.envMapIntensity = 0.8;
      } else if (nameLower.includes("rims") || nameLower.includes("details")) {
        // Machined metallic silver / steel rims, drilled brake discs, chain & mechanical details
        mat.metalness = 0.68;
        mat.roughness = 0.32;
        mat.envMapIntensity = 1.15;
      } else {
        // Primary painted Hayabusa fairing & tank bodywork (preserves authentic silver/black/red
        // textures with natural diffuse response and controlled highlights — zero glow/blowout)
        mat.metalness = 0.34;
        mat.roughness = 0.31;
        mat.envMapIntensity = 1.05;
        if (mat instanceof THREE.MeshPhysicalMaterial) {
          mat.clearcoat = 0.55;
          mat.clearcoatRoughness = 0.18;
        }
      }

      mat.needsUpdate = true;
      obj.material = mat;
    }
  });

  // 4. Align longest horizontal axis along Z and ensure Front Wheel faces +Z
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

  // 5. Scale cleanly to real-world showroom proportions and ground tyres on y = 0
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
