import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { applyKlausWorldShader } from "../../engine/klausShade";

/**
 * High-Detail Stylized 3D Vehicles for Episode 20 (`ep20-banktresor`):
 *   1. `SportsCoupe3D` — Sculpted ExtrudeGeometry fastback getaway sports coupe with beveled
 *      bodywork, raked tinted greenhouse, wing mirrors, 5-spoke alloy wheels w/ crimson brake
 *      calipers, German license plate (`B · LK 404`), glowing LED headlights & wraparound
 *      taillight bar, quad chrome exhausts, and animated hinged trunk bay packed with €10M cash!
 *   2. `GermanPoliceCruiser3D` — Sculpted ExtrudeGeometry modern German silver/blue/neon-yellow
 *      `POLIZEI` patrol sedan with readable `POLIZEI` door/hood decals, 5-spoke wheels, glowing
 *      headlights, and aerodynamic flashing red/blue roof lightbar.
 */

function mkCarMat(opts: THREE.MeshStandardMaterialParameters, klaus = true) {
  const m = new THREE.MeshStandardMaterial(opts);
  if (klaus) applyKlausWorldShader(m);
  return m;
}

/** Synchronous procedural German EU license plate texture (`D | B · LK 404`). */
function makeGermanPlateTex(code: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = "#111827";
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 118);

  // EU blue left strip + D
  ctx.fillStyle = "#1d4ed8";
  ctx.fillRect(10, 10, 62, 108);
  ctx.fillStyle = "#facc15";
  ctx.beginPath();
  ctx.arc(41, 44, 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 38px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("D", 41, 90);

  // Plate letters
  ctx.fillStyle = "#0f172a";
  ctx.font = "900 72px monospace";
  ctx.fillText(code, 290, 68);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Synchronous procedural German POLIZEI side livery stripe texture (blue + neon-yellow + crisp POLIZEI). */
function makePolizeiSideTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#1d4ed8";
  ctx.fillRect(0, 0, 1024, 256);

  // High-visibility German neon-yellow lower reflective strip
  ctx.fillStyle = "#facc15";
  ctx.fillRect(0, 186, 1024, 48);
  ctx.fillStyle = "#1e3a8a";
  ctx.fillRect(0, 0, 1024, 22);

  // Bold white POLIZEI lettering
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 116px -apple-system, Helvetica Neue, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("POLIZEI", 512, 106);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Single sculpted 5-spoke automotive wheel with tire, deep-dish silver alloy rim & crimson brake caliper. */
const SculptedWheel: React.FC<{
  pos: [number, number, number];
  side: 1 | -1;
  radius?: number;
  width?: number;
  tireMat: THREE.Material;
  rimMat: THREE.Material;
  caliperMat: THREE.Material;
  darkMat: THREE.Material;
}> = ({ pos, side, radius = 0.36, width = 0.25, tireMat, rimMat, caliperMat, darkMat }) => {
  const faceX = side * (width * 0.5 + 0.008);
  return (
    <group position={pos}>
      {/* Rubber tire */}
      <mesh rotation={[0, 0, Math.PI / 2]} material={tireMat} castShadow>
        <cylinderGeometry args={[radius, radius, width, 24]} />
      </mesh>
      {/* Inner dark wheel drum */}
      <mesh rotation={[0, 0, Math.PI / 2]} material={darkMat}>
        <cylinderGeometry args={[radius * 0.72, radius * 0.72, width + 0.012, 20]} />
      </mesh>
      {/* Outer metallic alloy rim lip */}
      <mesh position={[faceX, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={rimMat}>
        <torusGeometry args={[radius * 0.67, 0.032, 10, 24]} />
      </mesh>
      {/* Center alloy hub cap */}
      <mesh position={[faceX, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={rimMat}>
        <cylinderGeometry args={[0.075, 0.075, 0.03, 14]} />
      </mesh>
      {/* 5 crisp radial alloy spokes */}
      {[0, 1, 2, 3, 4].map((k) => (
        <mesh
          key={k}
          position={[faceX, 0, 0]}
          rotation={[(k * Math.PI * 2) / 5, 0, 0]}
          material={rimMat}
        >
          <boxGeometry args={[0.022, radius * 1.24, 0.044]} />
        </mesh>
      ))}
      {/* Vivid crimson sports brake caliper peeking behind spokes */}
      <mesh position={[faceX - side * 0.035, 0.02, 0.13]} material={caliperMat}>
        <boxGeometry args={[0.05, 0.14, 0.08]} />
      </mesh>
    </group>
  );
};

/**
 * Sleek Sculpted Black/Graphite 3D Getaway Sports Coupe (`SportsCoupe3D`)
 * Local coordinates:
 *   - Front nose points along +Z (`z = +2.32`)
 *   - Rear trunk faces -Z (`z = -2.22`) so cameras at -Z see the rear trunk & sculpted side profile!
 */
export const SportsCoupe3D: React.FC<{
  pos: [number, number, number];
  rotY?: number;
  trunkOpen: number;
  cashRealMat: THREE.Material;
  aluminumMat: THREE.Material;
}> = ({ pos, rotY = 0, trunkOpen, cashRealMat, aluminumMat }) => {
  const { bodyGeo, glassGeo, mats, plateTex } = useMemo(() => {
    // 1. Sculpted fastback sports coupe side profile in (x=Z_car, y=Y_car), extruded along X_car!
    // Remember when rotating ExtrudeGeometry by -Math.PI/2 around Y: shape.x -> +Z_car, shape.y -> +Y_car!
    const s = new THREE.Shape();
    s.moveTo(-2.12, 0.30); // Rear lower bumper
    s.lineTo(-2.18, 0.78); // Rear fascia up to trunk lip
    s.quadraticCurveTo(-2.12, 0.92, -1.78, 0.94); // Muscular rear deck
    s.lineTo(-1.05, 0.96); // Rear trunk hinge line
    s.quadraticCurveTo(-0.55, 1.32, 0.02, 1.34); // Sleek fastback roofline
    s.lineTo(0.45, 1.32); // Roof crown
    s.quadraticCurveTo(0.75, 1.10, 1.05, 0.88); // Steeply raked windshield base
    s.quadraticCurveTo(1.72, 0.84, 2.22, 0.64); // Low aerodynamic sloping hood
    s.quadraticCurveTo(2.34, 0.54, 2.30, 0.32); // Front bumper nose
    s.lineTo(2.12, 0.24); // Front chin splitter
    s.lineTo(-1.95, 0.24); // Underbody skirt
    s.closePath();

    const bGeo = new THREE.ExtrudeGeometry(s, {
      depth: 1.76,
      bevelEnabled: true,
      bevelThickness: 0.11,
      bevelSize: 0.07,
      bevelSegments: 4,
    });
    // Center extrusion around z=0, then rotate so profile runs along Z and width spans X (-0.99..+0.99)!
    bGeo.translate(0, 0, -0.88);
    bGeo.rotateY(-Math.PI / 2);

    // 2. Separate sculpted tinted greenhouse glass band (proud of upper cabin so windows read unmistakably!)
    const gShape = new THREE.Shape();
    gShape.moveTo(-0.88, 0.95);
    gShape.quadraticCurveTo(-0.46, 1.24, 0.04, 1.26);
    gShape.lineTo(0.42, 1.25);
    gShape.quadraticCurveTo(0.68, 1.07, 0.94, 0.92);
    gShape.lineTo(-0.88, 0.92);
    gShape.closePath();

    const gGeo = new THREE.ExtrudeGeometry(gShape, {
      depth: 1.94,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    gGeo.translate(0, 0, -0.97);
    gGeo.rotateY(-Math.PI / 2);

    const pTex = makeGermanPlateTex("B · LK 404");

    return {
      bodyGeo: bGeo,
      glassGeo: gGeo,
      plateTex: pTex,
      mats: {
        paint: mkCarMat({ color: "#2d3748", roughness: 0.22, metalness: 0.58 }),
        trimDark: mkCarMat({ color: "#141821", roughness: 0.45, metalness: 0.4 }),
        chrome: mkCarMat({ color: "#d8e2ef", roughness: 0.18, metalness: 0.88 }),
        glass: mkCarMat({ color: "#7fb2e6", roughness: 0.14, metalness: 0.45 }),
        tire: mkCarMat({ color: "#17191f", roughness: 0.86, metalness: 0.08 }),
        caliper: mkCarMat({ color: "#dc2626", roughness: 0.35, metalness: 0.3 }),
        trunkFoam: mkCarMat({ color: "#181d26", roughness: 0.9, metalness: 0.05 }),
        headlight: new THREE.MeshStandardMaterial({
          color: "#ffffff",
          emissive: "#e0f2fe",
          emissiveIntensity: 1.65,
          roughness: 0.15,
        }),
        taillight: new THREE.MeshStandardMaterial({
          color: "#ff2222",
          emissive: "#ff1414",
          emissiveIntensity: 1.45,
          roughness: 0.2,
        }),
        plate: new THREE.MeshBasicMaterial({ map: pTex }),
      },
    };
  }, []);

  useEffect(
    () => () => {
      bodyGeo.dispose();
      glassGeo.dispose();
      plateTex.dispose();
    },
    [bodyGeo, glassGeo, plateTex]
  );

  const trunkAngle = trunkOpen * 1.24;

  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* Main sculpted beveled fastback body */}
      <mesh geometry={bodyGeo} material={mats.paint} castShadow receiveShadow />

      {/* Tinted automotive greenhouse (windshield, side windows, rear window) */}
      <mesh geometry={glassGeo} material={mats.glass} />

      {/* Crisp B-pillar divider & side door seam strips */}
      {[-0.955, 0.955].map((sx, i) => (
        <React.Fragment key={`side-${i}`}>
          {/* Door B-pillar */}
          <mesh position={[sx, 1.09, -0.05]} material={mats.trimDark}>
            <boxGeometry args={[0.03, 0.34, 0.10]} />
          </mesh>
          {/* Silver aerodynamic side-skirt accent */}
          <mesh position={[sx * 1.02, 0.27, 0.05]} material={mats.chrome}>
            <boxGeometry args={[0.04, 0.045, 2.25]} />
          </mesh>
          {/* Flush chrome door handle */}
          <mesh position={[sx * 1.04, 0.78, -0.18]} material={mats.chrome}>
            <boxGeometry args={[0.03, 0.035, 0.20]} />
          </mesh>
          {/* Sculpted side wing mirror */}
          <group position={[sx * 1.08, 0.94, 0.62]}>
            <mesh material={mats.paint} castShadow>
              <boxGeometry args={[0.20, 0.10, 0.14]} />
            </mesh>
            <mesh position={[0, 0.01, -0.072]} material={mats.chrome}>
              <boxGeometry args={[0.16, 0.07, 0.015]} />
            </mesh>
          </group>
        </React.Fragment>
      ))}

      {/* Front Grill, Lower Splitter & Twin Glowing Angular LED Headlights (z = +2.34) */}
      <mesh position={[0, 0.44, 2.34]} material={mats.trimDark}>
        <boxGeometry args={[1.28, 0.24, 0.08]} />
      </mesh>
      <mesh position={[0, 0.44, 2.385]} material={mats.chrome}>
        <boxGeometry args={[1.18, 0.035, 0.02]} />
      </mesh>
      {[-0.68, 0.68].map((hx, i) => (
        <mesh key={`hl-${i}`} position={[hx, 0.62, 2.26]} rotation={[0.12, hx > 0 ? 0.18 : -0.18, 0]} material={mats.headlight}>
          <boxGeometry args={[0.42, 0.11, 0.12]} />
        </mesh>
      ))}
      <mesh position={[0, 0.36, 2.395]} material={mats.plate}>
        <planeGeometry args={[0.52, 0.13]} />
      </mesh>

      {/* Rear Fascia: Wraparound Crimson LED Taillight Bar, License Plate, Diffuser & Quad Chrome Exhausts (z = -2.22) */}
      <mesh position={[0, 0.74, -2.24]} material={mats.trimDark}>
        <boxGeometry args={[1.86, 0.18, 0.08]} />
      </mesh>
      <mesh position={[0, 0.74, -2.285]} material={mats.taillight}>
        <boxGeometry args={[1.76, 0.085, 0.035]} />
      </mesh>
      {/* Rear German License Plate (`B · LK 404`) */}
      <mesh position={[0, 0.48, -2.26]} rotation={[0, Math.PI, 0]} material={mats.plate}>
        <planeGeometry args={[0.56, 0.14]} />
      </mesh>
      {/* Sculpted rear diffuser & quad chrome exhaust tips */}
      <mesh position={[0, 0.27, -2.20]} material={mats.trimDark}>
        <boxGeometry args={[1.68, 0.16, 0.14]} />
      </mesh>
      {[-0.68, -0.52, 0.52, 0.68].map((ex, i) => (
        <mesh key={`ex-${i}`} position={[ex, 0.26, -2.27]} rotation={[Math.PI / 2, 0, 0]} material={mats.chrome}>
          <cylinderGeometry args={[0.048, 0.048, 0.12, 12]} />
        </mesh>
      ))}

      {/* Dark Wheel-Arch Wells + 4 Sculpted 5-Spoke Alloy Wheels */}
      {[
        [-0.94, 0.36, -1.32, -1],
        [0.94, 0.36, -1.32, 1],
        [-0.94, 0.36, 1.38, -1],
        [0.94, 0.36, 1.38, 1],
      ].map(([wx, wy, wz, side], i) => (
        <React.Fragment key={`wh-${i}`}>
          {/* Recessed dark fender arch liner */}
          <mesh position={[wx * 0.94, wy + 0.04, wz]} rotation={[0, 0, Math.PI / 2]} material={mats.trimDark}>
            <cylinderGeometry args={[0.42, 0.42, 0.28, 20]} />
          </mesh>
          <SculptedWheel
            pos={[wx, wy, wz]}
            side={side as 1 | -1}
            tireMat={mats.tire}
            rimMat={mats.chrome}
            caliperMat={mats.caliper}
            darkMat={mats.trimDark}
          />
        </React.Fragment>
      ))}

      {/* === OPEN TRUNK BAY PACKED WALL-TO-WALL WITH 10.000.000 € REAL CASH! (Revealed cleanly when trunk opens!) === */}
      {trunkOpen > 0.03 && (
        <>
          <mesh position={[0, 0.94, -1.58]} material={mats.trunkFoam}>
            <boxGeometry args={[1.56, 0.10, 1.06]} />
          </mesh>
          <group position={[0, 1.00, -1.58]}>
            {[-0.52, -0.26, 0.0, 0.26, 0.52].map((cx, ix) =>
              [-0.30, 0.0, 0.30].map((cz, iz) => (
                <React.Fragment key={`cash-${ix}-${iz}`}>
                  <mesh
                    position={[cx, 0.04, cz]}
                    rotation={[0, ((ix + iz) % 3 - 1) * 0.08, 0]}
                    material={cashRealMat}
                    castShadow
                  >
                    <boxGeometry args={[0.23, 0.08, 0.25]} />
                  </mesh>
                  <mesh
                    position={[cx * 0.92, 0.115, cz * 0.92]}
                    rotation={[0, ((ix - iz) % 3) * 0.11, 0]}
                    material={cashRealMat}
                    castShadow
                  >
                    <boxGeometry args={[0.21, 0.07, 0.23]} />
                  </mesh>
                </React.Fragment>
              ))
            )}
            <mesh position={[-0.75, 0.08, 0]} material={aluminumMat}>
              <boxGeometry args={[0.055, 0.22, 0.98]} />
            </mesh>
            <mesh position={[0.75, 0.08, 0]} material={aluminumMat}>
              <boxGeometry args={[0.055, 0.22, 0.98]} />
            </mesh>
          </group>
        </>
      )}

      {/* Animated Hinged Trunk Lid + Carbon Wing Spoiler (pivots cleanly at z = -1.04, y = 0.98) */}
      <group position={[0, 0.98, -1.04]} rotation={[trunkAngle, 0, 0]}>
        <mesh position={[0, 0.035, -0.58]} material={mats.paint} castShadow>
          <boxGeometry args={[1.66, 0.065, 1.18]} />
        </mesh>
        {/* Sculpted aerodynamic rear spoiler wing on twin pylons */}
        <mesh position={[-0.55, 0.11, -1.10]} material={mats.trimDark}>
          <boxGeometry args={[0.06, 0.12, 0.14]} />
        </mesh>
        <mesh position={[0.55, 0.11, -1.10]} material={mats.trimDark}>
          <boxGeometry args={[0.06, 0.12, 0.14]} />
        </mesh>
        <mesh position={[0, 0.18, -1.12]} material={mats.trimDark} castShadow>
          <boxGeometry args={[1.76, 0.045, 0.22]} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * Unmistakable Modern German Silver-Blue-Yellow `POLIZEI` Patrol Sedan (`GermanPoliceCruiser3D`)
 * Local coordinates: front nose along +Z, side doors along ±X!
 */
export const GermanPoliceCruiser3D: React.FC<{
  pos: [number, number, number];
  rotY?: number;
  redOn: boolean;
}> = ({ pos, rotY = 0, redOn }) => {
  const { bodyGeo, glassGeo, mats, sideTex, plateTex } = useMemo(() => {
    // True 3-box sculpted German patrol sedan side profile
    const s = new THREE.Shape();
    s.moveTo(-2.15, 0.30); // Rear bumper
    s.lineTo(-2.18, 0.86); // Rear trunk face
    s.lineTo(-1.35, 0.94); // Trunk deck
    s.lineTo(-0.88, 1.44); // Rear window pillar
    s.lineTo(0.55, 1.44);  // Sedan roof
    s.lineTo(1.12, 0.92);  // Raked front windshield
    s.lineTo(2.14, 0.82);  // Front hood
    s.quadraticCurveTo(2.26, 0.65, 2.22, 0.32); // Front bumper
    s.lineTo(2.05, 0.25);
    s.lineTo(-2.02, 0.25);
    s.closePath();

    const bGeo = new THREE.ExtrudeGeometry(s, {
      depth: 1.72,
      bevelEnabled: true,
      bevelThickness: 0.09,
      bevelSize: 0.06,
      bevelSegments: 3,
    });
    bGeo.translate(0, 0, -0.86);
    bGeo.rotateY(-Math.PI / 2);

    const gShape = new THREE.Shape();
    gShape.moveTo(-1.18, 0.97);
    gShape.lineTo(-0.82, 1.38);
    gShape.lineTo(0.50, 1.38);
    gShape.lineTo(0.98, 0.96);
    gShape.closePath();

    const gGeo = new THREE.ExtrudeGeometry(gShape, {
      depth: 1.90,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    gGeo.translate(0, 0, -0.95);
    gGeo.rotateY(-Math.PI / 2);

    const sTex = makePolizeiSideTex();
    const pTex = makeGermanPlateTex("B · POL 110");

    return {
      bodyGeo: bGeo,
      glassGeo: gGeo,
      sideTex: sTex,
      plateTex: pTex,
      mats: {
        silver: mkCarMat({ color: "#d5dde8", roughness: 0.28, metalness: 0.62 }),
        policeBlue: mkCarMat({ color: "#1d4ed8", roughness: 0.32, metalness: 0.45 }),
        trimDark: mkCarMat({ color: "#1a202c", roughness: 0.5, metalness: 0.35 }),
        chrome: mkCarMat({ color: "#e2e8f0", roughness: 0.2, metalness: 0.85 }),
        glass: mkCarMat({ color: "#1d3557", roughness: 0.14, metalness: 0.55 }),
        tire: mkCarMat({ color: "#17191f", roughness: 0.88, metalness: 0.08 }),
        caliper: mkCarMat({ color: "#64748b", roughness: 0.4, metalness: 0.6 }),
        sideLivery: new THREE.MeshBasicMaterial({ map: sTex }),
        plate: new THREE.MeshBasicMaterial({ map: pTex }),
        headlight: new THREE.MeshStandardMaterial({
          color: "#ffffff",
          emissive: "#e0f2fe",
          emissiveIntensity: 1.55,
          roughness: 0.15,
        }),
        taillight: new THREE.MeshStandardMaterial({
          color: "#ff2222",
          emissive: "#ff1414",
          emissiveIntensity: 1.4,
          roughness: 0.2,
        }),
        strobeRed: new THREE.MeshStandardMaterial({
          color: "#ff2424",
          emissive: "#ff1414",
          emissiveIntensity: 1.45,
          roughness: 0.15,
        }),
        strobeBlue: new THREE.MeshStandardMaterial({
          color: "#3b82f6",
          emissive: "#1d4ed8",
          emissiveIntensity: 1.85,
          roughness: 0.15,
        }),
      },
    };
  }, []);

  useEffect(
    () => () => {
      bodyGeo.dispose();
      glassGeo.dispose();
      sideTex.dispose();
      plateTex.dispose();
    },
    [bodyGeo, glassGeo, sideTex, plateTex]
  );

  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* Main German silver-metallic patrol sedan body */}
      <mesh geometry={bodyGeo} material={mats.silver} castShadow receiveShadow />
      {/* Tinted sedan greenhouse */}
      <mesh geometry={glassGeo} material={mats.glass} />

      {/* Blue police hood panel + crisp POLIZEI door liveries on BOTH sides! */}
      <mesh position={[0, 0.88, 1.55]} rotation={[0.08, 0, 0]} material={mats.policeBlue}>
        <boxGeometry args={[1.48, 0.04, 1.05]} />
      </mesh>
      <mesh position={[-0.965, 0.66, -0.05]} rotation={[0, -Math.PI / 2, 0]} material={mats.sideLivery}>
        <planeGeometry args={[2.55, 0.44]} />
      </mesh>
      <mesh position={[0.965, 0.66, -0.05]} rotation={[0, Math.PI / 2, 0]} material={mats.sideLivery}>
        <planeGeometry args={[2.55, 0.44]} />
      </mesh>

      {/* Side mirrors & B-pillars */}
      {[-0.94, 0.94].map((sx, i) => (
        <React.Fragment key={`pm-${i}`}>
          <mesh position={[sx, 1.16, -0.15]} material={mats.trimDark}>
            <boxGeometry args={[0.04, 0.42, 0.11]} />
          </mesh>
          <mesh position={[sx * 1.09, 1.00, 0.72]} material={mats.policeBlue}>
            <boxGeometry args={[0.18, 0.10, 0.12]} />
          </mesh>
        </React.Fragment>
      ))}

      {/* Front Grille, Headlights & German B · POL 110 License Plate */}
      <mesh position={[0, 0.56, 2.26]} material={mats.trimDark}>
        <boxGeometry args={[0.98, 0.24, 0.08]} />
      </mesh>
      {[-0.68, 0.68].map((hx, i) => (
        <mesh key={`phl-${i}`} position={[hx, 0.64, 2.22]} material={mats.headlight}>
          <boxGeometry args={[0.38, 0.14, 0.10]} />
        </mesh>
      ))}
      <mesh position={[0, 0.38, 2.31]} material={mats.plate}>
        <planeGeometry args={[0.52, 0.13]} />
      </mesh>
      {/* Rear Taillights */}
      {[-0.68, 0.68].map((tx, i) => (
        <mesh key={`ptl-${i}`} position={[tx, 0.68, -2.23]} material={mats.taillight}>
          <boxGeometry args={[0.42, 0.14, 0.06]} />
        </mesh>
      ))}

      {/* Aerodynamic Roof Police Lightbar (RTK-7 style flashing Blue/Red!) */}
      <group position={[0, 1.56, -0.10]}>
        {/* Mounting feet & white center pod */}
        <mesh position={[0, -0.04, 0]} material={mats.trimDark}>
          <boxGeometry args={[1.38, 0.06, 0.28]} />
        </mesh>
        <mesh position={[0, 0.04, 0]} material={mats.chrome}>
          <boxGeometry args={[0.42, 0.14, 0.28]} />
        </mesh>
        {/* Flashing left & right light pods */}
        <mesh position={[-0.48, 0.05, 0]} material={redOn ? mats.strobeBlue : mats.strobeRed}>
          <boxGeometry args={[0.52, 0.16, 0.30]} />
        </mesh>
        <mesh position={[0.48, 0.05, 0]} material={redOn ? mats.strobeRed : mats.strobeBlue}>
          <boxGeometry args={[0.52, 0.16, 0.30]} />
        </mesh>
      </group>

      {/* 4 Sculpted Wheels */}
      {[
        [-0.90, 0.36, -1.35, -1],
        [0.90, 0.36, -1.35, 1],
        [-0.90, 0.36, 1.35, -1],
        [0.90, 0.36, 1.35, 1],
      ].map(([wx, wy, wz, side], i) => (
        <SculptedWheel
          key={`pw-${i}`}
          pos={[wx, wy, wz]}
          side={side as 1 | -1}
          radius={0.35}
          width={0.22}
          tireMat={mats.tire}
          rimMat={mats.chrome}
          caliperMat={mats.caliper}
          darkMat={mats.trimDark}
        />
      ))}
    </group>
  );
};
