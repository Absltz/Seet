import { createPressRenderer } from "./pressRenderer.mjs";

let renderer;
self.onmessage = ({ data }) => {
  if (data.canvas) {
    renderer = createPressRenderer(
      data.canvas,
      data,
      () => self.postMessage("ready"),
      () => self.postMessage("lost"),
    );
  } else {
    renderer.update(data);
  }
};
