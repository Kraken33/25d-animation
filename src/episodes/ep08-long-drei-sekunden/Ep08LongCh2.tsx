import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { useFrame, useThree } from "@react-three/fiber";
import { Subtitles } from "../../engine/Subtitles";
import { PostStack } from "../../engine/PostStack";
import { NOINK } from "../../engine/ink";
import { createLiveCharCard, type LiveCharCard } from "../../engine/liveChar";
import { applyKlausWorldShader, setKlausMood, type KlausMood } from "../../engine/klausShade";
import { createContactShadowTexture } from "../../engine/pbrTextures";
import { CAM_CURVES, handheld } from "../../engine/camCraft";
import {
  beatDoubleBlink,
  beatDoubleTake,
  beatLeanIn,
  beatStartle,
  composeCharMotion,
  idlePersonality,
} from "../../engine/charMotion";
import type { EpisodeRenderProps, WordTiming } from "../../engine/types";
import wordsCh2 from "../../../episodes/ep08-long-drei-sekunden/voice/words_ch2.json";
import {
  JONAS_47_CFG,
  JONAS_CFG,
  JONAS_PALE_CFG,
  JONAS_REAL_CFG,
  MARA_CFG,
  PASSERBY_1_CFG,
  PASSERBY_2_CFG,
} from "./cast";
import { BL8_CH2, createEp08Ch2Screens, inSpan, SL8_CH2 } from "./screens_ch2";
import { Ep08Ch2HudOverlays } from "./HudOverlaysCh2";

export const EP08_LONG_CH2_FRAMES = BL8_CH2.total_frames;
const WORDS = wordsCh2 as WordTiming[];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, p: number) => a + (b - a) * clamp01(p);
const spanP = (t: number, span: readonly [number, number]) =>
  clamp01((t - span[0]) / Math.max(1e-5, span[1] - span[0]));

function makeWorldMat(params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial(params);
  applyKlausWorldShader(m);
  return m;
}

const DUST_COUNT = 56;
const DUST_SEEDS = Array.from({ length: DUST_COUNT }, (_, i) => {
  const h = (k: number) => {
    const v = Math.sin(i * 131.7 + k * 293.1) * 43758.5453;
    return v - Math.floor(v);
  };
  return {
    x: (h(1) - 0.5) * 6.0,
    y: 0.35 + h(2) * 3.2,
    z: (h(3) - 0.5) * 14.0,
    sp: 0.16 + h(4) * 0.28,
    ph: h(5) * Math.PI * 2,
  };
});

/** SET 1: Indigo Mirror World Corridor with dynamic portal blackout states (3 -> 2 -> 1 -> 0) */
const MirrorWorldCh2Set: React.FC<{
  visible: boolean;
  mats: Record<string, THREE.Material>;
  signTex: THREE.CanvasTexture;
  activePortals: number; // 3 = all glowing, 2/1 = shutting off, 0 = pitch blackout
}> = ({ visible, mats, signTex, activePortals }) => {
  const portalGlow = (idx: number) => idx < activePortals;
  return (
    <group visible={visible}>
      <mesh position={[0, 0, -1.5]} rotation={[-Math.PI / 2, 0, 0]} material={mats.mwFloor} receiveShadow>
        <planeGeometry args={[14, 20]} />
      </mesh>
      <mesh position={[-3.4, 2.2, -1.5]} rotation={[0, Math.PI / 2, 0]} material={mats.mwWall} receiveShadow>
        <planeGeometry args={[20, 4.4]} />
      </mesh>
      <mesh position={[3.4, 2.2, -1.5]} rotation={[0, -Math.PI / 2, 0]} material={mats.mwWall} receiveShadow>
        <planeGeometry args={[20, 4.4]} />
      </mesh>
      <mesh position={[0, 2.2, -8.5]} material={mats.mwWall} receiveShadow>
        <planeGeometry args={[8.0, 4.4]} />
      </mesh>
      <mesh position={[0, 4.35, -1.5]} rotation={[Math.PI / 2, 0, 0]} material={mats.mwCeiling}>
        <planeGeometry args={[14, 20]} />
      </mesh>

      {/* 3 Pairs of Mirror Portal Monoliths along the walls */}
      {[-4.8, -1.8, 1.2].map((mz, idx) => {
        const lit = portalGlow(idx);
        return (
          <group key={idx}>
            {[-3.32, 3.32].map((mx, sideIdx) => (
              <group
                key={sideIdx}
                position={[mx, 1.55, mz]}
                rotation={[0, mx < 0 ? Math.PI / 2 : -Math.PI / 2, 0]}
              >
                <mesh material={mats.chrome}>
                  <boxGeometry args={[1.68, 2.58, 0.08]} />
                </mesh>
                <mesh
                  ref={(el) => {
                    if (el) el.layers.set(NOINK);
                  }}
                  position={[0, 0, 0.05]}
                >
                  <planeGeometry args={[1.48, 2.38]} />
                  <meshStandardMaterial
                    color={lit ? "#78d4e8" : "#080b12"}
                    emissive={lit ? "#256d8a" : "#000000"}
                    emissiveIntensity={lit ? 0.72 : 0.0}
                    roughness={lit ? 0.08 : 0.85}
                    metalness={lit ? 0.82 : 0.1}
                  />
                </mesh>
              </group>
            ))}
          </group>
        );
      })}

      {/* Reversed Glowing EXIT Sign */}
      <group position={[0, 3.05, -6.5]}>
        <mesh material={mats.clockHousing}>
          <boxGeometry args={[1.68, 0.54, 0.12]} />
        </mesh>
        <mesh
          ref={(el) => {
            if (el) el.layers.set(NOINK);
          }}
          position={[0, 0, 0.068]}
        >
          <planeGeometry args={[1.56, 0.46]} />
          <meshStandardMaterial
            map={signTex}
            emissiveMap={signTex}
            emissive="#6ee2ea"
            emissiveIntensity={activePortals > 0 ? 1.45 : 0.35}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* Overhead Light Bars */}
      {[-4.5, -1.5, 1.5].map((lz, i) => (
        <mesh key={i} position={[0, 4.24, lz]}>
          <boxGeometry args={[1.8, 0.06, 0.14]} />
          <meshStandardMaterial
            color={activePortals > 0 ? "#d8f8ff" : "#223044"}
            emissive={activePortals > 0 ? "#8be8ff" : "#182436"}
            emissiveIntensity={activePortals > 0 ? 1.55 : 0.3}
          />
        </mesh>
      ))}
    </group>
  );
};

/** SET 2: Apartment Hallway (Steam Mirror + Black Trash Bag Cover) & Midnight Phone Bedroom */
const ApartmentAndPhoneSet: React.FC<{
  visible: boolean;
  isBedroom: boolean;
  mats: Record<string, THREE.Material>;
  steamMirroredTex: THREE.CanvasTexture;
  steamNormalTex: THREE.CanvasTexture;
  phoneLockTex: THREE.CanvasTexture;
  trashBagCoverP: number; // 0 = uncovered, 1 = black plastic slammed completely over glass!
  showSteamText: boolean;
  showMirroredSteam: boolean;
}> = ({
  visible,
  isBedroom,
  mats,
  steamMirroredTex,
  steamNormalTex,
  phoneLockTex,
  trashBagCoverP,
  showSteamText,
  showMirroredSteam,
}) => (
  <group visible={visible}>
    {/* Dual-room apartment / bedroom floor & walls separated by glass at z = 0 */}
    <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={isBedroom ? mats.mwFloor : mats.woodFloor} receiveShadow>
      <planeGeometry args={[7.2, 8.2]} />
    </mesh>
    <mesh position={[0, 3.2, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.mwCeiling}>
      <planeGeometry args={[7.2, 8.2]} />
    </mesh>
    <mesh position={[-3.2, 1.6, 0]} rotation={[0, Math.PI / 2, 0]} material={isBedroom ? mats.bedroomWall : mats.hallWall} receiveShadow>
      <planeGeometry args={[8.2, 3.2]} />
    </mesh>
    <mesh position={[3.2, 1.6, 0]} rotation={[0, -Math.PI / 2, 0]} material={isBedroom ? mats.bedroomWall : mats.hallWall} receiveShadow>
      <planeGeometry args={[8.2, 3.2]} />
    </mesh>
    <mesh position={[0, 1.6, -3.6]} material={isBedroom ? mats.bedroomWall : mats.hallWall} receiveShadow>
      <planeGeometry args={[7.0, 3.2]} />
    </mesh>
    <mesh position={[0, 1.6, 3.6]} rotation={[0, Math.PI, 0]} material={mats.mwWall} receiveShadow>
      <planeGeometry args={[7.0, 3.2]} />
    </mesh>

    {/* Central Glass / Phone Divider Frame at z = 0 (keep BOTH mounted so WebGL textures stay bound!) */}
    <group visible={!isBedroom}>
      {/* Hallway Full-Length Mirror Frame */}
      <mesh position={[-2.1, 1.6, 0]} material={mats.hallWall}>
        <boxGeometry args={[2.2, 3.2, 0.10]} />
      </mesh>
      <mesh position={[2.1, 1.6, 0]} material={mats.hallWall}>
        <boxGeometry args={[2.2, 3.2, 0.10]} />
      </mesh>
      <mesh position={[0, 2.86, 0]} material={mats.hallWall}>
        <boxGeometry args={[2.4, 0.68, 0.10]} />
      </mesh>
      <mesh position={[0, 0.24, 0]} material={mats.hallWall}>
        <boxGeometry args={[2.4, 0.48, 0.10]} />
      </mesh>
      {/* Walnut frame bars */}
      <mesh position={[0, 2.52, 0]} material={mats.walnut}>
        <boxGeometry args={[2.12, 0.08, 0.14]} />
      </mesh>
      <mesh position={[0, 0.48, 0]} material={mats.walnut}>
        <boxGeometry args={[2.12, 0.08, 0.14]} />
      </mesh>
      <mesh position={[-1.02, 1.50, 0]} material={mats.walnut}>
        <boxGeometry args={[0.08, 2.12, 0.14]} />
      </mesh>
      <mesh position={[1.02, 1.50, 0]} material={mats.walnut}>
        <boxGeometry args={[0.08, 2.12, 0.14]} />
      </mesh>

      {/* Steamy Glass Plane with Finger-Traced "Я ЖИВОЙ · НЕ БЕЙ" */}
      <mesh
        visible={showSteamText}
        ref={(el) => {
          if (el) el.layers.set(NOINK);
        }}
        position={[0, 1.52, 0.01]}
        material={showMirroredSteam ? mats.steamMirroredMat : mats.steamNormalMat}
      >
        <planeGeometry args={[1.96, 1.18]} />
      </mesh>

      {/* Animated Black Plastic Trash Bag + Silver Duct Tape Strips Slamming Over Mirror! */}
      <group visible={trashBagCoverP > 0.01} position={[0, lerp(2.95, 1.50, trashBagCoverP), 0.03]}>
        <mesh material={mats.trashBag}>
          <boxGeometry args={[2.06, 2.04, 0.05]} />
        </mesh>
        {[-0.72, 0.72].map((tx, i) => (
          <group key={i}>
            <mesh position={[tx, 0.78, 0.032]} rotation={[0, 0, i === 0 ? 0.34 : -0.34]} material={mats.ductTape}>
              <boxGeometry args={[0.56, 0.11, 0.01]} />
            </mesh>
            <mesh position={[tx, -0.78, 0.032]} rotation={[0, 0, i === 0 ? -0.34 : 0.34]} material={mats.ductTape}>
              <boxGeometry args={[0.56, 0.11, 0.01]} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0, 0.034]} rotation={[0, 0, 0.62]} material={mats.ductTape}>
          <boxGeometry args={[1.95, 0.09, 0.01]} />
        </mesh>
        <mesh position={[0, 0, 0.036]} rotation={[0, 0, -0.62]} material={mats.ductTape}>
          <boxGeometry args={[1.95, 0.09, 0.01]} />
        </mesh>
      </group>
    </group>

    {/* Midnight Bedroom: Giant Smartphone Glass Window + Bed Silhouette Behind! */}
    <group visible={isBedroom}>
      <mesh position={[-1.95, 1.6, 0]} material={mats.clockHousing}>
        <boxGeometry args={[2.5, 3.2, 0.14]} />
      </mesh>
      <mesh position={[1.95, 1.6, 0]} material={mats.clockHousing}>
        <boxGeometry args={[2.5, 3.2, 0.14]} />
      </mesh>
      <mesh position={[0, 2.86, 0]} material={mats.clockHousing}>
        <boxGeometry args={[1.8, 0.68, 0.14]} />
      </mesh>
      <mesh position={[0, 0.22, 0]} material={mats.clockHousing}>
        <boxGeometry args={[1.8, 0.44, 0.14]} />
      </mesh>
      {/* Glowing cyan phone-screen border */}
      <mesh position={[0, 2.52, 0.04]}>
        <boxGeometry args={[1.48, 0.04, 0.06]} />
        <meshStandardMaterial color="#93c5fd" emissive="#3b82f6" emissiveIntensity={1.6} />
      </mesh>
      <mesh position={[0, 0.44, 0.04]}>
        <boxGeometry args={[1.48, 0.04, 0.06]} />
        <meshStandardMaterial color="#93c5fd" emissive="#3b82f6" emissiveIntensity={1.6} />
      </mesh>
      {/* Hoisted WebGL-safe Phone Lock-Screen Clock Overlay ("02:17") */}
      <mesh
        ref={(el) => {
          if (el) el.layers.set(NOINK);
        }}
        position={[0, 1.50, 0.015]}
        material={mats.phoneLockMat}
      >
        <planeGeometry args={[1.42, 2.02]} />
      </mesh>
      {/* Real-world Bedroom Bed behind the phone screen (z = -2.2) */}
      <group position={[0.0, 0.0, -2.2]}>
        <mesh position={[0, 0.34, 0]} material={mats.walnut} castShadow receiveShadow>
          <boxGeometry args={[2.35, 0.42, 1.55]} />
        </mesh>
        <mesh position={[0, 0.62, 0]} material={mats.blanketBlue} receiveShadow>
          <boxGeometry args={[2.22, 0.22, 1.44]} />
        </mesh>
        <mesh position={[-0.78, 0.78, 0]} material={mats.towelCream}>
          <boxGeometry args={[0.48, 0.16, 0.72]} />
        </mesh>
      </group>
    </group>
  </group>
);

/** SET 3: Infinite Double-Mirror Elevator Corridor (14 Recursive Lit Brass/Steel Frames!) */
const InfiniteElevatorSet: React.FC<{
  visible: boolean;
  mats: Record<string, THREE.Material>;
  panelTex: THREE.CanvasTexture;
  flickerCrimson: boolean;
  flickerPhase: number;
}> = ({ visible, mats, panelTex, flickerCrimson, flickerPhase }) => {
  const frames = Array.from({ length: 14 }, (_, i) => i);
  const barCol = flickerCrimson
    ? Math.sin(flickerPhase * 28) > -0.1
      ? "#ff3848"
      : "#6ee2ea"
    : "#9ceeff";
  const barInt = flickerCrimson ? (Math.sin(flickerPhase * 34) > 0 ? 2.2 : 0.45) : 1.55;

  return (
    <group visible={visible}>
      {/* Long glossy elevator tunnel floor & dark ceiling */}
      <mesh position={[0, 0, -11.0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.mwFloor} receiveShadow>
        <planeGeometry args={[3.6, 28]} />
      </mesh>
      <mesh position={[0, 3.05, -11.0]} rotation={[Math.PI / 2, 0, 0]} material={mats.mwCeiling}>
        <planeGeometry args={[3.6, 28]} />
      </mesh>
      <mesh position={[-1.72, 1.52, -11.0]} rotation={[0, Math.PI / 2, 0]} material={mats.elevSteel}>
        <planeGeometry args={[28, 3.1]} />
      </mesh>
      <mesh position={[1.72, 1.52, -11.0]} rotation={[0, -Math.PI / 2, 0]} material={mats.elevSteel}>
        <planeGeometry args={[28, 3.1]} />
      </mesh>

      {/* 14 Recursive Brass/Steel Elevator Mirror Portals receding into Infinity! */}
      {frames.map((i) => {
        const z = 1.6 - i * 1.75;
        return (
          <group key={i} position={[0, 0, z]}>
            {/* Left & Right brushed brass vertical pillars */}
            <mesh position={[-1.58, 1.50, 0]} material={mats.brass}>
              <boxGeometry args={[0.14, 3.02, 0.14]} />
            </mesh>
            <mesh position={[1.58, 1.50, 0]} material={mats.brass}>
              <boxGeometry args={[0.14, 3.02, 0.14]} />
            </mesh>
            {/* Top header lintel */}
            <mesh position={[0, 2.94, 0]} material={mats.brass}>
              <boxGeometry args={[3.30, 0.16, 0.16]} />
            </mesh>
            {/* Glowing ceiling light tube per reflection depth */}
            <mesh position={[0, 2.82, 0]}>
              <boxGeometry args={[2.1, 0.05, 0.10]} />
              <meshStandardMaterial color={barCol} emissive={barCol} emissiveIntensity={barInt} />
            </mesh>
            {/* Side handrails */}
            <mesh position={[-1.52, 0.96, -0.85]} material={mats.chrome}>
              <boxGeometry args={[0.06, 0.05, 1.68]} />
            </mesh>
            <mesh position={[1.52, 0.96, -0.85]} material={mats.chrome}>
              <boxGeometry args={[0.06, 0.05, 1.68]} />
            </mesh>
          </group>
        );
      })}

      {/* Elevator Floor Indicator "ЛИФТ · 07" above entrance */}
      <group position={[0, 2.66, 1.68]}>
        <mesh material={mats.clockHousing}>
          <boxGeometry args={[1.04, 0.34, 0.08]} />
        </mesh>
        <mesh
          ref={(el) => {
            if (el) el.layers.set(NOINK);
          }}
          position={[0, 0, 0.046]}
        >
          <planeGeometry args={[0.96, 0.28]} />
          <meshStandardMaterial
            map={panelTex}
            emissiveMap={panelTex}
            emissive="#ff5a44"
            emissiveIntensity={1.55}
            roughness={0.2}
          />
        </mesh>
      </group>
    </group>
  );
};

const Ep08Ch2Scene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const { camera, scene } = useThree();
  const screens = useMemo(() => createEp08Ch2Screens(), []);
  const contactTex = useMemo(() => createContactShadowTexture(), []);

  const mats = useMemo(() => {
    return {
      mwWall: makeWorldMat({ map: screens.mirrorWorldTileTex, roughness: 0.56, metalness: 0.12 }),
      mwFloor: makeWorldMat({ map: screens.mirrorWorldFloorTex, roughness: 0.34, metalness: 0.22 }),
      mwCeiling: makeWorldMat({ color: "#121b2c", roughness: 0.88 }),
      hallWall: makeWorldMat({ color: "#c9beb0", roughness: 0.80 }),
      bedroomWall: makeWorldMat({ color: "#1d2638", roughness: 0.86 }),
      woodFloor: makeWorldMat({ color: "#684a34", roughness: 0.68 }),
      walnut: makeWorldMat({ color: "#4e3322", roughness: 0.72 }),
      blanketBlue: makeWorldMat({ color: "#2d4366", roughness: 0.88 }),
      towelCream: makeWorldMat({ color: "#e8e2d6", roughness: 0.88 }),
      chrome: makeWorldMat({ color: "#cfd8e2", roughness: 0.20, metalness: 0.80 }),
      brass: makeWorldMat({ color: "#caa04c", roughness: 0.32, metalness: 0.72 }),
      elevSteel: makeWorldMat({ color: "#2a3345", roughness: 0.36, metalness: 0.68 }),
      clockHousing: makeWorldMat({ color: "#111622", roughness: 0.45 }),
      trashBag: makeWorldMat({ color: "#1d222e", roughness: 0.24, metalness: 0.28 }),
      ductTape: makeWorldMat({ color: "#c2ccd6", roughness: 0.34, metalness: 0.42 }),
      hammerWood: makeWorldMat({ color: "#8c5730", roughness: 0.68 }),
      hammerSteel: makeWorldMat({ color: "#a4b2c4", roughness: 0.25, metalness: 0.82 }),
      scarMat: new THREE.MeshBasicMaterial({
        map: screens.scarDecalTex,
        transparent: true,
        depthWrite: false,
      }),
      steamMirroredMat: new THREE.MeshBasicMaterial({
        map: screens.steamMsgMirroredTex,
        transparent: true,
        opacity: 0.90,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      steamNormalMat: new THREE.MeshBasicMaterial({
        map: screens.steamMsgNormalTex,
        transparent: true,
        opacity: 0.90,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      phoneLockMat: new THREE.MeshBasicMaterial({
        map: screens.phoneLockTex,
        transparent: true,
        opacity: 0.36,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      shadowMat: new THREE.MeshBasicMaterial({
        map: contactTex,
        transparent: true,
        opacity: 0.86,
        depthWrite: false,
      }),
    };
  }, [screens, contactTex]);

  const chars = useMemo(() => {
    return {
      jonasCard: createLiveCharCard(JONAS_CFG, 1.0, true),
      reflCard: createLiveCharCard(JONAS_REAL_CFG, 1.0, true),
      reflPaleCard: createLiveCharCard(JONAS_PALE_CFG, 1.0, true),
      copy47Card: createLiveCharCard(JONAS_47_CFG, 1.0, true),
      maraCard: createLiveCharCard(MARA_CFG, 1.0, true),
      pass1Card: createLiveCharCard(PASSERBY_1_CFG, 1.0, true),
      pass2Card: createLiveCharCard(PASSERBY_2_CFG, 1.0, true),
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
      Object.values(chars).forEach((c) => c.dispose());
      contactTex.dispose();
    };
  }, [mats, chars, contactTex]);

  // Refs
  const jonasGroupRef = useRef<THREE.Group>(null);
  const jonasPlaneRef = useRef<THREE.Mesh>(null);
  const reflGroupRef = useRef<THREE.Group>(null);
  const reflPlaneRef = useRef<THREE.Mesh>(null);
  const copy47GroupRef = useRef<THREE.Group>(null);
  const copy47BillboardRef = useRef<THREE.Group>(null);
  const copy47HammerRef = useRef<THREE.Group>(null);
  const copy47ScarRef = useRef<THREE.Mesh>(null);
  const maraGroupRef = useRef<THREE.Group>(null);
  const maraPlaneRef = useRef<THREE.Mesh>(null);
  const pass1GroupRef = useRef<THREE.Group>(null);
  const pass1PlaneRef = useRef<THREE.Mesh>(null);
  const pass2GroupRef = useRef<THREE.Group>(null);
  const pass2PlaneRef = useRef<THREE.Mesh>(null);
  const tunnelCopiesRef = useRef<THREE.Group>(null);
  const dustGeoRef = useRef<THREE.BufferGeometry>(null);

  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const accentLightRef = useRef<THREE.PointLight>(null);
  const crimsonLightRef = useRef<THREE.PointLight>(null);

  // Determine active 3D set
  const inApartment =
    t >= BL8_CH2.c2_l1_steam && t < BL8_CH2.c2_l1_blackout;
  const inBedroom =
    t >= BL8_CH2.c2_l2_phone && t < SL8_CH2.c2_mara_rule2[0];
  const inElevator =
    t >= BL8_CH2.c2_l3_enter && t < BL8_CH2.c2_l3_yank;
  const inMirrorWorld =
    !inApartment && !inBedroom && !inElevator && !inSpan(t, SL8_CH2.c2_title_card);

  // Mirror portal blackout progression (3 -> 2 -> 1 -> 0)
  let activePortals = 3;
  if (inSpan(t, SL8_CH2.c2_blackout_1)) activePortals = 2;
  else if (inSpan(t, SL8_CH2.c2_blackout_2)) activePortals = 1;
  else if (
    inSpan(t, SL8_CH2.c2_blackout_dark) ||
    inSpan(t, SL8_CH2.c2_dark_rule1) ||
    inSpan(t, SL8_CH2.c2_mara_rule1_cu)
  ) {
    activePortals = 0;
  } else if (t >= BL8_CH2.c2_l3_yank) {
    activePortals = 1;
  }

  // Trash bag slam progress during c2_real_bags
  const trashBagCoverP = inSpan(t, SL8_CH2.c2_real_bags)
    ? CAM_CURVES.heavy(spanP(t, SL8_CH2.c2_real_bags))
    : 0;

  const flickerCrimson =
    inSpan(t, SL8_CH2.c2_lights_flicker) ||
    inSpan(t, SL8_CH2.c2_47_freeze_sil) ||
    inSpan(t, SL8_CH2.c2_47_scar_cu) ||
    inSpan(t, SL8_CH2.c2_47_hammer_lift) ||
    inSpan(t, SL8_CH2.c2_47_charge) ||
    inSpan(t, SL8_CH2.c2_jonas_terror);

  useFrame(() => {
    const pCam = camera as THREE.PerspectiveCamera;
    const CHAR_H = 1.72;
    const CHAR_Y = CHAR_H * 0.5;

    // 1. Lighting & Klaus Mood
    let bgHex = "#101e36";
    let fogDens = 0.026;
    let klausMood: KlausMood = "neon_city";
    let keyCol = "#bde6ff";
    let keyInt = 1.28;
    let hemiSky = "#7ab2e6";
    let hemiGnd = "#243a5e";
    let hemiInt = 0.94;
    let accCol = "#6ee2ea";
    let accInt = 1.25;
    let crimInt = 0.0;

    if (inElevator) {
      bgHex = flickerCrimson ? "#160a14" : "#0b1424";
      fogDens = 0.052;
      klausMood = flickerCrimson ? "cold_shock" : "night_yard";
      keyCol = flickerCrimson ? "#ffb8be" : "#cbeeff";
      keyInt = flickerCrimson ? 1.15 : 1.38;
      hemiSky = flickerCrimson ? "#7a3048" : "#5e90c0";
      hemiGnd = "#141c2c";
      hemiInt = 0.85;
      accCol = flickerCrimson ? "#ff3848" : "#6ee2ea";
      accInt = 2.0;
      crimInt = flickerCrimson ? 2.8 : 0.0;
    } else if (inApartment) {
      bgHex = "#1a2030";
      fogDens = 0.018;
      klausMood = "living_room";
      keyCol = "#ffe8c6";
      keyInt = 1.65;
      hemiSky = "#c8d6e8";
      hemiGnd = "#5c4a3a";
      hemiInt = 0.88;
      accCol = "#a8d8ff";
      accInt = 1.0;
    } else if (inBedroom) {
      bgHex = "#080d1a";
      fogDens = 0.028;
      klausMood = "night_yard";
      keyCol = "#78a8e8";
      keyInt = 1.05;
      hemiSky = "#3a5c90";
      hemiGnd = "#101828";
      hemiInt = 0.72;
      accCol = inSpan(t, SL8_CH2.c2_granite_slam) || inSpan(t, SL8_CH2.c2_red_locked) ? "#ff3044" : "#4a9eff";
      accInt = 2.4;
      crimInt = inSpan(t, SL8_CH2.c2_granite_slam) || inSpan(t, SL8_CH2.c2_red_locked) ? 2.4 : 0.0;
    } else if (activePortals === 0) {
      bgHex = "#050810";
      fogDens = 0.048;
      klausMood = "night_yard";
      keyInt = 0.55;
      hemiInt = 0.45;
      accCol = "#6ee2ea";
      accInt = 2.2;
    }

    setKlausMood(klausMood);
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, fogDens);
    if (keyLightRef.current) {
      keyLightRef.current.color.set(keyCol);
      keyLightRef.current.intensity = keyInt;
    }
    if (hemiLightRef.current) {
      hemiLightRef.current.color.set(hemiSky);
      hemiLightRef.current.groundColor.set(hemiGnd);
      hemiLightRef.current.intensity = hemiInt;
    }
    if (accentLightRef.current) {
      accentLightRef.current.color.set(accCol);
      accentLightRef.current.intensity = accInt;
    }
    if (crimsonLightRef.current) {
      crimsonLightRef.current.intensity = crimInt;
    }

    // 2. Dust Particles
    if (dustGeoRef.current) {
      const pos = dustGeoRef.current.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < DUST_COUNT; i++) {
        const d = DUST_SEEDS[i];
        pos.setXYZ(
          i,
          d.x + Math.sin(t * d.sp + d.ph) * 0.22,
          d.y + Math.cos(t * d.sp * 0.8 + d.ph) * 0.14,
          d.z + Math.sin(t * d.sp * 0.6 + d.ph * 2) * 0.25
        );
      }
      pos.needsUpdate = true;
    }

    // 3. Defaults
    let camX = 0.0;
    let camY = 1.38;
    let camZ = 2.65;
    let lookX = 0.0;
    let lookY = 1.28;
    let lookZ = -1.0;
    let fov = 40;
    let rollZ = 0;

    let jonasVis = true;
    let reflVis = false;
    let copy47Vis = false;
    let maraVis = false;
    let pass1Vis = false;
    let pass2Vis = false;
    let showTunnelCopies = false;

    let jPos: [number, number, number] = [0.6, 0, 0.5];
    let rPos: [number, number, number] = [0.0, 0, -1.4];
    let c47Pos: [number, number, number] = [0.0, 0, -9.5];
    let mPos: [number, number, number] = [-0.8, 0, -0.5];

    let rUsePale = false;
    let jExpr: Parameters<LiveCharCard["update"]>[0]["expr"] = "neutral";
    let rExpr: Parameters<LiveCharCard["update"]>[0]["expr"] = "neutral";
    let c47Expr: Parameters<LiveCharCard["update"]>[0]["expr"] = "angry_scowl";
    let mExpr: Parameters<LiveCharCard["update"]>[0]["expr"] = "warm_smirk";

    let jPose: Parameters<LiveCharCard["update"]>[0]["armPose"] = "idle";
    let rPose: Parameters<LiveCharCard["update"]>[0]["armPose"] = "idle";
    let c47Pose: Parameters<LiveCharCard["update"]>[0]["armPose"] = "raise_right";
    let mPose: Parameters<LiveCharCard["update"]>[0]["armPose"] = "hips";

    let jView: Parameters<LiveCharCard["update"]>[0]["view"] = "three_quarter";
    let rView: Parameters<LiveCharCard["update"]>[0]["view"] = "three_quarter";
    let mView: Parameters<LiveCharCard["update"]>[0]["view"] = "three_quarter";
    let jPosture: Parameters<LiveCharCard["update"]>[0]["posture"] = "standing";
    let rPosture: Parameters<LiveCharCard["update"]>[0]["posture"] = "standing";
    let jFacing: 1 | -1 = 1;
    let jWalk = 0;
    let c47Walk = 0;
    let c47HammerAng = 0.25;
    let showScarDecal = false;

    let jMotion = composeCharMotion(idlePersonality(t, "nervous", 11));
    let mMotion = composeCharMotion(idlePersonality(t, "confident", 77));

    // =========================================================================
    // 4. CHAPTER 2 SHOT-BY-SHOT 16:9 CHOREOGRAPHY
    // =========================================================================

    // --- ACT 2A: MIRROR WORLD CORRIDOR & MARA (2.20 .. 32.67s) ---
    if (inSpan(t, SL8_CH2.c2_corridor_wide)) {
      const p = spanP(t, SL8_CH2.c2_corridor_wide);
      jPos = [0.75, 0, 0.55];
      jView = "back_three_quarter";
      jExpr = "shock";
      maraVis = true;
      mPos = [-0.85, 0, -0.75];
      mExpr = "warm_smirk";
      camX = lerp(0.25, -0.15, p);
      camY = 1.55;
      camZ = lerp(2.85, 3.35, p);
      lookX = 0.0;
      lookY = 1.38;
      lookZ = -2.4;
      fov = 44;
    } else if (inSpan(t, SL8_CH2.c2_puppets_walk)) {
      const p = spanP(t, SL8_CH2.c2_puppets_walk);
      jonasVis = false;
      pass1Vis = true;
      pass2Vis = true;
      const walkX = lerp(-1.8, 0.8, p);
      if (pass1GroupRef.current) pass1GroupRef.current.position.set(walkX, 0, -2.4);
      if (pass2GroupRef.current) pass2GroupRef.current.position.set(walkX + 1.35, 0, -3.6);
      chars.pass1Card.update({ view: "profile", facing: 1, walkPhase: p * 4.5, expr: "deadpan", liveTime: t, liveSeed: 1 });
      chars.pass2Card.update({ view: "profile", facing: 1, walkPhase: p * 4.5, expr: "deadpan", liveTime: t, liveSeed: 2 });
      camX = 0.0;
      camY = 1.32;
      camZ = 1.25;
      lookX = walkX + 0.55;
      lookY = 1.22;
      lookZ = -2.8;
      fov = 42;
    } else if (inSpan(t, SL8_CH2.c2_puppets_cu)) {
      const p = spanP(t, SL8_CH2.c2_puppets_cu);
      jPos = [0.15, 0, 0.45];
      jExpr = "shock";
      jMotion = composeCharMotion(idlePersonality(t, "nervous", 14), beatDoubleTake(t - (SL8_CH2.c2_puppets_cu[0] + 0.3)));
      camX = 0.55;
      camY = 1.32;
      camZ = lerp(2.05, 1.68, p);
      lookX = 0.15;
      lookY = 1.28;
      lookZ = 0.45;
      fov = 34;
    } else if (inSpan(t, SL8_CH2.c2_mara_snap)) {
      const p = spanP(t, SL8_CH2.c2_mara_snap);
      jonasVis = false;
      maraVis = true;
      mPos = [-0.25, 0, -0.65];
      mExpr = "talking";
      mPose = "raise_right";
      camX = lerp(-0.85, -0.52, p);
      camY = 1.34;
      camZ = 1.32;
      lookX = -0.25;
      lookY = 1.26;
      lookZ = -0.65;
      fov = 36;
    } else if (inSpan(t, SL8_CH2.c2_mara_cu)) {
      const p = spanP(t, SL8_CH2.c2_mara_cu);
      jonasVis = false;
      maraVis = true;
      mPos = [0.05, 0, -0.85];
      mExpr = "sad_plead";
      mPose = "idle";
      mMotion = composeCharMotion(idlePersonality(t, "calm", 78), beatDoubleBlink(t - (SL8_CH2.c2_mara_cu[0] + 1.2)));
      camX = 0.42;
      camY = 1.30;
      camZ = lerp(0.95, 0.62, p);
      lookX = 0.05;
      lookY = 1.26;
      lookZ = -0.85;
      fov = 32;
    } else if (inSpan(t, SL8_CH2.c2_mara_portals)) {
      const p = spanP(t, SL8_CH2.c2_mara_portals);
      jPos = [0.85, 0, 0.35];
      jExpr = "neutral";
      maraVis = true;
      mPos = [-0.95, 0, -0.65];
      mExpr = "talking";
      mPose = "point";
      camX = lerp(-0.15, 0.18, p);
      camY = 1.44;
      camZ = 2.85;
      lookX = -0.10;
      lookY = 1.32;
      lookZ = -1.2;
      fov = 44;
    } else if (inSpan(t, SL8_CH2.c2_jonas_defiant)) {
      const p = spanP(t, SL8_CH2.c2_jonas_defiant);
      jPos = [0.10, 0, 0.25];
      jExpr = "angry_scowl";
      jPose = "hips";
      jMotion = composeCharMotion(idlePersonality(t, "confident", 19), beatLeanIn(t - (SL8_CH2.c2_jonas_defiant[0] + 0.5), 1));
      camX = -0.45;
      camY = 1.32;
      camZ = lerp(1.95, 1.55, p);
      lookX = 0.10;
      lookY = 1.28;
      lookZ = 0.25;
      fov = 34;
    }

    // --- ACT 2B: LOOPHOLE #1 — STEAM MESSAGE & TRASH BAG BLACKOUT (32.67 .. 61.96s) ---
    else if (inSpan(t, SL8_CH2.c2_portal_open)) {
      const p = spanP(t, SL8_CH2.c2_portal_open);
      jPos = [0.75, 0, -0.25];
      jView = "profile";
      jFacing = -1;
      jExpr = "eager_grin";
      maraVis = true;
      mPos = [-0.75, 0, -1.25];
      mPose = "point";
      mExpr = "neutral";
      camX = 0.25;
      camY = 1.42;
      camZ = lerp(2.55, 1.85, p);
      lookX = -1.2;
      lookY = 1.38;
      lookZ = -1.8;
      fov = 44;
    } else if (inSpan(t, SL8_CH2.c2_steam_write)) {
      const p = spanP(t, SL8_CH2.c2_steam_write);
      jPos = [0.22, 0, 0.92];
      jView = "back_three_quarter";
      jPose = "reach_button";
      camX = lerp(1.25, 0.85, p);
      camY = 1.48;
      camZ = 2.15;
      lookX = 0.0;
      lookY = 1.48;
      lookZ = 0.0;
      fov = 40;
    } else if (inSpan(t, SL8_CH2.c2_steam_macro)) {
      const p = spanP(t, SL8_CH2.c2_steam_macro);
      jonasVis = false;
      camX = lerp(-0.15, 0.12, p);
      camY = 1.52;
      camZ = -1.75;
      lookX = 0.0;
      lookY = 1.52;
      lookZ = 0.0;
      fov = 38;
    } else if (inSpan(t, SL8_CH2.c2_real_arrives)) {
      const p = spanP(t, SL8_CH2.c2_real_arrives);
      jonasVis = false;
      reflVis = true;
      rPos = [lerp(1.4, 0.15, CAM_CURVES.land(p)), 0, -1.55];
      rExpr = p > 0.55 ? "shock" : "neutral";
      camX = 0.85;
      camY = 1.44;
      camZ = 1.35;
      lookX = 0.15;
      lookY = 1.40;
      lookZ = -1.25;
      fov = 42;
    } else if (inSpan(t, SL8_CH2.c2_real_horror)) {
      const p = spanP(t, SL8_CH2.c2_real_horror);
      jonasVis = false;
      reflVis = true;
      rUsePale = true;
      rPos = [0.05, 0, -1.52];
      rExpr = "angry_panic";
      rPose = "yank_back";
      camX = 0.12;
      camY = 1.34;
      camZ = lerp(0.15, -0.22, p);
      lookX = 0.05;
      lookY = 1.30;
      lookZ = -1.52;
      fov = 32;
      rollZ = -0.05;
    } else if (inSpan(t, SL8_CH2.c2_real_bags)) {
      const p = spanP(t, SL8_CH2.c2_real_bags);
      jonasVis = false;
      reflVis = true;
      rUsePale = true;
      rPos = [0.0, 0, -1.15];
      rExpr = "angry_panic";
      rPose = "shove_both";
      camX = 0.55;
      camY = 1.48;
      camZ = lerp(2.65, 2.25, p);
      lookX = 0.0;
      lookY = 1.48;
      lookZ = 0.0;
      fov = 44;
    } else if (inSpan(t, SL8_CH2.c2_blackout_1) || inSpan(t, SL8_CH2.c2_blackout_2) || inSpan(t, SL8_CH2.c2_blackout_dark)) {
      jPos = [0.45, 0, 0.55];
      jExpr = "shock";
      maraVis = true;
      mPos = [-0.95, 0, -0.55];
      mExpr = "deadpan";
      camX = 0.0;
      camY = 1.50;
      camZ = 2.95;
      lookX = -0.10;
      lookY = 1.38;
      lookZ = -1.8;
      fov = 46;
    }

    // --- ACT 2C: LOOPHOLE #2 — MIDNIGHT PHONE & GRANITE SLAM (61.96 .. 90.98s) ---
    else if (inSpan(t, SL8_CH2.c2_dark_rule1)) {
      const p = spanP(t, SL8_CH2.c2_dark_rule1);
      jPos = [0.75, 0, 0.35];
      jExpr = "sad_plead";
      maraVis = true;
      mPos = [-0.75, 0, -0.45];
      mExpr = "talking";
      camX = lerp(0.15, -0.15, p);
      camY = 1.38;
      camZ = 2.45;
      lookX = -0.15;
      lookY = 1.28;
      lookZ = -0.35;
      fov = 40;
    } else if (inSpan(t, SL8_CH2.c2_mara_rule1_cu)) {
      const p = spanP(t, SL8_CH2.c2_mara_rule1_cu);
      jonasVis = false;
      maraVis = true;
      mPos = [0.0, 0, -0.65];
      mExpr = "deadpan";
      mPose = "hips";
      camX = 0.32;
      camY = 1.30;
      camZ = lerp(0.95, 0.65, p);
      lookX = 0.0;
      lookY = 1.26;
      lookZ = -0.65;
      fov = 32;
    } else if (inSpan(t, SL8_CH2.c2_phone_spot)) {
      const p = spanP(t, SL8_CH2.c2_phone_spot);
      jPos = [0.25, 0, lerp(1.95, 1.15, p)];
      jView = "back_three_quarter";
      jWalk = p * 2.4;
      camX = 1.05;
      camY = 1.44;
      camZ = 2.45;
      lookX = 0.0;
      lookY = 1.38;
      lookZ = 0.0;
      fov = 42;
    } else if (inSpan(t, SL8_CH2.c2_bedroom_sleep)) {
      const p = spanP(t, SL8_CH2.c2_bedroom_sleep);
      jonasVis = false;
      reflVis = true;
      rPos = [0.0, 0.32, -2.15];
      rPosture = "lying";
      rExpr = "eyes_closed";
      camX = lerp(-0.18, 0.18, p);
      camY = 1.48;
      camZ = 1.65;
      lookX = 0.0;
      lookY = 1.15;
      lookZ = -2.15;
      fov = 38;
    } else if (inSpan(t, SL8_CH2.c2_shoulder_run)) {
      const p = spanP(t, SL8_CH2.c2_shoulder_run);
      reflVis = true;
      rPos = [0.0, 0.32, -2.15];
      rPosture = "lying";
      rExpr = "eyes_closed";
      jPos = [0.0, 0, lerp(1.95, 0.42, CAM_CURVES.rushIn(p))];
      jView = "profile";
      jFacing = -1;
      jWalk = p * 4.5;
      jExpr = "angry_scowl";
      camX = 1.95;
      camY = 1.34;
      camZ = 0.85;
      lookX = 0.0;
      lookY = 1.24;
      lookZ = 0.65;
      fov = 42;
    } else if (inSpan(t, SL8_CH2.c2_granite_slam)) {
      const p = spanP(t, SL8_CH2.c2_granite_slam);
      jPos = [0.0, 0, lerp(0.45, 1.55, CAM_CURVES.land(p))];
      jExpr = "angry_panic";
      jPose = "tumble_back";
      camX = 1.55;
      camY = 1.28;
      camZ = 1.65;
      lookX = 0.0;
      lookY = 1.24;
      lookZ = 0.85;
      fov = 40;
      rollZ = (1 - p) * 0.09;
    } else if (inSpan(t, SL8_CH2.c2_red_locked)) {
      const p = spanP(t, SL8_CH2.c2_red_locked);
      jPos = [0.0, 0, 1.45];
      jPosture = "kneeling";
      jExpr = "shock";
      camX = lerp(0.85, 0.45, p);
      camY = 1.05;
      camZ = 2.45;
      lookX = 0.0;
      lookY = 1.12;
      lookZ = 0.35;
      fov = 42;
    } else if (inSpan(t, SL8_CH2.c2_mara_rule2)) {
      const p = spanP(t, SL8_CH2.c2_mara_rule2);
      jPos = [0.85, 0, 0.55];
      jPosture = "kneeling";
      jExpr = "sad_plead";
      maraVis = true;
      mPos = [-0.75, 0, -0.55];
      mExpr = "talking";
      mPose = "hips";
      camX = 0.15;
      camY = 1.30;
      camZ = lerp(2.55, 2.25, p);
      lookX = -0.15;
      lookY = 1.18;
      lookZ = -0.25;
      fov = 42;
    }

    // --- ACT 2D: LOOPHOLE #3 — INFINITE ELEVATOR & COPY #47 (90.98 .. 152.66s) ---
    else if (inSpan(t, SL8_CH2.c2_jonas_eureka) || inSpan(t, SL8_CH2.c2_jonas_stack_cu)) {
      const p = spanP(t, inSpan(t, SL8_CH2.c2_jonas_eureka) ? SL8_CH2.c2_jonas_eureka : SL8_CH2.c2_jonas_stack_cu);
      jPos = [0.10, 0, 0.35];
      jExpr = "amazed_smile";
      jPose = "point";
      camX = -0.35;
      camY = 1.32;
      camZ = lerp(1.92, 1.42, p);
      lookX = 0.10;
      lookY = 1.28;
      lookZ = 0.35;
      fov = 32;
    } else if (inSpan(t, SL8_CH2.c2_mara_fear_cu)) {
      const p = spanP(t, SL8_CH2.c2_mara_fear_cu);
      jonasVis = false;
      maraVis = true;
      mPos = [0.0, 0, -0.65];
      mExpr = "shock";
      mPose = "shove_both";
      mMotion = composeCharMotion(idlePersonality(t, "nervous", 82), beatStartle(t - (SL8_CH2.c2_mara_fear_cu[0] + 0.15)));
      camX = 0.28;
      camY = 1.30;
      camZ = lerp(0.95, 0.60, p);
      lookX = 0.0;
      lookY = 1.26;
      lookZ = -0.65;
      fov = 30;
    } else if (inSpan(t, SL8_CH2.c2_mara_grab)) {
      const p = spanP(t, SL8_CH2.c2_mara_grab);
      jPos = [lerp(0.25, 1.15, p), 0, 0.15];
      jView = "profile";
      jFacing = 1;
      jWalk = p * 3.0;
      jExpr = "angry_scowl";
      maraVis = true;
      mPos = [-0.55, 0, 0.05];
      mExpr = "angry_panic";
      mPose = "reach_button";
      camX = 0.15;
      camY = 1.38;
      camZ = 2.65;
      lookX = 0.25;
      lookY = 1.28;
      lookZ = 0.05;
      fov = 44;
    } else if (inSpan(t, SL8_CH2.c2_elevator_dive)) {
      const p = spanP(t, SL8_CH2.c2_elevator_dive);
      jPos = [0.0, 0, lerp(2.2, 0.65, CAM_CURVES.land(p))];
      jView = "back_three_quarter";
      jWalk = p * 3.0;
      showTunnelCopies = true;
      camX = 0.0;
      camY = 1.48;
      camZ = lerp(3.4, 2.35, p);
      lookX = 0.0;
      lookY = 1.38;
      lookZ = -8.0;
      fov = 48;
    } else if (inSpan(t, SL8_CH2.c2_tunnel_wide) || inSpan(t, SL8_CH2.c2_tunnel_cascade)) {
      const p = spanP(t, [SL8_CH2.c2_tunnel_wide[0], SL8_CH2.c2_tunnel_cascade[1]]);
      jPos = [0.35, 0, 0.55];
      jView = "back_three_quarter";
      jPose = p > 0.45 ? "raise_right" : "idle";
      showTunnelCopies = true;
      camX = lerp(0.55, -0.35, p);
      camY = 1.42;
      camZ = lerp(2.15, 1.45, p);
      lookX = 0.0;
      lookY = 1.36;
      lookZ = -12.0;
      fov = lerp(46, 38, p);
    } else if (inSpan(t, SL8_CH2.c2_lights_flicker)) {
      const p = spanP(t, SL8_CH2.c2_lights_flicker);
      jonasVis = false;
      showTunnelCopies = true;
      copy47Vis = true;
      c47Pos = [0.0, 0, -9.8];
      c47Expr = "deadpan";
      c47Pose = "idle";
      camX = 0.0;
      camY = 1.40;
      camZ = lerp(0.65, -2.5, p);
      lookX = 0.0;
      lookY = 1.32;
      lookZ = -10.5;
      fov = 34;
    } else if (inSpan(t, SL8_CH2.c2_47_freeze_sil)) {
      // 1.15s HARD SILENCE DROP: Copy #47 stands 100% unobstructed dead-center down the crimson infinite tunnel!
      const p = spanP(t, SL8_CH2.c2_47_freeze_sil);
      jonasVis = false;
      showTunnelCopies = false;
      copy47Vis = true;
      c47Pos = [0.0, 0, -9.2];
      c47Expr = "sinister_grin";
      c47Pose = "idle";
      camX = 0.0;
      camY = 1.34;
      camZ = lerp(-4.8, -6.2, CAM_CURVES.land(p));
      lookX = 0.0;
      lookY = 1.30;
      lookZ = -9.2;
      fov = 28;
    } else if (inSpan(t, SL8_CH2.c2_47_scar_cu)) {
      // Tight CU on Copy #47's face + glowing crimson scar above RIGHT eyebrow!
      const p = spanP(t, SL8_CH2.c2_47_scar_cu);
      jonasVis = false;
      copy47Vis = true;
      showScarDecal = true;
      c47Pos = [0.0, 0, -8.5];
      c47Expr = "angry_scowl";
      c47Pose = "raise_right";
      c47HammerAng = 0.15;
      camX = 0.06;
      camY = 1.32;
      camZ = lerp(-7.15, -7.45, p);
      lookX = 0.0;
      lookY = 1.30;
      lookZ = -8.5;
      fov = 28;
    } else if (inSpan(t, SL8_CH2.c2_47_hammer_lift)) {
      const p = spanP(t, SL8_CH2.c2_47_hammer_lift);
      jonasVis = false;
      copy47Vis = true;
      showScarDecal = true;
      c47Pos = [0.0, 0, -8.2];
      c47Expr = "furious_shout";
      c47Pose = "raise_right";
      c47HammerAng = lerp(0.15, 0.65, p);
      camX = -0.25;
      camY = 1.24;
      camZ = -6.65;
      lookX = 0.05;
      lookY = 1.34;
      lookZ = -8.2;
      fov = 34;
      rollZ = -0.05;
    } else if (inSpan(t, SL8_CH2.c2_47_charge)) {
      // #47 SPRINTS STRAIGHT DOWN THE INFINITE TUNNEL UNOBSTRUCTED WITH HAMMER RAISED!
      const p = spanP(t, SL8_CH2.c2_47_charge);
      jonasVis = false;
      showTunnelCopies = false;
      copy47Vis = true;
      showScarDecal = true;
      c47Pos = [0.0, 0, lerp(-8.2, -1.65, CAM_CURVES.rushIn(p))];
      c47Walk = p * 7.5;
      c47Expr = "furious_shout";
      c47Pose = "raise_right";
      c47HammerAng = 0.55 + Math.sin(t * 24) * 0.12;
      camX = 0.0;
      camY = 1.34;
      camZ = 0.45;
      lookX = 0.0;
      lookY = 1.30;
      lookZ = c47Pos[2];
      fov = lerp(42, 34, p);
      rollZ = Math.sin(t * 22) * 0.035;
    } else if (inSpan(t, SL8_CH2.c2_jonas_terror)) {
      const p = spanP(t, SL8_CH2.c2_jonas_terror);
      jPos = [0.0, 0, 0.85];
      jExpr = "angry_panic";
      jPose = "yank_back";
      camX = 0.12;
      camY = 1.32;
      camZ = lerp(-0.55, -0.35, p);
      lookX = 0.0;
      lookY = 1.28;
      lookZ = 0.85;
      fov = 32;
    } else if (inSpan(t, SL8_CH2.c2_mara_yank_out) || inSpan(t, SL8_CH2.c2_elevator_shut)) {
      const p = spanP(t, [SL8_CH2.c2_mara_yank_out[0], SL8_CH2.c2_elevator_shut[1]]);
      jPos = [lerp(1.4, 0.65, CAM_CURVES.land(p)), 0, 0.55];
      jPosture = p > 0.5 ? "kneeling" : "standing";
      jExpr = "shock";
      maraVis = true;
      mPos = [-0.85, 0, -0.55];
      mExpr = "angry_panic";
      mPose = "yank_back";
      camX = 0.05;
      camY = 1.25;
      camZ = 2.75;
      lookX = -0.10;
      lookY = 1.15;
      lookZ = -0.25;
      fov = 44;
    } else if (inSpan(t, SL8_CH2.c2_floor_gasp)) {
      const p = spanP(t, SL8_CH2.c2_floor_gasp);
      jPos = [0.65, 0, 0.55];
      jPosture = "kneeling";
      jExpr = "shock";
      maraVis = true;
      mPos = [-0.85, 0, -0.55];
      mExpr = "deadpan";
      mPose = "hips";
      camX = lerp(0.25, -0.05, p);
      camY = 1.08;
      camZ = 2.55;
      lookX = -0.10;
      lookY = 1.08;
      lookZ = -0.25;
      fov = 42;
    } else if (inSpan(t, SL8_CH2.c2_mara_zero_swap)) {
      const p = spanP(t, SL8_CH2.c2_mara_zero_swap);
      jonasVis = false;
      maraVis = true;
      mPos = [0.05, 0, -0.85];
      mExpr = "warm_smirk";
      mPose = "hips";
      camX = 0.42;
      camY = 1.30;
      camZ = lerp(0.92, 0.62, p);
      lookX = 0.05;
      lookY = 1.26;
      lookZ = -0.85;
      fov = 32;
    } else {
      // c2_ch2_outro
      const p = spanP(t, SL8_CH2.c2_ch2_outro);
      jPos = [0.72, 0, 0.35];
      jView = "back_three_quarter";
      maraVis = true;
      mPos = [-0.72, 0, -0.75];
      mExpr = "warm_smirk";
      camX = 0.0;
      camY = 1.56;
      camZ = lerp(2.85, 3.35, p);
      lookX = 0.0;
      lookY = 1.36;
      lookZ = -2.2;
      fov = 44;
    }

    // Apply camera with deterministic micro-breath
    const [hx, hy, hz] = handheld(t, 0.010, 0.85);
    pCam.position.set(camX + hx, camY + hy, camZ + hz);
    pCam.fov = fov;
    pCam.lookAt(lookX, lookY, lookZ);
    pCam.rotation.z += rollZ;
    pCam.updateProjectionMatrix();

    // Update Jonas
    if (jonasGroupRef.current && jonasPlaneRef.current) {
      jonasGroupRef.current.visible = jonasVis && !inSpan(t, SL8_CH2.c2_title_card);
      jonasGroupRef.current.position.set(jPos[0], jPos[1], jPos[2]);
      jonasPlaneRef.current.position.set(0, CHAR_Y, 0);
      jonasPlaneRef.current.rotation.y = Math.atan2(pCam.position.x - jPos[0], pCam.position.z - jPos[2]);
      chars.jonasCard.update({
        view: jView,
        facing: jFacing,
        walkPhase: jWalk,
        expr: jExpr,
        armPose: jPose,
        posture: jPosture,
        liveTime: t,
        liveSeed: 11,
        ...jMotion,
      });
    }

    // Update Real Jonas
    if (reflGroupRef.current && reflPlaneRef.current) {
      reflGroupRef.current.visible = reflVis && !inSpan(t, SL8_CH2.c2_title_card);
      reflGroupRef.current.position.set(rPos[0], rPos[1], rPos[2]);
      reflPlaneRef.current.position.set(0, CHAR_Y, 0);
      reflPlaneRef.current.rotation.y = Math.atan2(pCam.position.x - rPos[0], pCam.position.z - rPos[2]);
      const card = rUsePale ? chars.reflPaleCard : chars.reflCard;
      reflPlaneRef.current.material = card.mat;
      card.update({
        view: rView,
        expr: rExpr,
        armPose: rPose,
        posture: rPosture,
        liveTime: rPosture === "lying" ? undefined : t,
        liveSeed: 22,
      });
    }

    // Update Copy #47 (Scar + Forged Hammer!)
    if (copy47GroupRef.current && copy47BillboardRef.current) {
      copy47GroupRef.current.visible = copy47Vis;
      copy47GroupRef.current.position.set(c47Pos[0], c47Pos[1], c47Pos[2]);
      copy47BillboardRef.current.position.set(0, CHAR_Y, 0);
      copy47BillboardRef.current.rotation.y = Math.atan2(pCam.position.x - c47Pos[0], pCam.position.z - c47Pos[2]);
      chars.copy47Card.update({
        view: "front",
        walkPhase: c47Walk,
        expr: c47Expr,
        armPose: c47Pose,
        liveTime: t,
        liveSeed: 47,
      });
      if (copy47HammerRef.current) {
        copy47HammerRef.current.visible = c47Pose === "raise_right";
        copy47HammerRef.current.position.set(0.32, 0.16, 0.12);
        copy47HammerRef.current.rotation.set(c47HammerAng, 0.35, -0.25);
      }
      if (copy47ScarRef.current) {
        copy47ScarRef.current.visible = showScarDecal;
      }
    }

    // Update Mara
    if (maraGroupRef.current && maraPlaneRef.current) {
      maraGroupRef.current.visible = maraVis && !inSpan(t, SL8_CH2.c2_title_card);
      maraGroupRef.current.position.set(mPos[0], mPos[1], mPos[2]);
      maraPlaneRef.current.position.set(0, CHAR_Y, 0);
      maraPlaneRef.current.rotation.y = Math.atan2(pCam.position.x - mPos[0], pCam.position.z - mPos[2]);
      chars.maraCard.update({
        view: mView,
        expr: mExpr,
        armPose: mPose,
        mouthOpen: mExpr === "talking" ? 0.35 + 0.3 * Math.abs(Math.sin(t * 9.0)) : 0,
        liveTime: t,
        liveSeed: 77,
        ...mMotion,
      });
    }

    // Update Supporting Passersby
    if (pass1GroupRef.current && pass1PlaneRef.current) {
      pass1GroupRef.current.visible = pass1Vis;
      pass1PlaneRef.current.position.set(0, CHAR_Y, 0);
      pass1PlaneRef.current.rotation.y = Math.atan2(
        pCam.position.x - pass1GroupRef.current.position.x,
        pCam.position.z - pass1GroupRef.current.position.z
      );
    }
    if (pass2GroupRef.current && pass2PlaneRef.current) {
      pass2GroupRef.current.visible = pass2Vis;
      pass2PlaneRef.current.position.set(0, CHAR_Y, 0);
      pass2PlaneRef.current.rotation.y = Math.atan2(
        pCam.position.x - pass2GroupRef.current.position.x,
        pCam.position.z - pass2GroupRef.current.position.z
      );
    }

    // Update Cascading Infinite Tunnel Silhouettes (subtle delayed sway!)
    if (tunnelCopiesRef.current) {
      tunnelCopiesRef.current.visible = showTunnelCopies;
      if (showTunnelCopies) {
        tunnelCopiesRef.current.children.forEach((child, idx) => {
          const lagT = t - (idx + 1) * 0.45;
          child.position.x = (idx % 2 === 0 ? -0.35 : 0.35) + Math.sin(lagT * 2.2) * 0.14;
        });
      }
    }
  });

  const showSteamText =
    inSpan(t, SL8_CH2.c2_steam_write) ||
    inSpan(t, SL8_CH2.c2_steam_macro) ||
    inSpan(t, SL8_CH2.c2_real_arrives) ||
    inSpan(t, SL8_CH2.c2_real_horror);

  return (
    <>
      <hemisphereLight ref={hemiLightRef} args={["#7ab2e6", "#243a5e", 0.94]} />
      <directionalLight
        ref={keyLightRef}
        position={[3.5, 6.2, 4.5]}
        intensity={1.28}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0005}
      />
      <pointLight ref={accentLightRef} position={[0, 2.2, 1.0]} color="#6ee2ea" intensity={1.25} distance={10} decay={2} />
      <pointLight ref={crimsonLightRef} position={[0, 2.2, -5.5]} color="#ff2a38" intensity={0} distance={12} decay={2} />

      {/* 3 MODULAR 3D SETS */}
      <MirrorWorldCh2Set
        visible={inMirrorWorld}
        mats={mats}
        signTex={screens.mirrorWorldSignTex}
        activePortals={activePortals}
      />
      <ApartmentAndPhoneSet
        visible={inApartment || inBedroom}
        isBedroom={inBedroom}
        mats={mats}
        steamMirroredTex={screens.steamMsgMirroredTex}
        steamNormalTex={screens.steamMsgNormalTex}
        phoneLockTex={screens.phoneLockTex}
        trashBagCoverP={trashBagCoverP}
        showSteamText={showSteamText}
        showMirroredSteam={inSpan(t, SL8_CH2.c2_steam_macro)}
      />
      <InfiniteElevatorSet
        visible={inElevator}
        mats={mats}
        panelTex={screens.elevatorPanelTex}
        flickerCrimson={flickerCrimson}
        flickerPhase={t}
      />

      {/* Receding Cascading Mirror Copies inside Infinite Elevator */}
      <group ref={tunnelCopiesRef} visible={false}>
        {[-2.2, -4.0, -5.8, -7.6, -11.4, -13.2].map((cz, idx) => (
          <mesh
            key={idx}
            ref={(el) => {
              if (el) el.layers.set(NOINK);
            }}
            position={[idx % 2 === 0 ? -0.35 : 0.35, 0.86, cz]}
            material={chars.jonasCard.mat}
          >
            <planeGeometry args={[1.72 * 0.6, 1.72]} />
          </mesh>
        ))}
      </group>

      {/* Floating Silver Mist Motes */}
      <points
        ref={(el) => {
          if (el) el.layers.set(NOINK);
        }}
      >
        <bufferGeometry ref={dustGeoRef}>
          <bufferAttribute attach="attributes-position" args={[new Float32Array(DUST_COUNT * 3), 3]} />
        </bufferGeometry>
        <pointsMaterial
          color={flickerCrimson ? "#ff9ca6" : "#a8f0ff"}
          size={0.036}
          transparent
          opacity={0.44}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* CHARACTERS */}
      {/* Jonas */}
      <group ref={jonasGroupRef}>
        <mesh
          ref={(el) => {
            jonasPlaneRef.current = el;
            if (el) el.layers.set(NOINK);
          }}
          material={chars.jonasCard.mat}
        >
          <planeGeometry args={[1.72 * 0.6, 1.72]} />
        </mesh>
        <mesh
          ref={(el) => {
            if (el) el.layers.set(NOINK);
          }}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.015, 0]}
          material={mats.shadowMat}
        >
          <planeGeometry args={[1.05, 0.68]} />
        </mesh>
      </group>

      {/* Real Jonas */}
      <group ref={reflGroupRef} visible={false}>
        <mesh
          ref={(el) => {
            reflPlaneRef.current = el;
            if (el) el.layers.set(NOINK);
          }}
          material={chars.reflCard.mat}
        >
          <planeGeometry args={[1.72 * 0.6, 1.72]} />
        </mesh>
        <mesh
          ref={(el) => {
            if (el) el.layers.set(NOINK);
          }}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.015, 0]}
          material={mats.shadowMat}
        >
          <planeGeometry args={[1.05, 0.68]} />
        </mesh>
      </group>

      {/* Copy #47 (Weathered Jonas + Crimson Eyebrow Scar + 3D Hammer!) */}
      <group ref={copy47GroupRef} visible={false}>
        <group ref={copy47BillboardRef}>
          <mesh
            ref={(el) => {
              if (el) el.layers.set(NOINK);
            }}
            material={chars.copy47Card.mat}
          >
            <planeGeometry args={[1.72 * 0.6, 1.72]} />
          </mesh>
          {/* Visible crimson scar above #47's right eyebrow! */}
          <mesh
            ref={(el) => {
              copy47ScarRef.current = el;
              if (el) el.layers.set(NOINK);
            }}
            visible={false}
            position={[-0.055, 0.455, 0.025]}
            material={mats.scarMat}
          >
            <planeGeometry args={[0.10, 0.10]} />
          </mesh>
          {/* 3D Hammer */}
          <group ref={copy47HammerRef} visible={false}>
            <mesh position={[0, 0.14, 0]} castShadow material={mats.hammerWood}>
              <cylinderGeometry args={[0.020, 0.028, 0.44, 14]} />
            </mesh>
            <mesh position={[0, 0.398, 0]} castShadow material={mats.hammerSteel}>
              <boxGeometry args={[0.14, 0.072, 0.064]} />
            </mesh>
            <mesh position={[-0.09, 0.398, 0]} rotation={[0, 0, Math.PI / 2]} castShadow material={mats.hammerSteel}>
              <cylinderGeometry args={[0.032, 0.038, 0.058, 14]} />
            </mesh>
          </group>
        </group>
        <mesh
          ref={(el) => {
            if (el) el.layers.set(NOINK);
          }}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.015, 0]}
          material={mats.shadowMat}
        >
          <planeGeometry args={[1.05, 0.68]} />
        </mesh>
      </group>

      {/* Mara */}
      <group ref={maraGroupRef} visible={false}>
        <mesh
          ref={(el) => {
            maraPlaneRef.current = el;
            if (el) el.layers.set(NOINK);
          }}
          material={chars.maraCard.mat}
        >
          <planeGeometry args={[1.72 * 0.6, 1.72]} />
        </mesh>
        <mesh
          ref={(el) => {
            if (el) el.layers.set(NOINK);
          }}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.015, 0]}
          material={mats.shadowMat}
        >
          <planeGeometry args={[1.05, 0.68]} />
        </mesh>
      </group>

      {/* Clockwork Puppet Passersby */}
      {[
        { gRef: pass1GroupRef, pRef: pass1PlaneRef, card: chars.pass1Card, key: "p1" },
        { gRef: pass2GroupRef, pRef: pass2PlaneRef, card: chars.pass2Card, key: "p2" },
      ].map(({ gRef, pRef, card, key }) => (
        <group key={key} ref={gRef} visible={false}>
          <mesh
            ref={(el) => {
              pRef.current = el;
              if (el) el.layers.set(NOINK);
            }}
            material={card.mat}
          >
            <planeGeometry args={[1.72 * 0.6, 1.72]} />
          </mesh>
          <mesh
            ref={(el) => {
              if (el) el.layers.set(NOINK);
            }}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.015, 0]}
            material={mats.shadowMat}
          >
            <planeGeometry args={[1.05, 0.68]} />
          </mesh>
        </group>
      ))}

      <PostStack
        focus={2.4}
        cInf={0}
        ink={{ widthNear: 2.8, widthFar: 1.5 }}
        bloomIntensity={0.30}
        grade="day"
        chromaticAberration={0.0012}
        filmGrain={0.014}
        grainSeed={frame}
        multisampling={4}
        smaa={true}
      />
    </>
  );
};

export const Ep08LongCh2: React.FC<EpisodeRenderProps> = ({ subtitles = true }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;

  const showSubs =
    subtitles && !inSpan(t, SL8_CH2.c2_title_card) && !inSpan(t, SL8_CH2.c2_ch2_outro);

  return (
    <AbsoluteFill style={{ background: "#070b14" }}>
      <Audio src={staticFile("episodes/ep08-long-drei-sekunden/mix_ch2.wav")} />
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        dpr={1}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.06,
        }}
        camera={{ fov: 40, near: 0.08, far: 120 }}
      >
        <Ep08Ch2Scene t={t} frame={frame} />
      </ThreeCanvas>
      <Ep08Ch2HudOverlays t={t} />
      {showSubs && <Subtitles words={WORDS} position="bottom" />}
    </AbsoluteFill>
  );
};
