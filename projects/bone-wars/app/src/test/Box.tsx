import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { getInputProps } from "remotion";
import { EffectComposer, Vignette } from "@react-three/postprocessing";
export const BoxTest: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#336" }}>
      <ThreeCanvas width={1080} height={1920} camera={{ fov: 40, position: [0, 0, 6] }}>
        <ambientLight intensity={0.5} /><directionalLight position={[2, 3, 4]} />
        <mesh rotation={[0.4, f * 0.05, 0]}><boxGeometry args={[2, 2, 2]} /><meshStandardMaterial color="red" /></mesh>
        {(getInputProps() as any).comp ? <EffectComposer multisampling={(getInputProps() as any).msaa ?? 0} frameBufferType={(getInputProps() as any).ub ? THREE.UnsignedByteType : THREE.HalfFloatType}><Vignette darkness={0.9} /></EffectComposer> : null}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
