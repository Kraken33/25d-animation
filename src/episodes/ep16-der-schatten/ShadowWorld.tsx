import React, { useMemo } from "react";
import * as THREE from "three";
import { applyKlausWorldShader } from "../../engine/klausShade";
import type { Ep16Textures } from "./screens";

export const HOSPITAL_OFFSET_X = 40;

export type ShadowWorldProps = {
  tex: Ep16Textures;
  t: number;
  policeCarX: number;
  policeCarVisible: boolean;
  crimeSceneVisible: boolean;
  streetShadowAnchor: [number, number];
  streetShadowVisible: boolean;
  murderSignVisible: boolean;
  murderSignScale: number;
  streetGurneyVisible: boolean;
  streetGurneyPos: [number, number, number];
  erGurneyZ: number;
  erDoorOpen: number;
  orShadowVisible: boolean;
  surgicalLampOn: boolean;
};

function makeMat(params: THREE.MeshStandardMaterialParameters, klaus = true): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial(params);
  return klaus ? applyKlausWorldShader(mat) : mat;
}

/** Cute-ugly blocky orange dog Easter egg (matching @outofthisworld_9 background dog!). */
const UglyBlockyDog: React.FC<{ position: [number, number, number]; rotY?: number; t: number }> = ({
  position,
  rotY = 0,
  t,
}) => {
  const mats = useMemo(
    () => ({
      fur: makeMat({ color: "#d67d34", roughness: 0.85 }),
      snout: makeMat({ color: "#f4ba78", roughness: 0.85 }),
      dark: makeMat({ color: "#1c1518", roughness: 0.9 }),
      white: new THREE.MeshBasicMaterial({ color: "#faf8f0" }),
      collar: makeMat({ color: "#e02c2c", roughness: 0.65 }),
    }),
    []
  );
  const tailWag = Math.sin(t * 9.0) * 0.35;
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh position={[0, 0.30, 0]} material={mats.fur} castShadow>
        <boxGeometry args={[0.26, 0.24, 0.48]} />
      </mesh>
      <mesh position={[0, 0.46, 0.24]} material={mats.fur} castShadow>
        <boxGeometry args={[0.24, 0.22, 0.24]} />
      </mesh>
      <mesh position={[0, 0.42, 0.38]} material={mats.snout}>
        <boxGeometry args={[0.14, 0.10, 0.10]} />
      </mesh>
      <mesh position={[0, 0.45, 0.44]} material={mats.dark}>
        <boxGeometry args={[0.05, 0.04, 0.03]} />
      </mesh>
      <mesh position={[-0.06, 0.50, 0.365]} material={mats.white}>
        <boxGeometry args={[0.055, 0.045, 0.01]} />
      </mesh>
      <mesh position={[0.06, 0.47, 0.365]} material={mats.white}>
        <boxGeometry args={[0.065, 0.055, 0.01]} />
      </mesh>
      <mesh position={[-0.055, 0.50, 0.373]} material={mats.dark}>
        <boxGeometry args={[0.02, 0.02, 0.01]} />
      </mesh>
      <mesh position={[0.068, 0.465, 0.373]} material={mats.dark}>
        <boxGeometry args={[0.022, 0.022, 0.01]} />
      </mesh>
      <mesh position={[-0.14, 0.48, 0.22]} rotation={[0, 0, 0.25]} material={mats.dark}>
        <boxGeometry args={[0.05, 0.14, 0.09]} />
      </mesh>
      <mesh position={[0.14, 0.46, 0.22]} rotation={[0, 0, -0.35]} material={mats.dark}>
        <boxGeometry args={[0.05, 0.16, 0.09]} />
      </mesh>
      <mesh position={[0, 0.38, 0.18]} material={mats.collar}>
        <boxGeometry args={[0.27, 0.05, 0.07]} />
      </mesh>
      {[
        [-0.08, 0.10, 0.15],
        [0.08, 0.10, 0.15],
        [-0.08, 0.10, -0.15],
        [0.08, 0.10, -0.15],
      ].map(([lx, ly, lz], i) => (
        <mesh key={i} position={[lx, ly, lz]} material={mats.fur}>
          <boxGeometry args={[0.07, 0.20, 0.07]} />
        </mesh>
      ))}
      <mesh position={[0, 0.42, -0.26]} rotation={[0.6, 0, tailWag]} material={mats.fur}>
        <boxGeometry args={[0.05, 0.18, 0.05]} />
      </mesh>
    </group>
  );
};

/** Rolling Hospital Gurney carrying the flat black shadow strapped down with an oxygen mask! */
const ShadowGurney: React.FC<{
  position: [number, number, number];
  rotY?: number;
  tex: Ep16Textures;
  showOxygenMask?: boolean;
}> = ({ position, rotY = 0, tex, showOxygenMask = true }) => {
  const mats = useMemo(
    () => ({
      chrome: makeMat({ color: "#cfd8e2", roughness: 0.35, metalness: 0.45 }),
      mattress: makeMat({ color: "#f5f8fa", roughness: 0.82 }),
      strap: makeMat({ color: "#2d262b", roughness: 0.88 }),
      wheel: makeMat({ color: "#1c1e24", roughness: 0.85 }),
      mask: makeMat({ color: "#5ee8a0", roughness: 0.5 }),
      shadow: new THREE.MeshBasicMaterial({
        map: tex.shadowVictim,
        color: "#000000",
        transparent: true,
        alphaTest: 0.2,
        fog: false,
        toneMapped: false,
        side: THREE.DoubleSide,
      }),
      ekg: new THREE.MeshBasicMaterial({ map: tex.ekgTex }),
      darkCase: makeMat({ color: "#1c2d38", roughness: 0.65 }),
    }),
    [tex]
  );

  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh position={[0, 0.84, 0]} material={mats.mattress} castShadow receiveShadow>
        <boxGeometry args={[0.78, 0.12, 1.88]} />
      </mesh>
      <mesh position={[-0.40, 0.94, 0]} material={mats.chrome}>
        <boxGeometry args={[0.03, 0.04, 1.45]} />
      </mesh>
      <mesh position={[0.40, 0.94, 0]} material={mats.chrome}>
        <boxGeometry args={[0.03, 0.04, 1.45]} />
      </mesh>
      {[
        [-0.32, 0.42, -0.72],
        [0.32, 0.42, -0.72],
        [-0.32, 0.42, 0.72],
        [0.32, 0.42, 0.72],
      ].map(([x, y, z], i) => (
        <group key={i}>
          <mesh position={[x, y, z]} material={mats.chrome}>
            <cylinderGeometry args={[0.025, 0.025, 0.76, 8]} />
          </mesh>
          <mesh position={[x, 0.07, z]} rotation={[0, 0, Math.PI / 2]} material={mats.wheel}>
            <cylinderGeometry args={[0.07, 0.07, 0.045, 12]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.915, 0.02]} rotation={[-Math.PI / 2, 0, 0]} material={mats.shadow}>
        <planeGeometry args={[0.78, 1.66]} />
      </mesh>
      <mesh position={[0, 0.922, 0.15]} material={mats.strap}>
        <boxGeometry args={[0.80, 0.025, 0.085]} />
      </mesh>
      <mesh position={[0, 0.922, -0.35]} material={mats.strap}>
        <boxGeometry args={[0.80, 0.025, 0.085]} />
      </mesh>
      {showOxygenMask && (
        <mesh position={[0, 0.945, 0.62]} material={mats.mask}>
          <cylinderGeometry args={[0.06, 0.09, 0.07, 10]} />
        </mesh>
      )}
      <mesh position={[0.38, 1.38, -0.68]} material={mats.chrome}>
        <cylinderGeometry args={[0.015, 0.015, 1.15, 8]} />
      </mesh>
      <group position={[0.38, 1.56, -0.68]} rotation={[0, -0.2, 0]}>
        <mesh material={mats.darkCase}>
          <boxGeometry args={[0.34, 0.22, 0.06]} />
        </mesh>
        <mesh position={[0, 0, 0.035]} material={mats.ekg}>
          <planeGeometry args={[0.30, 0.18]} />
        </mesh>
      </group>
    </group>
  );
};

export const ShadowWorld: React.FC<ShadowWorldProps> = ({
  tex,
  t,
  policeCarX,
  policeCarVisible,
  crimeSceneVisible,
  streetShadowAnchor,
  streetShadowVisible,
  murderSignVisible,
  murderSignScale,
  streetGurneyVisible,
  streetGurneyPos,
  erGurneyZ,
  erDoorOpen,
  orShadowVisible,
  surgicalLampOn,
}) => {
  const mats = useMemo(
    () => ({
      sidewalk: makeMat({ map: tex.sidewalkTile, roughness: 0.86 }),
      curb: makeMat({ color: "#a89c8e", roughness: 0.84 }),
      asphalt: makeMat({ color: "#2d354c", roughness: 0.92 }),
      roadStripe: makeMat({ color: "#f2e5b8", roughness: 0.8 }),
      // Rich colorful twilight building facades (matching @outofthisworld_9's crisp slate/plum/terracotta tones!)
      brickSlate: makeMat({ color: "#3d4266", roughness: 0.88 }),
      brickPlum: makeMat({ color: "#58425e", roughness: 0.88 }),
      brickTerracotta: makeMat({ color: "#72494e", roughness: 0.88 }),
      brickBlue: makeMat({ color: "#364d6e", roughness: 0.88 }),
      cornice: makeMat({ color: "#7d7785", roughness: 0.82 }),
      stoopStone: makeMat({ color: "#8c847c", roughness: 0.86 }),
      doorWood: makeMat({ color: "#854a36", roughness: 0.82 }),
      doorFrame: makeMat({ color: "#3a272a", roughness: 0.85 }),
      awningGreen: makeMat({ color: "#2c785c", roughness: 0.8 }),
      binGreen: makeMat({ color: "#3b8252", roughness: 0.78 }),
      binRed: makeMat({ color: "#a8383e", roughness: 0.78 }),
      binLid: makeMat({ color: "#262b34", roughness: 0.8 }),
      mailboxBlue: makeMat({ color: "#3368a8", roughness: 0.65 }),
      signGreen: makeMat({ color: "#288a56", roughness: 0.7 }),
      metalDark: makeMat({ color: "#2b3242", roughness: 0.6, metalness: 0.3 }),
      hydrantRed: makeMat({ color: "#e03232", roughness: 0.65 }),
      paperWhite: makeMat({ color: "#f4efe4", roughness: 0.9 }),
      parkedCarTan: makeMat({ color: "#887e6c", roughness: 0.6 }),
      parkedCarBlue: makeMat({ color: "#4a648a", roughness: 0.6 }),
      windowLit: new THREE.MeshStandardMaterial({
        map: tex.windowLit,
        emissive: "#ffd25a",
        emissiveMap: tex.windowLit,
        emissiveIntensity: 0.85,
        roughness: 0.35,
      }),
      windowDim: makeMat({ map: tex.windowDim, roughness: 0.55 }),
      lampGlow: new THREE.MeshStandardMaterial({
        color: "#fffbe6",
        emissive: "#ffeaa8",
        emissiveIntensity: 1.65,
      }),
      lampPoolTex: (() => {
        const c = document.createElement("canvas");
        c.width = 256;
        c.height = 256;
        const ctx = c.getContext("2d")!;
        const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
        g.addColorStop(0.0, "rgba(255, 232, 168, 0.42)");
        g.addColorStop(0.45, "rgba(255, 214, 132, 0.20)");
        g.addColorStop(0.80, "rgba(255, 196, 108, 0.05)");
        g.addColorStop(1.0, "rgba(255, 196, 108, 0.0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 256, 256);
        const tx = new THREE.CanvasTexture(c);
        tx.colorSpace = THREE.SRGBColorSpace;
        tx.needsUpdate = true;
        return tx;
      })(),
      mothGlow: new THREE.MeshBasicMaterial({ color: "#fff8d6" }),
      wantedPoster: new THREE.MeshStandardMaterial({ map: tex.wantedPoster, roughness: 0.78 }),
      murderSign: new THREE.MeshBasicMaterial({ map: tex.murderSign }),
      policeTape: new THREE.MeshStandardMaterial({
        map: tex.policeTape,
        roughness: 0.65,
        side: THREE.DoubleSide,
      }),
      chalk: new THREE.MeshBasicMaterial({
        map: tex.chalkOutline,
        transparent: true,
        depthWrite: false,
      }),
      shadowVictim: new THREE.MeshBasicMaterial({
        map: tex.shadowVictim,
        color: "#000000",
        transparent: true,
        alphaTest: 0.15,
        fog: false,
        toneMapped: false,
        depthWrite: false,
      }),
      marker1: new THREE.MeshStandardMaterial({ map: tex.marker1, roughness: 0.68 }),
      marker2: new THREE.MeshStandardMaterial({ map: tex.marker2, roughness: 0.68 }),
      marker3: new THREE.MeshStandardMaterial({ map: tex.marker3, roughness: 0.68 }),
      coneOrange: makeMat({ color: "#f56822", roughness: 0.7 }),
      coneWhite: makeMat({ color: "#f6f8fa", roughness: 0.7 }),
      carBody: makeMat({ color: "#f4f7fc", roughness: 0.48 }),
      carSide: new THREE.MeshStandardMaterial({ map: tex.policeCarSide, roughness: 0.55 }),
      carGlass: makeMat({ color: "#284066", roughness: 0.25, metalness: 0.25 }),
      headlight: new THREE.MeshStandardMaterial({
        color: "#fffbe6",
        emissive: "#fff4b8",
        emissiveIntensity: 1.4,
      }),
      taillight: new THREE.MeshStandardMaterial({
        color: "#ff2a2a",
        emissive: "#ff1818",
        emissiveIntensity: 1.4,
      }),
      tire: makeMat({ color: "#191b22", roughness: 0.88 }),
      beaconRedOn: new THREE.MeshStandardMaterial({
        color: "#ff2428",
        emissive: "#ff1616",
        emissiveIntensity: 1.45,
      }),
      beaconRedOff: makeMat({ color: "#6e1b20", roughness: 0.5 }),
      beaconBlueOn: new THREE.MeshStandardMaterial({
        color: "#2a84ff",
        emissive: "#1c74ff",
        emissiveIntensity: 1.45,
      }),
      beaconBlueOff: makeMat({ color: "#1a3870", roughness: 0.5 }),
      ambulanceBody: makeMat({ color: "#f4f7fa", roughness: 0.55 }),
      ambulanceStripe: makeMat({ color: "#e02c30", roughness: 0.65 }),
      ambulanceSign: new THREE.MeshStandardMaterial({ map: tex.ambulanceSign, roughness: 0.55 }),
      // Hospital materials — bright, crisp, colorful turquoise/emerald clinical palette!
      hospWall: makeMat({ map: tex.hospitalTile, roughness: 0.80 }),
      hospCorridorWall: makeMat({ color: "#8fb5aa", roughness: 0.82 }),
      hospFloor: makeMat({ color: "#b0c2bc", roughness: 0.72 }),
      hospCeil: makeMat({ color: "#76948e", roughness: 0.85 }),
      hospRedStripe: makeMat({ color: "#d63034", roughness: 0.72 }),
      hospDoor: makeMat({ color: "#3d8578", roughness: 0.72 }),
      hospDoorTrim: makeMat({ color: "#265c52", roughness: 0.75 }),
      hospGlass: new THREE.MeshStandardMaterial({
        color: "#d4faf4",
        transparent: true,
        opacity: 0.42,
        roughness: 0.2,
      }),
      benchWood: makeMat({ color: "#a86d3e", roughness: 0.8 }),
      erSign: new THREE.MeshStandardMaterial({
        map: tex.erSign,
        emissive: "#22a866",
        emissiveIntensity: 0.75,
      }),
      fluorLight: new THREE.MeshStandardMaterial({
        color: "#ffffff",
        emissive: "#f4fff8",
        emissiveIntensity: 1.4,
      }),
      orTableTop: makeMat({ color: "#f6f9fa", roughness: 0.58 }),
      orTableBase: makeMat({ color: "#8ba1aa", roughness: 0.42, metalness: 0.4 }),
      orCabinet: makeMat({ color: "#d8eae8", roughness: 0.7 }),
      sterileJarBlue: new THREE.MeshStandardMaterial({
        color: "#52b8e8",
        transparent: true,
        opacity: 0.75,
        roughness: 0.25,
      }),
      ivBag: new THREE.MeshStandardMaterial({
        color: "#dff6ff",
        transparent: true,
        opacity: 0.82,
        roughness: 0.25,
      }),
      wallClock: new THREE.MeshBasicMaterial({ map: tex.wallClock, transparent: true }),
      lampHousing: makeMat({ color: "#c2d4d8", roughness: 0.4, metalness: 0.35 }),
      lampOff: makeMat({ color: "#84989c", roughness: 0.45, metalness: 0.25 }),
      lampPodOn: new THREE.MeshStandardMaterial({
        color: "#ffffff",
        emissive: "#fffff2",
        emissiveIntensity: 1.65,
      }),
      ekgScreen: new THREE.MeshBasicMaterial({ map: tex.ekgTex }),
      ekgBezel: makeMat({ color: "#243840", roughness: 0.55 }),
    }),
    [tex]
  );

  const flashPhase = Math.floor(t * 7.5) % 2 === 0;
  // Rolling crumpled white paper ball blowing past in Take 1 (just like ref f08-f10!)
  const paperX = -3.8 + t * 1.45;
  const paperVisible = !crimeSceneVisible && t > 1.2 && t < 3.6;

  return (
    <group>
      {/* ==================================================================== */}
      {/* SET A: RICH, BRIGHT NIGHT CITY STREET & CRIME SCENE                  */}
      {/* ==================================================================== */}
      <group>
        {/* Bright warm-tan paved sidewalk (z = -6.0 .. +2.2, y = 0) */}
        <mesh position={[0, -0.05, -1.9]} material={mats.sidewalk} receiveShadow>
          <boxGeometry args={[32, 0.1, 8.2]} />
        </mesh>
        {/* Crisp concrete curb */}
        <mesh position={[0, -0.06, 2.25]} material={mats.curb} receiveShadow>
          <boxGeometry args={[32, 0.16, 0.24]} />
        </mesh>
        {/* Asphalt road trimmed cleanly beyond curb (z = +2.37 .. +14.0, y = -0.14) */}
        <mesh position={[0, -0.19, 8.18]} material={mats.asphalt} receiveShadow>
          <boxGeometry args={[32, 0.1, 11.62]} />
        </mesh>
        {/* Road lane dashes */}
        {[-10, -6.5, -3, 0.5, 4, 7.5, 11].map((rx, i) => (
          <mesh key={i} position={[rx, -0.132, 5.4]} rotation={[-Math.PI / 2, 0, 0]} material={mats.roadStripe}>
            <planeGeometry args={[1.8, 0.16]} />
          </mesh>
        ))}

        {/* Far-side buildings across street (visible during 180° phone/car orbit!) */}
        {[
          { x: -5.5, w: 6.0, h: 8.5, mat: mats.brickBlue },
          { x: 1.5, w: 6.4, h: 9.8, mat: mats.brickSlate },
          { x: 8.5, w: 6.2, h: 8.8, mat: mats.brickPlum },
        ].map((fb, idx) => (
          <group key={`far-${idx}`} position={[fb.x, 0, 12.8]}>
            <mesh position={[0, fb.h / 2, 0]} material={fb.mat}>
              <boxGeometry args={[fb.w, fb.h, 2.6]} />
            </mesh>
            {[-1.5, 1.5].map((wx, wi) =>
              [2.6, 5.1].map((wy, hi) => (
                <mesh
                  key={`${wi}-${hi}`}
                  position={[wx, wy, -1.34]}
                  rotation={[0, Math.PI, 0]}
                  material={(idx + wi + hi) % 2 === 0 ? mats.windowLit : mats.windowDim}
                >
                  <planeGeometry args={[1.05, 1.4]} />
                </mesh>
              ))
            )}
          </group>
        ))}

        {/* Detailed Multi-Story Apartment Row behind Dietrich (z = -5.6) */}
        {[
          { x: -8.2, w: 6.2, h: 9.4, mat: mats.brickBlue, lit: [true, false, true, true] },
          { x: -1.8, w: 6.6, h: 10.6, mat: mats.brickSlate, lit: [true, true, true, true] },
          { x: 4.8, w: 6.6, h: 9.8, mat: mats.brickTerracotta, lit: [false, true, true, true] },
          { x: 11.2, w: 6.2, h: 9.0, mat: mats.brickPlum, lit: [true, false, true, true] },
        ].map((b, idx) => (
          <group key={idx} position={[b.x, 0, -5.6]}>
            <mesh position={[0, b.h / 2, 0]} material={b.mat} receiveShadow>
              <boxGeometry args={[b.w, b.h, 3.2]} />
            </mesh>
            {/* Architectural horizontal trim bands & cornice */}
            <mesh position={[0, 3.85, 1.62]} material={mats.cornice}>
              <boxGeometry args={[b.w + 0.12, 0.16, 0.14]} />
            </mesh>
            <mesh position={[0, b.h - 0.15, 1.66]} material={mats.cornice}>
              <boxGeometry args={[b.w + 0.22, 0.30, 0.24]} />
            </mesh>
            {/* Glowing Multi-Pane Windows with Sills */}
            {[-1.7, 1.3].map((wx, wi) =>
              [2.3, 5.1].map((wy, hi) => {
                const isLit = b.lit[wi * 2 + hi];
                return (
                  <group key={`${wi}-${hi}`} position={[wx, wy, 1.64]}>
                    <mesh material={mats.doorFrame}>
                      <boxGeometry args={[1.22, 1.60, 0.06]} />
                    </mesh>
                    <mesh position={[0, -0.84, 0.08]} material={mats.cornice}>
                      <boxGeometry args={[1.36, 0.10, 0.18]} />
                    </mesh>
                    <mesh position={[0, 0, 0.04]} material={isLit ? mats.windowLit : mats.windowDim}>
                      <planeGeometry args={[1.06, 1.42]} />
                    </mesh>
                  </group>
                );
              })
            )}
          </group>
        ))}

        {/* Apartment Doorway, Stone Stoop & Striped Green Awning (x = 1.6, z = -3.96) */}
        <group position={[1.6, 0, -3.96]}>
          <mesh position={[0, 0.12, 0.42]} material={mats.stoopStone} receiveShadow>
            <boxGeometry args={[1.75, 0.24, 0.85]} />
          </mesh>
          <mesh position={[0, 1.24, 0]} material={mats.doorFrame}>
            <boxGeometry args={[1.34, 2.38, 0.14]} />
          </mesh>
          <mesh position={[0, 1.22, 0.06]} material={mats.doorWood}>
            <boxGeometry args={[1.08, 2.18, 0.06]} />
          </mesh>
          {/* Green awning */}
          <mesh position={[0, 2.45, 0.45]} rotation={[0.38, 0, 0]} material={mats.awningGreen} castShadow>
            <boxGeometry args={[1.65, 0.12, 0.85]} />
          </mesh>
          <mesh position={[0.38, 1.16, 0.12]} material={mats.roadStripe}>
            <sphereGeometry args={[0.055, 8, 8]} />
          </mesh>
        </group>

        {/* Detailed Green & Red Dumpsters with Slanted Lids */}
        <group position={[-2.65, 0, -3.1]}>
          <mesh position={[0, 0.56, 0]} material={mats.binGreen} castShadow receiveShadow>
            <boxGeometry args={[0.96, 1.12, 0.84]} />
          </mesh>
          <mesh position={[0, 1.16, 0]} rotation={[0.12, 0, 0]} material={mats.binLid}>
            <boxGeometry args={[1.02, 0.08, 0.90]} />
          </mesh>
        </group>
        <group position={[-1.65, 0, -3.15]}>
          <mesh position={[0, 0.52, 0]} material={mats.binRed} castShadow receiveShadow>
            <boxGeometry args={[0.88, 1.04, 0.80]} />
          </mesh>
          <mesh position={[0, 1.08, 0]} rotation={[0.12, 0, 0]} material={mats.binLid}>
            <boxGeometry args={[0.94, 0.08, 0.86]} />
          </mesh>
        </group>

        {/* Blue Mailbox + Green Street Signpost */}
        <group position={[-3.7, 0, -1.95]}>
          <mesh position={[0, 0.55, 0]} material={mats.mailboxBlue} castShadow>
            <boxGeometry args={[0.46, 0.92, 0.42]} />
          </mesh>
          <mesh position={[0, 1.02, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.mailboxBlue}>
            <cylinderGeometry args={[0.21, 0.21, 0.46, 10]} />
          </mesh>
        </group>
        <group position={[3.25, 0, 1.75]}>
          <mesh position={[0, 1.45, 0]} material={mats.metalDark}>
            <cylinderGeometry args={[0.035, 0.04, 2.9, 8]} />
          </mesh>
          <mesh position={[0.25, 2.65, 0]} material={mats.signGreen}>
            <boxGeometry args={[0.72, 0.24, 0.04]} />
          </mesh>
        </group>

        {/* HERO STREETLAMP with Fluttering Moths + "GESUCHT: DIE SONNE" Poster! */}
        <group position={[-1.05, 0, -2.15]}>
          <mesh position={[0, 2.0, 0]} material={mats.metalDark} castShadow>
            <cylinderGeometry args={[0.068, 0.10, 4.0, 10]} />
          </mesh>
          <mesh position={[0, 0.18, 0]} material={mats.metalDark}>
            <cylinderGeometry args={[0.14, 0.18, 0.36, 10]} />
          </mesh>
          <mesh position={[0.55, 3.85, 0.25]} rotation={[0, -0.4, 0]} material={mats.metalDark}>
            <boxGeometry args={[1.25, 0.08, 0.08]} />
          </mesh>
          <mesh position={[1.02, 3.74, 0.44]} material={mats.metalDark}>
            <cylinderGeometry args={[0.18, 0.36, 0.18, 10]} />
          </mesh>
          <mesh position={[1.02, 3.63, 0.44]} material={mats.lampGlow}>
            <sphereGeometry args={[0.17, 12, 10]} />
          </mesh>
          {/* 3 Tiny Animated Fluttering Moths circling the glowing bulb! */}
          {[0, 1, 2].map((mi) => {
            const ang = t * (4.2 + mi * 1.1) + mi * 2.1;
            const r = 0.28 + mi * 0.08;
            return (
              <mesh
                key={mi}
                position={[
                  1.02 + Math.cos(ang) * r,
                  3.50 + Math.sin(ang * 1.7) * 0.12,
                  0.44 + Math.sin(ang) * r,
                ]}
                material={mats.mothGlow}
              >
                <boxGeometry args={[0.035, 0.02, 0.035]} />
              </mesh>
            );
          })}
          {/* Bright Warm Streetlamp Light Island popping cleanly above balanced twilight night! */}
          <pointLight position={[1.02, 3.25, 0.65]} color="#ffe8a6" intensity={13.5} distance={6.4} decay={2} />
          <pointLight position={[1.15, 2.15, 2.25]} color="#ffe2aa" intensity={5.8} distance={5.2} decay={2} />
          {/* Soft warm circular streetlamp light-pool island directly on the concrete around Dietrich (drawn UNDER shadow!) */}
          <mesh position={[1.10, 0.010, 2.45]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
            <planeGeometry args={[4.6, 4.6]} />
            <meshBasicMaterial
              map={mats.lampPoolTex}
              transparent
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
          {/* Easter Egg Poster */}
          <mesh position={[0.04, 1.56, 0.108]} rotation={[0, 0.15, 0]} material={mats.wantedPoster}>
            <planeGeometry args={[0.44, 0.58]} />
          </mesh>
        </group>

        {/* Second Distant Streetlamp down the block (depth richness!) */}
        <group position={[5.6, 0, -2.15]}>
          <mesh position={[0, 2.0, 0]} material={mats.metalDark}>
            <cylinderGeometry args={[0.06, 0.09, 4.0, 8]} />
          </mesh>
          <mesh position={[0.65, 3.85, 0]} material={mats.metalDark}>
            <boxGeometry args={[1.3, 0.07, 0.07]} />
          </mesh>
          <mesh position={[1.15, 3.66, 0]} material={mats.lampGlow}>
            <sphereGeometry args={[0.15, 10, 8]} />
          </mesh>
        </group>

        {/* Detailed Red Fire Hydrant with Side Nozzles */}
        <group position={[2.25, 0, 1.85]}>
          <mesh position={[0, 0.34, 0]} material={mats.hydrantRed} castShadow>
            <cylinderGeometry args={[0.11, 0.135, 0.68, 10]} />
          </mesh>
          <mesh position={[0, 0.70, 0]} material={mats.hydrantRed}>
            <sphereGeometry args={[0.11, 10, 8]} />
          </mesh>
          <mesh position={[0, 0.46, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.hydrantRed}>
            <cylinderGeometry args={[0.05, 0.05, 0.32, 8]} />
          </mesh>
        </group>

        {/* Blowing Crumpled White Paper Ball in Take 1! */}
        {paperVisible && (
          <mesh
            position={[paperX, 0.11 + Math.abs(Math.sin(t * 7.5)) * 0.14, 0.55]}
            rotation={[t * 4, t * 5, 0]}
            material={mats.paperWhite}
          >
            <dodecahedronGeometry args={[0.11, 0]} />
          </mesh>
        )}

        {/* Parked Civilian Car across the street (adds depth during phone/cop shots!) */}
        <group position={[-4.6, -0.14, 6.8]} rotation={[0, 0.04, 0]}>
          <mesh position={[0, 0.48, 0]} material={mats.parkedCarTan}>
            <boxGeometry args={[3.2, 0.58, 1.5]} />
          </mesh>
          <mesh position={[-0.1, 0.96, 0]} material={mats.parkedCarTan}>
            <boxGeometry args={[1.65, 0.48, 1.32]} />
          </mesh>
          <mesh position={[-0.1, 0.96, 0]} material={mats.carGlass}>
            <boxGeometry args={[1.7, 0.34, 1.35]} />
          </mesh>
        </group>

        {/* Ugly Blocky Orange Dog Easter Egg! */}
        <UglyBlockyDog position={[-2.95, 0, -2.15]} rotY={0.55} t={t} />

        {/* HERO'S PITCH-BLACK FLAT SHADOW ON THE SIDEWALK (renderOrder=10 so additive light pool NEVER washes it out!) */}
        {streetShadowVisible && (
          <mesh
            position={[streetShadowAnchor[0] + 0.10, 0.032, streetShadowAnchor[1] + 0.92]}
            rotation={[-Math.PI / 2, 0, 0.12]}
            material={mats.shadowVictim}
            renderOrder={10}
          >
            <planeGeometry args={[0.92, 1.98]} />
          </mesh>
        )}

        {/* CRIME SCENE PROPS: White Chalk Outline, Markers 1/2/3, Orange Cones, Tape & Parked NOTARZT Van! */}
        {crimeSceneVisible && (
          <group>
            <mesh position={[0.10, 0.020, 0.92]} rotation={[-Math.PI / 2, 0, 0.12]} material={mats.chalk} renderOrder={2}>
              <planeGeometry args={[0.96, 2.04]} />
            </mesh>
            {/* Evidence Markers "1", "2", "3" */}
            <group position={[0.95, 0.13, 1.42]} rotation={[0, -0.4, 0]}>
              <mesh material={mats.marker1} castShadow>
                <coneGeometry args={[0.15, 0.26, 4]} />
              </mesh>
            </group>
            <group position={[-0.95, 0.13, 1.05]} rotation={[0, 0.45, 0]}>
              <mesh material={mats.marker2} castShadow>
                <coneGeometry args={[0.15, 0.26, 4]} />
              </mesh>
            </group>
            <group position={[0.72, 0.13, -0.35]} rotation={[0, 0.2, 0]}>
              <mesh material={mats.marker3} castShadow>
                <coneGeometry args={[0.14, 0.24, 4]} />
              </mesh>
            </group>
            {/* Bright Orange & White Traffic Cones */}
            {[
              [-2.25, 1.65],
              [1.85, 1.65],
            ].map(([cx, cz], i) => (
              <group key={`cone-${i}`} position={[cx, 0, cz]}>
                <mesh position={[0, 0.26, 0]} material={mats.coneOrange} castShadow>
                  <coneGeometry args={[0.16, 0.52, 10]} />
                </mesh>
                <mesh position={[0, 0.28, 0]} material={mats.coneWhite}>
                  <cylinderGeometry args={[0.078, 0.108, 0.10, 10]} />
                </mesh>
              </group>
            ))}
            {/* Yellow-and-Black "POLIZEI · ABSPERRUNG" Tape strung between poles */}
            {[-3.4, -0.6, 2.2, 4.6].map((px, i) => (
              <mesh key={i} position={[px, 0.56, -1.65]} material={mats.metalDark}>
                <cylinderGeometry args={[0.025, 0.025, 1.12, 8]} />
              </mesh>
            ))}
            <mesh position={[0.6, 0.96, -1.65]} material={mats.policeTape}>
              <planeGeometry args={[8.0, 0.15]} />
            </mesh>
            {/* Parked "NOTARZT" Ambulance Van waiting right beside the gurney on the right! */}
            <group position={[5.6, -0.14, 1.55]} rotation={[0, -0.35, 0]}>
              <mesh position={[0, 1.18, 0]} material={mats.ambulanceBody} castShadow>
                <boxGeometry args={[2.1, 2.15, 4.2]} />
              </mesh>
              <mesh position={[0, 0.72, 0]} material={mats.ambulanceStripe}>
                <boxGeometry args={[2.14, 0.26, 4.24]} />
              </mesh>
              <mesh position={[-1.07, 1.92, -0.2]} rotation={[0, -Math.PI / 2, 0]} material={mats.ambulanceSign}>
                <planeGeometry args={[2.2, 0.52]} />
              </mesh>
              <mesh position={[0, 2.34, -1.6]} material={flashPhase ? mats.beaconBlueOn : mats.beaconRedOn}>
                <boxGeometry args={[0.75, 0.16, 0.22]} />
              </mesh>
            </group>
          </group>
        )}

        {/* FLOATING "MORD" PLACARD ABOVE DIETRICH'S HEAD */}
        {murderSignVisible && (
          <group position={[0.0, 1.88, 0.04]} scale={[murderSignScale, murderSignScale, 1]}>
            <mesh material={mats.murderSign}>
              <planeGeometry args={[1.06, 0.35]} />
            </mesh>
          </group>
        )}

        {/* BRIGHT DETAILED POLICE CRUISER WITH VIVID FLASHING RED/BLUE LIGHTBAR */}
        {policeCarVisible && (
          <group position={[policeCarX, -0.14, 3.65]}>
            <mesh position={[0, 0.52, 0]} material={mats.carBody} castShadow receiveShadow>
              <boxGeometry args={[3.45, 0.62, 1.58]} />
            </mesh>
            <mesh position={[0, 0.52, -0.805]} rotation={[0, Math.PI, 0]} material={mats.carSide}>
              <planeGeometry args={[2.65, 0.54]} />
            </mesh>
            <mesh position={[0, 0.52, 0.805]} material={mats.carSide}>
              <planeGeometry args={[2.65, 0.54]} />
            </mesh>
            <mesh position={[-0.12, 1.06, 0]} material={mats.carBody} castShadow>
              <boxGeometry args={[1.76, 0.54, 1.38]} />
            </mesh>
            <mesh position={[-0.12, 1.06, 0]} material={mats.carGlass}>
              <boxGeometry args={[1.82, 0.38, 1.40]} />
            </mesh>
            {/* Glowing Headlights & Red Taillights */}
            <mesh position={[1.74, 0.52, -0.52]} material={mats.headlight}>
              <boxGeometry args={[0.05, 0.18, 0.26]} />
            </mesh>
            <mesh position={[1.74, 0.52, 0.52]} material={mats.headlight}>
              <boxGeometry args={[0.05, 0.18, 0.26]} />
            </mesh>
            <mesh position={[-1.74, 0.52, -0.52]} material={mats.taillight}>
              <boxGeometry args={[0.05, 0.18, 0.26]} />
            </mesh>
            <mesh position={[-1.74, 0.52, 0.52]} material={mats.taillight}>
              <boxGeometry args={[0.05, 0.18, 0.26]} />
            </mesh>
            {[
              [-1.08, 0.28, -0.76],
              [1.08, 0.28, -0.76],
              [-1.08, 0.28, 0.76],
              [1.08, 0.28, 0.76],
            ].map(([wx, wy, wz], i) => (
              <mesh key={i} position={[wx, wy, wz]} rotation={[Math.PI / 2, 0, 0]} material={mats.tire}>
                <cylinderGeometry args={[0.28, 0.28, 0.16, 12]} />
              </mesh>
            ))}
            <mesh position={[-0.12, 1.40, -0.26]} material={flashPhase ? mats.beaconRedOn : mats.beaconRedOff}>
              <boxGeometry args={[0.24, 0.16, 0.46]} />
            </mesh>
            <mesh position={[-0.12, 1.40, 0.26]} material={!flashPhase ? mats.beaconBlueOn : mats.beaconBlueOff}>
              <boxGeometry args={[0.24, 0.16, 0.46]} />
            </mesh>
            {/* Vivid Saturated Red/Blue Crime-Scene Wash splashing across sidewalk & chalk outline! */}
            <pointLight
              position={[-0.12, 1.55, -1.6]}
              color={flashPhase ? "#ff2638" : "#247cff"}
              intensity={6.8}
              distance={11.0}
              decay={2}
            />
          </group>
        )}

        {/* Street-side Gurney at end of Sequence 2 */}
        {streetGurneyVisible && (
          <ShadowGurney position={streetGurneyPos} rotY={-0.35} tex={tex} showOxygenMask={false} />
        )}
      </group>

      {/* ==================================================================== */}
      {/* SET B: BRIGHT COLORFUL HOSPITAL ER CORRIDOR + OPERATING ROOM         */}
      {/* ==================================================================== */}
      <group position={[HOSPITAL_OFFSET_X, 0, 0]}>
        {/* ---- B1: ER CORRIDOR (z = +5.0 .. +15.0) ---- */}
        <group position={[0, 0, 10.0]}>
          <mesh position={[0, -0.05, 0]} material={mats.hospFloor} receiveShadow>
            <boxGeometry args={[4.6, 0.1, 10.0]} />
          </mesh>
          <mesh position={[-0.45, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.hospRedStripe}>
            <planeGeometry args={[0.16, 9.8]} />
          </mesh>
          <mesh position={[-2.35, 1.75, 0]} material={mats.hospCorridorWall} receiveShadow>
            <boxGeometry args={[0.18, 3.5, 10.0]} />
          </mesh>
          <mesh position={[2.35, 1.75, 0]} material={mats.hospCorridorWall} receiveShadow>
            <boxGeometry args={[0.18, 3.5, 10.0]} />
          </mesh>
          <mesh position={[0, 3.45, 0]} material={mats.hospCeil}>
            <boxGeometry args={[4.8, 0.14, 10.0]} />
          </mesh>
          <mesh position={[0, 1.75, -4.9]} material={mats.hospCorridorWall}>
            <boxGeometry args={[4.8, 3.5, 0.2]} />
          </mesh>
          {/* Glowing Ceiling Panels */}
          <mesh position={[0, 3.36, 1.8]} rotation={[Math.PI / 2, 0, 0]} material={mats.fluorLight}>
            <planeGeometry args={[1.8, 0.58]} />
          </mesh>
          <mesh position={[0, 3.36, -1.6]} rotation={[Math.PI / 2, 0, 0]} material={mats.fluorLight}>
            <planeGeometry args={[1.8, 0.58]} />
          </mesh>
          {/* Wooden Waiting Bench on Right Side of Corridor (matching ref f53-f55!) */}
          <group position={[1.85, 0, 2.2]}>
            <mesh position={[0, 0.44, 0]} material={mats.benchWood} castShadow>
              <boxGeometry args={[0.52, 0.08, 1.85]} />
            </mesh>
            <mesh position={[0.22, 0.72, 0]} material={mats.benchWood}>
              <boxGeometry args={[0.08, 0.52, 1.85]} />
            </mesh>
            <mesh position={[0, 0.22, -0.75]} material={mats.metalDark}>
              <boxGeometry args={[0.42, 0.44, 0.08]} />
            </mesh>
            <mesh position={[0, 0.22, 0.75]} material={mats.metalDark}>
              <boxGeometry args={[0.42, 0.44, 0.08]} />
            </mesh>
          </group>
          {/* Red Fire Extinguisher mounted on Left Wall */}
          <mesh position={[-2.18, 1.15, 1.6]} material={mats.hydrantRed}>
            <cylinderGeometry args={[0.07, 0.07, 0.42, 10]} />
          </mesh>

          <pointLight position={[0, 2.95, 1.6]} color="#f4fff9" intensity={5.8} distance={11.0} decay={2} />

          {/* Glowing Green "NOTAUFNAHME" Sign */}
          <mesh position={[0, 2.66, -1.05]} material={mats.erSign}>
            <boxGeometry args={[2.25, 0.46, 0.12]} />
          </mesh>

          {/* Swinging Double ER Doors with Metallic Push-Bars & Glass Panes */}
          <group position={[-1.08, 0, -1.1]} rotation={[0, -erDoorOpen * 1.15, 0]}>
            <mesh position={[0.52, 1.18, 0]} material={mats.hospDoor}>
              <boxGeometry args={[1.02, 2.36, 0.08]} />
            </mesh>
            <mesh position={[0.52, 1.56, 0.045]} material={mats.hospGlass}>
              <planeGeometry args={[0.56, 0.72]} />
            </mesh>
            <mesh position={[0.52, 0.98, 0.055]} material={mats.orTableBase}>
              <boxGeometry args={[0.78, 0.07, 0.04]} />
            </mesh>
          </group>
          <group position={[1.08, 0, -1.1]} rotation={[0, erDoorOpen * 1.15, 0]}>
            <mesh position={[-0.52, 1.18, 0]} material={mats.hospDoor}>
              <boxGeometry args={[1.02, 2.36, 0.08]} />
            </mesh>
            <mesh position={[-0.52, 1.56, 0.045]} material={mats.hospGlass}>
              <planeGeometry args={[0.56, 0.72]} />
            </mesh>
            <mesh position={[-0.52, 0.98, 0.055]} material={mats.orTableBase}>
              <boxGeometry args={[0.78, 0.07, 0.04]} />
            </mesh>
          </group>

          <ShadowGurney position={[0, 0, erGurneyZ]} rotY={0} tex={tex} showOxygenMask={true} />
        </group>

        {/* ---- B2: VIBRANT AQUA-TURQUOISE OPERATING ROOM (z = -5.0 .. +4.8) ---- */}
        <group position={[0, 0, 0]}>
          <mesh position={[0, -0.05, 0]} material={mats.hospFloor} receiveShadow>
            <boxGeometry args={[8.4, 0.1, 9.6]} />
          </mesh>
          <mesh position={[0, 2.0, -3.2]} material={mats.hospWall} receiveShadow>
            <boxGeometry args={[8.4, 4.0, 0.2]} />
          </mesh>
          <mesh position={[-3.6, 2.0, 0]} material={mats.hospWall} receiveShadow>
            <boxGeometry args={[0.2, 4.0, 9.6]} />
          </mesh>
          <mesh position={[3.6, 2.0, 0]} material={mats.hospWall} receiveShadow>
            <boxGeometry args={[0.2, 4.0, 9.6]} />
          </mesh>
          <mesh position={[0, 3.9, 0]} material={mats.hospCeil}>
            <boxGeometry args={[8.4, 0.16, 9.6]} />
          </mesh>

          {/* OR Side Doorframe on Back-Right Wall */}
          <group position={[2.45, 0, -3.08]}>
            <mesh position={[0, 1.18, 0]} material={mats.hospDoorTrim}>
              <boxGeometry args={[1.18, 2.36, 0.08]} />
            </mesh>
            <mesh position={[0, 1.16, 0.04]} material={mats.hospDoor}>
              <boxGeometry args={[1.02, 2.24, 0.05]} />
            </mesh>
          </group>

          {/* Stainless Medical Trolley with Blue Sterile Canister & Surgical Tray (Left Side, matching ref!) */}
          <group position={[-2.15, 0, -1.75]}>
            <mesh position={[0, 0.50, 0]} material={mats.orCabinet} castShadow receiveShadow>
              <boxGeometry args={[0.74, 1.00, 0.56]} />
            </mesh>
            <mesh position={[0, 1.02, 0]} material={mats.orTableBase}>
              <boxGeometry args={[0.78, 0.05, 0.60]} />
            </mesh>
            {/* Blue sterile glass canister sitting on trolley! */}
            <mesh position={[-0.14, 1.18, 0]} material={mats.sterileJarBlue}>
              <cylinderGeometry args={[0.11, 0.11, 0.26, 12]} />
            </mesh>
            <mesh position={[-0.14, 1.32, 0]} material={mats.orTableBase}>
              <cylinderGeometry args={[0.12, 0.12, 0.04, 12]} />
            </mesh>
          </group>

          {/* Tall Chrome IV Drip Stand with Clear Fluid Bag */}
          <group position={[-1.55, 0, -2.35]}>
            <mesh position={[0, 1.05, 0]} material={mats.orTableBase}>
              <cylinderGeometry args={[0.018, 0.022, 2.1, 8]} />
            </mesh>
            <mesh position={[0, 0.04, 0]} material={mats.orTableBase}>
              <cylinderGeometry args={[0.26, 0.26, 0.05, 10]} />
            </mesh>
            <mesh position={[0.14, 1.92, 0]} material={mats.ivBag}>
              <boxGeometry args={[0.14, 0.24, 0.06]} />
            </mesh>
          </group>

          {/* Wall-Mounted Glowing EKG Heart-Rate Monitor + Round Wall Clock right beside it! */}
          <group position={[0.05, 2.26, -3.05]}>
            <mesh material={mats.ekgBezel}>
              <boxGeometry args={[1.38, 0.84, 0.12]} />
            </mesh>
            <mesh position={[0, 0, 0.068]} material={mats.ekgScreen}>
              <planeGeometry args={[1.26, 0.72]} />
            </mesh>
          </group>
          <mesh position={[1.18, 2.34, -3.06]} material={mats.wallClock}>
            <planeGeometry args={[0.52, 0.52]} />
          </mesh>

          {/* CENTER WHITE OPERATING TABLE */}
          <group position={[0, 0, 0.25]}>
            <mesh position={[0, 0.42, 0]} material={mats.orTableBase} castShadow>
              <boxGeometry args={[0.52, 0.84, 0.68]} />
            </mesh>
            <mesh position={[0, 0.04, 0]} material={mats.orTableBase}>
              <boxGeometry args={[0.92, 0.08, 1.18]} />
            </mesh>
            <mesh position={[0, 0.86, 0]} material={mats.orTableTop} castShadow receiveShadow>
              <boxGeometry args={[1.98, 0.10, 0.90]} />
            </mesh>
            {orShadowVisible && (
              <mesh position={[0.04, 0.925, 0]} rotation={[-Math.PI / 2, 0, -Math.PI / 2]} material={mats.shadowVictim}>
                <planeGeometry args={[0.78, 1.72]} />
              </mesh>
            )}
          </group>

          {/* DETAILED 6-POD ARTICULATED SURGICAL LAMP (Crisp glowing lenses, NO milky fog cone!) */}
          <group position={[0.32, 2.18, 0.12]} rotation={[0.18, 0, -0.22]}>
            <mesh position={[0.45, 0.95, 0]} rotation={[0, 0, -0.45]} material={mats.lampHousing}>
              <cylinderGeometry args={[0.042, 0.042, 1.9, 10]} />
            </mesh>
            <mesh position={[0, 0.08, 0]} material={mats.lampHousing} castShadow>
              <cylinderGeometry args={[0.38, 0.58, 0.14, 20]} />
            </mesh>
            {/* Central sterile pull handle */}
            <mesh position={[0, -0.10, 0]} material={mats.hospDoor}>
              <cylinderGeometry args={[0.025, 0.025, 0.20, 8]} />
            </mesh>
            {/* 6 Individual Surgical LED Lens Pods arranged in a ring + center! */}
            {[
              [0, 0],
              [0.28, 0],
              [-0.28, 0],
              [0.14, 0.24],
              [-0.14, 0.24],
              [0.14, -0.24],
              [-0.14, -0.24],
            ].map(([px, pz], i) => (
              <mesh
                key={i}
                position={[px, 0.002, pz]}
                rotation={[Math.PI / 2, 0, 0]}
                material={surgicalLampOn ? mats.lampPodOn : mats.lampOff}
              >
                <circleGeometry args={[0.105, 14]} />
              </mesh>
            ))}
          </group>

          {/* BALANCED DIM -> BLAZING BRIGHT OR LIGHT SWITCH! */}
          {/* Lamp OFF (s09): crisp readable cool-teal OR; Lamp ON (s10): 2.5x brighter sterile white flood! */}
          <pointLight
            position={[0.15, 2.35, 0.35]}
            color={surgicalLampOn ? "#ffffff" : "#8ad4cc"}
            intensity={surgicalLampOn ? 15.5 : 2.5}
            distance={12.0}
            decay={1.8}
          />
          <pointLight
            position={[-2.1, 2.3, 2.0]}
            color={surgicalLampOn ? "#e0fff8" : "#6ebdb5"}
            intensity={surgicalLampOn ? 5.8 : 1.9}
            distance={11.0}
            decay={2}
          />
          {surgicalLampOn && (
            <pointLight
              position={[1.45, 2.25, 1.35]}
              color="#ffffff"
              intensity={7.0}
              distance={9.5}
              decay={2}
            />
          )}
        </group>
      </group>
    </group>
  );
};
