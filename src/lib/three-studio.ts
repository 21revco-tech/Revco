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

  // Primary overhead architectural studio light strip (creates authentic fairing specular streak)
  addSoftbox(13.0, 1.5, 0xffffff, 5.4, [0, 7.6, 0.5]);
  // Secondary overhead metallic silver ceiling strip
  addSoftbox(10.5, 1.1, 0xe0e0e4, 3.0, [0, 7.3, -3.4]);
  // Broad metallic silver (#A5A5A5) side bounce softboxes
  addSoftbox(8.5, 4.6, 0xc2c2c8, 2.5, [8.6, 2.8, 2.2]);
  addSoftbox(7.5, 4.2, 0xa8a8ae, 2.0, [-8.4, 2.6, 1.8]);
  // Crisp front reflector illuminating headlight & aerodynamic nose
  addSoftbox(6.0, 2.0, 0xffffff, 2.7, [1.8, 2.5, 8.6]);
  // Rear rim softbox highlighting dual chrome exhausts & tail cowl
  addSoftbox(6.5, 2.2, 0xd8d8dc, 2.8, [-1.4, 3.1, -8.5]);
  // Subtle REVCO Racing Red (#D7192D) low-angle rim reflection strip
  addSoftbox(4.4, 0.38, 0xd7192d, 1.9, [5.8, 0.52, -5.8]);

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

  // Brushed metallic graphite showroom plinth sized proportionally around the 2.42m Hayabusa
  // so the complete circular stage fits cleanly within the hero viewport with generous breathing space
  const plinthGeo = new THREE.CylinderGeometry(1.5, 1.58, 0.065, 96);
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x2c2c30,
    roughness: 0.34,
    metalness: 0.64,
    envMapIntensity: 0.95,
  });
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.y = -0.0325;
  plinth.receiveShadow = true;
  floorGroup.add(plinth);

  // Outer machined metallic silver trim ring (#A5A5A5)
  const outerRingGeo = new THREE.RingGeometry(1.485, 1.515, 96);
  const outerRingMat = new THREE.MeshStandardMaterial({
    color: 0xa5a5a5,
    roughness: 0.26,
    metalness: 0.88,
    side: THREE.DoubleSide,
  });
  const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.0025;
  floorGroup.add(outerRing);

  // Subtle dark graphite base plinth rim shadow step
  const baseRingGeo = new THREE.RingGeometry(1.58, 1.72, 96);
  const baseRingMat = new THREE.MeshBasicMaterial({
    color: 0x0a0a0c,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
  });
  const baseRing = new THREE.Mesh(baseRingGeo, baseRingMat);
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = -0.064;
  floorGroup.add(baseRing);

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
  studioPlane.position.y = -0.066;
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
        // Dual brushed chrome / metallic silver exhaust canisters
        mat.color = new THREE.Color(0xdcdce0);
        mat.metalness = 0.92;
        mat.roughness = 0.18;
        mat.envMapIntensity = 2.15;
      } else if (nameLower.includes("tyre") || nameLower.includes("tire")) {
        // Realistic matte dark rubber tyres (preserving sidewall & tread texture)
        mat.metalness = 0.04;
        mat.roughness = 0.78;
        mat.envMapIntensity = 0.75;
      } else if (nameLower.includes("licenseplate")) {
        // Deep matte obsidian bracket
        mat.color = new THREE.Color(0x141416);
        mat.metalness = 0.25;
        mat.roughness = 0.5;
      } else if (nameLower.includes("mate_plastic")) {
        // Satin deep graphite inner trim, mirrors & seat
        mat.metalness = 0.15;
        mat.roughness = 0.54;
        mat.envMapIntensity = 1.15;
      } else if (nameLower.includes("rims") || nameLower.includes("details")) {
        // Machined metallic silver / steel rims, drilled brake discs, chain & mechanical details
        mat.metalness = 0.78;
        mat.roughness = 0.26;
        mat.envMapIntensity = 1.85;
      } else {
        // Primary painted Hayabusa fairing & tank bodywork (preserves silver/black/red Kanji texture)
        mat.metalness = 0.44;
        mat.roughness = 0.22;
        mat.envMapIntensity = 1.9;
        if (mat instanceof THREE.MeshPhysicalMaterial) {
          mat.clearcoat = 1.0;
          mat.clearcoatRoughness = 0.08;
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
