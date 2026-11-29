import React from "react";
import { Composition } from "remotion";
import { BoxTest } from "./test/Box";
import { Sheet } from "./test/Sheet";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { BonesShort, BONES_FRAMES } from "./videos/bones/Bones";
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BoxTest" component={BoxTest} durationInFrames={30} fps={30} width={1080} height={1920} />
    <Composition id="Sheet" component={Sheet} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="BonesShort" component={BonesShort} durationInFrames={BONES_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
