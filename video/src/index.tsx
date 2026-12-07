import React from "react";
import { Composition, registerRoot } from "remotion";
import { DEMO_FRAMES, Demo } from "./Demo";
import { FPS, H, W } from "./theme";

const Root: React.FC = () => (
  <Composition id="Demo" component={Demo} durationInFrames={DEMO_FRAMES} fps={FPS} width={W} height={H} />
);
registerRoot(Root);
