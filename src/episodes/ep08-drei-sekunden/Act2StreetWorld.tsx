import React from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import type { Ep08Screens } from "./screens";

export type Act2StreetProps = {
  visible: boolean;
  mats: Record<string, THREE.Material>;
  screens: Ep08Screens;
  truckRef: React.RefObject<THREE.Group | null>;
  busRef: React.RefObject<THREE.Group | null>;
  coffeeCupRef: React.RefObject<THREE.Group | null>;
  puddleRef: React.RefObject<THREE.Mesh | null>;
  splashGroupRef: React.RefObject<THREE.Group | null>;
};

const StreetTree: React.FC<{
  position: [number, number, number];
  scale?: number;
  mats: Record<string, THREE.Material>;
}> = ({ position, scale = 1, mats }) => (
  <group position={position} scale={[scale, scale, scale]}>
    <mesh position={[0, 1.35, 0]} material={mats.walnut} castShadow receiveShadow>
      <cylinderGeometry args={[0.12, 0.18, 2.7, 8]} />
    </mesh>
    <mesh position={[0, 3.0, 0]} material={mats.plantGreen} castShadow>
      <dodecahedronGeometry args={[1.05, 1]} />
    </mesh>
    <mesh position={[0.58, 2.72, 0.25]} material={mats.treeAccent} castShadow>
      <dodecahedronGeometry args={[0.72, 1]} />
    </mesh>
    <mesh position={[-0.55, 2.82, -0.20]} material={mats.plantGreen} castShadow>
      <dodecahedronGeometry args={[0.74, 1]} />
    </mesh>
  </group>
);

export const Act2StreetWorld: React.FC<Act2StreetProps> = ({
  visible,
  mats,
  screens,
  truckRef,
  busRef,
  coffeeCupRef,
  puddleRef,
  splashGroupRef,
}) => {
  return (
    <group visible={visible}>
      {/* =====================================================================
          1. GROUND: SUNLIT SANDSTONE SIDEWALK, CURB & MID-SLATE ASPHALT ROAD
         ===================================================================== */}
      {/* Main Sidewalk (z = -1.6 .. +2.2, y = 0.08) */}
      <mesh position={[2.0, 0.04, 0.30]} material={mats.sidewalk} receiveShadow>
        <boxGeometry args={[28, 0.08, 3.8]} />
      </mesh>
      {/* Granite Curb (z = +2.22) */}
      <mesh position={[2.0, 0.045, 2.22]} material={mats.curb} receiveShadow>
        <boxGeometry args={[28, 0.09, 0.18]} />
      </mesh>
      {/* Mid-slate Daytime Road Asphalt (z = +2.3 .. +12.5) */}
      <mesh position={[2.0, 0, 7.2]} rotation={[-Math.PI / 2, 0, 0]} material={mats.asphalt} receiveShadow>
        <planeGeometry args={[28, 10.4]} />
      </mesh>
      {/* Crisp Zebra Crosswalk Pad centered at x = +6.0 */}
      <mesh position={[6.0, 0.008, 5.4]} rotation={[-Math.PI / 2, 0, 0]} material={mats.crosswalk} receiveShadow>
        <planeGeometry args={[5.4, 6.2]} />
      </mesh>
      {/* Opposite far sidewalk */}
      <mesh position={[2.0, 0.04, 11.4]} material={mats.sidewalk} receiveShadow>
        <boxGeometry args={[28, 0.08, 3.2]} />
      </mesh>

      {/* =====================================================================
          2. EUROPEAN CAFE STOREFRONT (x = -2.2 .. +2.8, z = -1.45)
             CHEKHOV CLUE #2: Mirrored "ÉFAC" sign outside vs normal "CAFÉ" inside!
         ===================================================================== */}
      {/* Café Main Façade Wall (with physical cutout for glossy reflection window!) */}
      {/* Lower sill under café window */}
      <mesh position={[-0.2, 0.36, -1.45]} material={mats.cafeWall} castShadow receiveShadow>
        <boxGeometry args={[4.8, 0.72, 0.24]} />
      </mesh>
      {/* Upper fascia above café window */}
      <mesh position={[0.3, 3.45, -1.45]} material={mats.cafeWall} castShadow receiveShadow>
        <boxGeometry args={[5.8, 2.0, 0.24]} />
      </mesh>
      {/* Left pier */}
      <mesh position={[-2.0, 1.58, -1.45]} material={mats.cafeWall} castShadow receiveShadow>
        <boxGeometry args={[1.2, 1.76, 0.24]} />
      </mesh>
      {/* Right pier & doorway frame */}
      <mesh position={[2.55, 1.58, -1.45]} material={mats.cafeWall} castShadow receiveShadow>
        <boxGeometry args={[1.3, 1.76, 0.24]} />
      </mesh>
      {/* Café Doorway (x = 1.45) */}
      <mesh position={[1.45, 1.25, -1.48]} material={mats.walnut} receiveShadow>
        <boxGeometry args={[0.96, 2.38, 0.16]} />
      </mesh>
      <mesh position={[1.45, 1.25, -1.39]} material={mats.doorCream}>
        <boxGeometry args={[0.82, 2.24, 0.06]} />
      </mesh>

      {/* Recessed Dark-Wood Window Frame & Glossy Reflection Glass (x = -1.4..+0.92, y = 0.72..2.46) */}
      <mesh position={[-0.24, 2.46, -1.38]} material={mats.walnut}>
        <boxGeometry args={[2.46, 0.09, 0.20]} />
      </mesh>
      <mesh position={[-0.24, 0.72, -1.38]} material={mats.walnut}>
        <boxGeometry args={[2.46, 0.09, 0.20]} />
      </mesh>
      <mesh position={[-1.42, 1.59, -1.38]} material={mats.walnut}>
        <boxGeometry args={[0.09, 1.78, 0.20]} />
      </mesh>
      <mesh position={[0.94, 1.59, -1.38]} material={mats.walnut}>
        <boxGeometry args={[0.09, 1.78, 0.20]} />
      </mesh>
      {/* Glossy Cafe Glass Plane (NOINK layer) */}
      <mesh
        ref={(el) => {
          if (el) el.layers.set(NOINK);
        }}
        position={[-0.24, 1.59, -1.36]}
        material={mats.mirrorGlass}
      >
        <planeGeometry args={[2.30, 1.66]} />
      </mesh>
      {/* Recessed Interior Reflection Back-Wall behind Café Window (so Reflection Jonas stands inside!) */}
      <mesh position={[-0.24, 1.65, -3.55]} material={mats.cafeInterior}>
        <planeGeometry args={[4.4, 3.6]} />
      </mesh>
      {/* Warm reflected interior "CAFÉ" neon/wood plaque (NORMAL un-mirrored inside the glass!) */}
      <mesh
        ref={(el) => {
          if (el) el.layers.set(NOINK);
        }}
        position={[-0.24, 2.18, -3.48]}
      >
        <planeGeometry args={[1.30, 0.40]} />
        <meshStandardMaterial
          map={screens.cafeSignRealTex}
          emissiveMap={screens.cafeSignRealTex}
          emissive="#ffe2aa"
          emissiveIntensity={0.45}
          roughness={0.4}
        />
      </mesh>

      {/* Striped Burgundy-and-Cream Café Awning */}
      <group position={[0.15, 2.58, -0.92]} rotation={[0.38, 0, 0]}>
        {[-1.8, -1.2, -0.6, 0, 0.6, 1.2, 1.8].map((ax, i) => (
          <mesh key={i} position={[ax, 0, 0]} material={i % 2 === 0 ? mats.awningRed : mats.towelCream} castShadow>
            <boxGeometry args={[0.60, 0.06, 1.05]} />
          </mesh>
        ))}
      </group>

      {/* CHEKHOV CLUE #2: Bold Café Storefront Signboard — MIRRORED "ÉFAC" in Jonas's world! */}
      <group position={[0.15, 3.16, -1.28]}>
        <mesh material={mats.walnut} castShadow>
          <boxGeometry args={[2.32, 0.72, 0.10]} />
        </mesh>
        <mesh
          ref={(el) => {
            if (el) el.layers.set(NOINK);
          }}
          position={[0, 0, 0.056]}
        >
          <planeGeometry args={[2.22, 0.64]} />
          <meshStandardMaterial
            map={screens.cafeSignMirroredTex}
            emissiveMap={screens.cafeSignMirroredTex}
            emissive="#ffdfa0"
            emissiveIntensity={0.42}
            roughness={0.4}
          />
        </mesh>
      </group>

      {/* =====================================================================
          3. NEIGHBORING EUROPEAN FACADES, TREES & STREETLAMPS
         ===================================================================== */}
      {/* Left ochre apartment building */}
      <mesh position={[-5.6, 2.6, -1.65]} material={mats.wallOchre} castShadow receiveShadow>
        <boxGeometry args={[6.4, 5.2, 0.6]} />
      </mesh>
      {/* Right sage-cream building near crosswalk */}
      <mesh position={[6.8, 2.6, -1.65]} material={mats.wallSage} castShadow receiveShadow>
        <boxGeometry args={[7.4, 5.2, 0.6]} />
      </mesh>
      {/* Far background buildings across the street */}
      <mesh position={[1.5, 3.1, 13.8]} material={mats.wallOchre} receiveShadow>
        <boxGeometry args={[10.5, 6.2, 1.2]} />
      </mesh>
      <mesh position={[10.5, 2.8, 13.8]} material={mats.cafeWall} receiveShadow>
        <boxGeometry args={[8.0, 5.6, 1.2]} />
      </mesh>

      {/* Sunlit Street Trees (tucked cleanly off crosswalk camera sightlines!) */}
      <StreetTree position={[-3.4, 0.08, -0.65]} scale={0.95} mats={mats} />
      <StreetTree position={[2.8, 0.08, -0.85]} scale={0.82} mats={mats} />
      <StreetTree position={[10.2, 0.08, 1.25]} scale={1.02} mats={mats} />

      {/* =====================================================================
          4. CROSSWALK PROPS: MIRRORED "POTS" STOP SIGN & RED TRAFFIC LIGHT
         ===================================================================== */}
      {/* CHEKHOV CLUE #3: Octagonal Red STOP Sign — MIRRORED "POTS" facing camera (-z)! */}
      <group position={[4.15, 0.08, 1.92]} rotation={[0, Math.PI - 0.35, 0]}>
        <mesh position={[0, 1.15, 0]} material={mats.chrome} castShadow>
          <cylinderGeometry args={[0.032, 0.038, 2.30, 8]} />
        </mesh>
        <mesh
          ref={(el) => {
            if (el) el.layers.set(NOINK);
          }}
          position={[0, 2.15, 0.042]}
        >
          <planeGeometry args={[0.68, 0.68]} />
          <meshStandardMaterial
            map={screens.stopSignMirroredTex}
            transparent
            alphaTest={0.2}
            roughness={0.45}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* Traffic Light Pole at Crosswalk (Vivid ACES-safe RED emissive: 1.45!) */}
      <group position={[7.85, 0.08, 2.02]}>
        <mesh position={[0, 1.75, 0]} material={mats.clockHousing} castShadow>
          <cylinderGeometry args={[0.055, 0.075, 3.5, 8]} />
        </mesh>
        <mesh position={[0, 2.95, 0.04]} material={mats.clockHousing} castShadow>
          <boxGeometry args={[0.34, 0.92, 0.28]} />
        </mesh>
        {/* Active RED signal */}
        <mesh position={[0, 3.22, 0.19]}>
          <sphereGeometry args={[0.105, 12, 12]} />
          <meshStandardMaterial
            color="#ff2020"
            emissive="#ff1414"
            emissiveIntensity={1.45}
            roughness={0.2}
          />
        </mesh>
        {/* Inactive yellow & green lenses */}
        <mesh position={[0, 2.95, 0.19]} material={mats.clockHousing}>
          <sphereGeometry args={[0.09, 10, 10]} />
        </mesh>
        <mesh position={[0, 2.68, 0.19]} material={mats.clockHousing}>
          <sphereGeometry args={[0.09, 10, 10]} />
        </mesh>
      </group>

      {/* =====================================================================
          5. GLOSSY REFLECTIVE CITY BUS (z = 6.95, facing -x)
             Reflection Jonas stands visibly inside the wide side window!
         ===================================================================== */}
      <group ref={busRef} position={[6.0, 0.0, 6.95]}>
        {/* Lower bus body (teal-slate) */}
        <mesh position={[0, 0.72, 0]} material={mats.busTeal} castShadow receiveShadow>
          <boxGeometry args={[6.4, 0.88, 2.15]} />
        </mesh>
        {/* Upper roof & pillars */}
        <mesh position={[0, 2.64, 0]} material={mats.towelCream} castShadow>
          <boxGeometry args={[6.4, 0.34, 2.15]} />
        </mesh>
        <mesh position={[-2.75, 1.82, 0]} material={mats.busTeal} castShadow>
          <boxGeometry args={[0.90, 1.32, 2.15]} />
        </mesh>
        <mesh position={[2.75, 1.82, 0]} material={mats.busTeal} castShadow>
          <boxGeometry args={[0.90, 1.32, 2.15]} />
        </mesh>
        {/* Recessed dark interior behind glossy bus window */}
        <mesh position={[0, 1.82, 0.92]} material={mats.clockHousing}>
          <planeGeometry args={[4.8, 1.35]} />
        </mesh>
        {/* Glossy Reflective Bus Side Window (facing -z toward Jonas on sidewalk!) */}
        <mesh
          ref={(el) => {
            if (el) el.layers.set(NOINK);
          }}
          position={[0, 1.82, -1.08]}
          rotation={[0, Math.PI, 0]}
          material={mats.mirrorGlass}
        >
          <planeGeometry args={[4.6, 1.28]} />
        </mesh>
        {/* Bus wheels */}
        {[-2.05, 2.05].map((wx, i) => (
          <mesh key={i} position={[wx, 0.42, -1.04]} rotation={[Math.PI / 2, 0, 0]} material={mats.clockHousing}>
            <cylinderGeometry args={[0.42, 0.42, 0.24, 14]} />
          </mesh>
        ))}
      </group>

      {/* =====================================================================
          6. MASSIVE 3D CRIMSON CARGO TRUCK (blasts across crosswalk in Shot 18!)
         ===================================================================== */}
      <group ref={truckRef} position={[16.0, 0.0, 3.65]} visible={false}>
        {/* Crimson European cab-over front */}
        <mesh position={[-1.95, 1.48, 0]} material={mats.truckRed} castShadow receiveShadow>
          <boxGeometry args={[1.85, 2.15, 2.18]} />
        </mesh>
        {/* Dark tinted windshield */}
        <mesh position={[-2.88, 1.85, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.clockHousing}>
          <planeGeometry args={[1.88, 0.82]} />
        </mesh>
        {/* Chrome bumper & grille */}
        <mesh position={[-2.90, 0.62, 0]} material={mats.chrome}>
          <boxGeometry args={[0.14, 0.28, 2.22]} />
        </mesh>
        <mesh position={[-2.89, 1.04, 0]} material={mats.clockHousing}>
          <boxGeometry args={[0.08, 0.46, 1.45]} />
        </mesh>
        {/* Glowing warm headlights */}
        {[-0.78, 0.78].map((hz, i) => (
          <mesh key={i} position={[-2.90, 0.94, hz]}>
            <boxGeometry args={[0.10, 0.20, 0.34]} />
            <meshStandardMaterial color="#fff8e0" emissive="#ffe599" emissiveIntensity={1.8} />
          </mesh>
        ))}
        {/* Tall Box Cargo Trailer */}
        <mesh position={[1.45, 1.88, 0]} material={mats.towelCream} castShadow receiveShadow>
          <boxGeometry args={[4.75, 2.65, 2.24]} />
        </mesh>
        {/* Red racing stripe along trailer */}
        <mesh position={[1.45, 1.32, -1.13]} material={mats.truckRed}>
          <boxGeometry args={[4.65, 0.28, 0.04]} />
        </mesh>
        {/* Truck Wheels */}
        {[-2.0, 0.65, 2.65].map((wx, i) => (
          <group key={i} position={[wx, 0.48, 0]}>
            <mesh position={[0, 0, -1.04]} rotation={[Math.PI / 2, 0, 0]} material={mats.clockHousing}>
              <cylinderGeometry args={[0.48, 0.48, 0.28, 14]} />
            </mesh>
            <mesh position={[0, 0, 1.04]} rotation={[Math.PI / 2, 0, 0]} material={mats.clockHousing}>
              <cylinderGeometry args={[0.48, 0.48, 0.28, 14]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* =====================================================================
          7. SHOT 14 MACRO PROPS: FLYING SCALDING COFFEE CUP, PUDDLE & SPLASH!
         ===================================================================== */}
      <group ref={coffeeCupRef} position={[1.45, 1.25, 0.55]} visible={false}>
        <mesh castShadow material={mats.terracottaMug}>
          <cylinderGeometry args={[0.064, 0.052, 0.140, 14]} />
        </mesh>
        <mesh position={[0, 0.065, 0]} material={mats.coffeeDark}>
          <cylinderGeometry args={[0.054, 0.054, 0.012, 12]} />
        </mesh>
      </group>
      {/* Spreading hot dark coffee puddle on sidewalk */}
      <mesh
        ref={(el) => {
          if (puddleRef) (puddleRef as React.MutableRefObject<THREE.Mesh | null>).current = el;
          if (el) el.layers.set(NOINK);
        }}
        position={[0.55, 0.088, 0.72]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={mats.coffeeDark}
        visible={false}
      >
        <circleGeometry args={[0.42, 20]} />
      </mesh>
      {/* 8 animated hot coffee splash droplets bursting outward on impact */}
      <group ref={splashGroupRef} position={[0.55, 0.10, 0.72]} visible={false}>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <mesh key={i} material={mats.coffeeDark}>
            <sphereGeometry args={[0.026, 8, 8]} />
          </mesh>
        ))}
      </group>
    </group>
  );
};
