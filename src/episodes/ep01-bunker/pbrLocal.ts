import * as THREE from "three";
export {
  createBlastDoorTexture,
  createBunkerFloorPBR,
  createBunkerWallPBR,
  createContactShadowTexture,
  createGlowSpriteTexture,
  createHazardStripeTexture,
  createOfficeFacadeTexture,
  createSidewalkPBR,
  createWoodCladdingPBR,
} from "../../engine/pbrTextures";

export function createAsphaltTextureFallback(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#262a33";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    const x = (i * 89) % 256;
    const y = (i * 53 + Math.floor(i / 6) * 17) % 256;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.08)";
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 3);
  tex.needsUpdate = true;
  return tex;
}
