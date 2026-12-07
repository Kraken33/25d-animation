import React, { useMemo } from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { createContactShadowTexture } from "../ep01-bunker/pbrLocal";

type Sneaker3DProps = {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  upperColor?: string;
  accentColor?: string;
  soleColor?: string;
  /** Optional glowing digital counter screen texture on the midsole. Omit/null for Opa's counterless shoes! */
  counterTex?: THREE.Texture | null;
  /** Optional ankle/leg cylinder sticking up out of the shoe */
  showLeg?: boolean;
  legColor?: string;
  /** Render a second staggered shoe peeking behind for realistic pair framing! */
  showPair?: boolean;
  /** Crisp 2D inked cartoon hands grabbing heel & toe trying to pull the shoe off (ref_part1 r2c6!) */
  pullHands?: boolean;
  /** Animated tug jitter when pullHands is true */
  pullTug?: number;
  /** Optional mid-stride lift & toe-tilt (keeps contact shadow grounded on sidewalk underneath!) */
  stepLift?: number;
  stepTilt?: number;
  /** Flip sneaker pair to face LEFT (toes pointing -X, pair shoe still staggered behind) for reverse-angle shots like Act 7 #67! */
  faceLeft?: boolean;
};

/** Draws a crisp 2D cartoon hand with green sleeve & inked fingers on a transparent canvas */
function createCartoonPullHandTexture(mirror: boolean): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 180;
  const ctx = c.getContext("2d")!;
  ctx.save();
  if (mirror) {
    ctx.translate(256, 0);
    ctx.scale(-1, 1);
  }
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const INK = "#1d1126";

  // Green sweater sleeve entering from left edge
  ctx.fillStyle = "#3c9e78";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-10, 42);
  ctx.lineTo(104, 72);
  ctx.lineTo(94, 132);
  ctx.lineTo(-10, 108);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cartoon palm + 3 gripping fingers reaching right to tug shoe edge
  ctx.fillStyle = "#f5cfa8";
  ctx.beginPath();
  ctx.ellipse(134, 100, 44, 34, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Individual curved gripping fingers
  const fingers: [number, number, number, number, number][] = [
    [168, 80, 26, 12, -0.25],
    [178, 102, 28, 12, 0.08],
    [166, 124, 24, 11, 0.35],
    [146, 136, 20, 11, 0.72],
  ];
  for (const [fx, fy, rx, ry, rot] of fingers) {
    ctx.beginPath();
    ctx.ellipse(fx, fy, rx, ry, rot, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const SingleSneaker: React.FC<{
  position?: [number, number, number];
  rotation?: [number, number, number];
  upperColor: string;
  accentColor: string;
  soleColor: string;
  counterTex: THREE.Texture | null;
  showLeg: boolean;
  legColor: string;
  stepLift?: number;
  stepTilt?: number;
}> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  upperColor,
  accentColor,
  soleColor,
  counterTex,
  showLeg,
  legColor,
  stepLift = 0,
  stepTilt = 0,
}) => {
  const { soleGeo, upperGeo, heelGeo, chevronGeo, soleEdges, upperEdges, heelEdges, chevEdges, shadowTex, mats } = useMemo(() => {
    // 1. Sleek curved athletic midsole silhouette
    const soleShape = new THREE.Shape();
    soleShape.moveTo(-0.74, 0.04);
    soleShape.lineTo(0.70, 0.04);
    soleShape.quadraticCurveTo(0.86, 0.06, 0.88, 0.16);
    soleShape.quadraticCurveTo(0.84, 0.24, 0.68, 0.25);
    soleShape.lineTo(-0.68, 0.28);
    soleShape.quadraticCurveTo(-0.78, 0.26, -0.78, 0.14);
    soleShape.closePath();

    const soleG = new THREE.ExtrudeGeometry(soleShape, {
      depth: 0.44,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.03,
      bevelSegments: 4,
    });
    soleG.translate(0, 0, -0.22);

    // 2. Aerodynamic sculpted running-shoe upper
    const upShape = new THREE.Shape();
    upShape.moveTo(-0.70, 0.25);
    upShape.lineTo(0.78, 0.22);
    upShape.quadraticCurveTo(0.82, 0.34, 0.56, 0.42);
    upShape.quadraticCurveTo(0.28, 0.52, 0.06, 0.68);
    upShape.quadraticCurveTo(-0.04, 0.72, -0.10, 0.62);
    upShape.quadraticCurveTo(-0.24, 0.54, -0.44, 0.66);
    upShape.quadraticCurveTo(-0.66, 0.66, -0.70, 0.44);
    upShape.closePath();

    const upG = new THREE.ExtrudeGeometry(upShape, {
      depth: 0.38,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.035,
      bevelSegments: 4,
    });
    upG.translate(0, 0, -0.19);

    // 3. Bold angled athletic heel wrap panel (matches ref sneaker!)
    const heelShape = new THREE.Shape();
    heelShape.moveTo(-0.72, 0.25);
    heelShape.lineTo(-0.24, 0.25);
    heelShape.lineTo(-0.34, 0.62);
    heelShape.quadraticCurveTo(-0.56, 0.66, -0.72, 0.44);
    heelShape.closePath();
    const hG = new THREE.ExtrudeGeometry(heelShape, {
      depth: 0.46,
      bevelEnabled: true,
      bevelThickness: 0.024,
      bevelSize: 0.02,
      bevelSegments: 3,
    });
    hG.translate(0, 0, -0.23);

    // 4. Sleek V-chevron side wing stripe (proud of upperGeo for zero Z-fighting!)
    const chevShape = new THREE.Shape();
    chevShape.moveTo(0.14, 0.28);
    chevShape.lineTo(0.68, 0.28);
    chevShape.lineTo(0.54, 0.37);
    chevShape.lineTo(0.20, 0.45);
    chevShape.lineTo(0.16, 0.38);
    chevShape.lineTo(0.42, 0.33);
    chevShape.closePath();
    const cG = new THREE.ExtrudeGeometry(chevShape, { depth: 0.03, bevelEnabled: false });

    return {
      soleGeo: soleG,
      upperGeo: upG,
      heelGeo: hG,
      chevronGeo: cG,
      soleEdges: new THREE.EdgesGeometry(soleG, 36),
      upperEdges: new THREE.EdgesGeometry(upG, 36),
      heelEdges: new THREE.EdgesGeometry(hG, 32),
      chevEdges: new THREE.EdgesGeometry(cG, 28),
      shadowTex: createContactShadowTexture(),
      mats: {
        upper: new THREE.MeshStandardMaterial({ color: upperColor, roughness: 0.56, metalness: 0.06 }),
        accent: new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.46, metalness: 0.14 }),
        sole: new THREE.MeshStandardMaterial({ color: soleColor, roughness: 0.46, metalness: 0.10 }),
        tread: new THREE.MeshStandardMaterial({ color: "#191e27", roughness: 0.85 }),
        seam: new THREE.MeshStandardMaterial({ color: "#1d1126", roughness: 0.7 }),
        lace: new THREE.MeshStandardMaterial({ color: "#1d1126", roughness: 0.65 }),
        bezel: new THREE.MeshStandardMaterial({ color: "#0b111c", roughness: 0.22, metalness: 0.65 }),
        leg: new THREE.MeshStandardMaterial({ color: legColor, roughness: 0.78 }),
        ankleSkin: new THREE.MeshStandardMaterial({ color: "#f3cdb0", roughness: 0.75 }),
        inkLine: new THREE.LineBasicMaterial({ color: "#1d1126" }),
      },
    };
  }, [upperColor, accentColor, soleColor, legColor]);

  return (
    <group position={position} rotation={rotation}>
      {/* Grounded contact shadow stays directly on the pavement while lifted shoe floats above it! */}
      <mesh
        position={[0.04, 0.005, 0.02]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[Math.max(0.75, 1 - stepLift * 0.7), Math.max(0.75, 1 - stepLift * 0.7), 1]}
        onUpdate={(m) => m.layers.set(NOINK)}
      >
        <planeGeometry args={[2.05, 0.96]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={Math.max(0.45, 0.78 - stepLift * 0.9)} depthWrite={false} />
      </mesh>
      <group position={[0, stepLift, 0]} rotation={[0, 0, stepTilt]}>
      {/* Dark outsole base */}
      <mesh position={[0.05, 0.02, 0]} material={mats.tread} castShadow receiveShadow>
        <boxGeometry args={[1.56, 0.06, 0.48]} />
      </mesh>
      {/* Sculpted midsole + crisp cel edges + dark horizontal seam rim */}
      <mesh geometry={soleGeo} material={mats.sole} castShadow receiveShadow />
      <lineSegments geometry={soleEdges} material={mats.inkLine} onUpdate={(m) => m.layers.set(NOINK)} />
      <mesh position={[0.04, 0.255, 0.245]} material={mats.seam}>
        <boxGeometry args={[1.48, 0.018, 0.015]} />
      </mesh>
      <mesh position={[0.04, 0.255, -0.245]} material={mats.seam}>
        <boxGeometry args={[1.48, 0.018, 0.015]} />
      </mesh>
      {/* Sculpted curved running-shoe upper + cel edges */}
      <mesh geometry={upperGeo} material={mats.upper} castShadow receiveShadow />
      <lineSegments geometry={upperEdges} material={mats.inkLine} onUpdate={(m) => m.layers.set(NOINK)} />
      {/* Bold angled heel wrap panel + cel edges */}
      <mesh geometry={heelGeo} material={mats.accent} castShadow receiveShadow />
      <lineSegments geometry={heelEdges} material={mats.inkLine} onUpdate={(m) => m.layers.set(NOINK)} />
      {/* Sleek V-chevron athletic wing cleanly proud of upper surface + cel edges on BOTH sides */}
      <mesh geometry={chevronGeo} position={[0, 0, 0.242]} material={mats.accent} castShadow />
      <lineSegments geometry={chevEdges} position={[0, 0, 0.244]} material={mats.inkLine} onUpdate={(m) => m.layers.set(NOINK)} />
      <mesh geometry={chevronGeo} position={[0, 0, -0.272]} material={mats.accent} castShadow />
      <lineSegments geometry={chevEdges} position={[0, 0, -0.274]} material={mats.inkLine} onUpdate={(m) => m.layers.set(NOINK)} />
      {/* Dark laces notch accents across forefoot */}
      {[0.14, 0.26, 0.38].map((lx, i) => (
        <mesh key={lx} position={[lx, 0.59 - i * 0.055, 0]} rotation={[0, 0, -0.35]} material={mats.lace} castShadow>
          <boxGeometry args={[0.055, 0.036, 0.32]} />
        </mesh>
      ))}
      {/* Recessed Glowing Digital LED Step Counter (proud of upper + heel) */}
      {counterTex && (
        <group position={[-0.06, 0.36, 0.262]}>
          <mesh position={[0, 0, -0.004]} material={mats.bezel}>
            <boxGeometry args={[0.42, 0.21, 0.028]} />
          </mesh>
          <mesh position={[0, 0, 0.016]} onUpdate={(m) => m.layers.set(NOINK)}>
            <planeGeometry args={[0.36, 0.165]} />
            <meshBasicMaterial map={counterTex} toneMapped={false} />
          </mesh>
        </group>
      )}
      {/* Ankle sock/skin peek + subtle shadow collar + pants leg rising cleanly out of ankle collar */}
      {showLeg && (
        <>
          <mesh position={[-0.32, 0.62, 0]} material={mats.seam}>
            <cylinderGeometry args={[0.135, 0.135, 0.04, 16]} />
          </mesh>
          <mesh position={[-0.32, 0.72, 0]} material={mats.ankleSkin} castShadow receiveShadow>
            <cylinderGeometry args={[0.115, 0.11, 0.24, 16]} />
          </mesh>
          <mesh position={[-0.32, 1.44, 0]} material={mats.leg} castShadow receiveShadow>
            <cylinderGeometry args={[0.155, 0.145, 1.28, 16]} />
          </mesh>
        </>
      )}
      </group>
    </group>
  );
};

export const Sneaker3D: React.FC<Sneaker3DProps> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  upperColor = "#e8edf4",
  accentColor = "#dba029",
  soleColor = "#dce3ec",
  counterTex = null,
  showLeg = true,
  legColor = "#1f2e66",
  showPair = true,
  pullHands = false,
  pullTug = 0,
  stepLift = 0,
  stepTilt = 0,
  faceLeft = false,
}) => {
  const handTex = useMemo(() => {
    if (!pullHands) return null;
    return {
      left: createCartoonPullHandTexture(false),
      right: createCartoonPullHandTexture(true),
    };
  }, [pullHands]);

  return (
    <group position={position} rotation={rotation} scale={[scale, scale, scale]}>
      <SingleSneaker
        rotation={[0, faceLeft ? Math.PI : 0, 0]}
        upperColor={upperColor}
        accentColor={accentColor}
        soleColor={soleColor}
        counterTex={counterTex}
        showLeg={showLeg}
        legColor={legColor}
        stepLift={stepLift}
        stepTilt={stepTilt}
      />
      {showPair && (
        <SingleSneaker
          position={[faceLeft ? -0.24 : 0.24, 0, -0.62]}
          rotation={[0, faceLeft ? Math.PI - 0.06 : 0.06, 0]}
          upperColor={upperColor}
          accentColor={accentColor}
          soleColor={soleColor}
          counterTex={null}
          showLeg={showLeg}
          legColor={legColor}
        />
      )}

      {/* Crisp 2D inked cartoon hands grabbing heel & toe desperately tugging shoe off! */}
      {pullHands && handTex && (
        <group position={[0, pullTug * 0.04, 0.34]}>
          <mesh position={[-0.78, 0.44, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
            <planeGeometry args={[0.78, 0.55]} />
            <meshBasicMaterial map={handTex.left} transparent alphaTest={0.05} />
          </mesh>
          <mesh position={[0.76, 0.42, 0]} onUpdate={(m) => m.layers.set(NOINK)}>
            <planeGeometry args={[0.78, 0.55]} />
            <meshBasicMaterial map={handTex.right} transparent alphaTest={0.05} />
          </mesh>
        </group>
      )}
    </group>
  );
};
