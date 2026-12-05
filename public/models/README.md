# REVCO 3D Motorcycle Model Pipeline (`public/models/`)

Place your production **Suzuki Hayabusa GSX1300R** 3D model at:

```
public/models/hayabusa.glb
```

The moment `hayabusa.glb` exists at that path, the REVCO homepage (`src/components/HayabusaScrollExperience.tsx`) automatically upgrades from its high-resolution static studio fallback into the **live interactive 3D Three.js WebGL Suzuki Hayabusa**, synchronized with all 6 GSAP ScrollTrigger camera scenes plus 360° interactive orbit & 6 showroom camera angle presets (`Front`, `Front 3/4`, `Side`, `Rear 3/4`, `Rear`, `Close-Up`).

## Recommended Sourcing / Generation Options
1. **Licensed Commercial / CC-BY 3D Model (Highest Mechanical Fidelity)**:
   - Acquire a high-detail Suzuki Hayabusa GSX1300R (Gen 3) `.glb` / `.fbx` / `.blend` asset from **CGTrader**, **TurboSquid**, or **Sketchfab** (filter by Downloadable + Commercial/CC-BY license).
   - Export as binary glTF 2.0 (`.glb`) from Blender with PBR metallic/roughness materials in gloss black, metallic silver, and Racing Red (`#D7192D`) accents.
2. **Image-to-3D Reconstruction from Your Reference Image**:
   - Upload `public/images/hayabusa-intro.jpg` (plus `public/images/bike-hayabusa-1.jpg` for multi-view accuracy) to **Hyper3D Rodin (Gen-1.5/2)**, **Tripo3D**, or **Meshy-5** and export as PBR `.glb`.

## Production Optimization (Draco + WebP Textures)
Before deploying, compress your `.glb` to keep initial load crisp (~3–8 MB):
```bash
npx @gltf-transform/cli optimize input-hayabusa.glb public/models/hayabusa.glb \
  --compress draco \
  --texture-compress webp \
  --texture-size 2048
```
Self-hosted Draco WASM decoders are already installed in `public/draco/` so decompression works with zero external CDN requests.

## Instant Browser Preview
Visit `/studio` in your running REVCO app to drag-and-drop any `.glb` file directly in the browser and inspect it under REVCO's dark graphite PBR studio lighting and camera presets before committing it to `public/models/hayabusa.glb`.
