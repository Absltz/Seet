import * as T from "three";
import { frame, stops } from "./story.mjs";
import { lightStage, palette, destroy } from "./studio.mjs";
import { makeLedger } from "./ledger.mjs";
import { makeMachine } from "./machine.mjs";
import { makePaper } from "./paper.mjs";

// The same renderer runs on a worker canvas or a regular browser canvas.
export function createPressRenderer(canvas, initial, onReady, onFailure) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(32, 1, 0.5, 60);
  const env = lightStage(renderer, scene);
  const materials = palette();
  const models = [
    makeLedger(scene, materials),
    makeMachine(scene, materials),
    makePaper(scene, materials),
  ];
  let state = frame(initial.p),
    extra = 0,
    ready = false,
    sized = false,
    visible = false,
    centered = false,
    disposed = false,
    pending = 0,
    dirty = true,
    elapsed = 0,
    last = 0;
  function tick(ms) {
    pending = 0;
    if (disposed || !visible) return;
    // While the hero or the following section is moving past, the end
    // poses can travel with the page without repainting a second canvas.
    if (dirty || ms - last >= 32) {
      if (last) elapsed += Math.min(50, ms - last) / 1000;
      for (const update of models) update(state, elapsed);
      renderer.render(scene, camera);
      if (!last) onReady();
      last = ms;
      dirty = false;
    }
    if (centered || (state.p > 0 && state.p < 1)) pending = requestAnimationFrame(tick);
  }
  function start() {
    if (!pending && ready && sized && visible && !disposed)
      pending = requestAnimationFrame(tick);
  }
  function size({ w, h, dpr }) {
    if (!w || !h) return;
    const scale = Math.min(
      2,
      Math.max(1, dpr),
      Math.sqrt(1600000 / (w * h)),
    );
    if (sized && canvas.width === Math.floor(w * scale) &&
        canvas.height === Math.floor(h * scale) && camera.aspect === w / h) return;
    renderer.setDrawingBufferSize(w, h, scale);
    sized = true;
    camera.aspect = w / h;
    const worldHeight = Math.max(8.66, 8.32 / camera.aspect);
    extra = (worldHeight - 8.66) * 0.57;
    state = frame(state.p, extra);
    camera.position.z =
      worldHeight / (2 * Math.tan((camera.fov * Math.PI) / 360));
    camera.updateProjectionMatrix();
    dirty = true;
    start();
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(pending);
    canvas.removeEventListener("webglcontextlost", lost);
    destroy(scene);
    env.dispose();
    renderer.dispose();
    if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
  }
  function lost() {
    dispose();
    onFailure();
  }
  canvas.addEventListener("webglcontextlost", lost);
  size(initial);
  // Compile every chapter, including groups that start outside the frustum.
  // Keep the posters in place until the first live frame is ready.
  renderer.compileAsync(scene, camera).then(() => {
    if (disposed) return;
    // Spread buffer and texture uploads over separate frames while hidden.
    let index = 0;
    function warm() {
      if (disposed) return;
      try {
        const pose = frame(stops[index++], extra);
        for (const update of models) update(pose, 0);
        renderer.render(scene, camera);
      } catch {
        lost();
        return;
      }
      if (index < stops.length) {
        pending = requestAnimationFrame(warm);
        return;
      }
      pending = 0;
      ready = true;
      start();
    }
    pending = requestAnimationFrame(warm);
  }).catch(() => { if (!disposed) lost(); });
  return {
    update(next) {
      if (next.w !== undefined) size(next);
      if (next.visible !== undefined) {
        visible = next.visible;
        centered = next.centered;
      }
      if (next.p !== undefined) {
        state = frame(next.p, extra);
        dirty = true;
      }
      start();
    },
    dispose,
  };
}
