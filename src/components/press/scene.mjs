// Observe the DOM here. Only sizes, visibility and scroll progress need to
// cross the thread boundary, including while the models are being built.
export function createPress(host, initial, onReady, onFailure) {
  let canvas = document.createElement("canvas");
  let worker, renderer, disposed = false;
  let intersecting = false, centered = false;
  const dimensions = () => ({
    w: host.clientWidth, h: host.clientHeight, dpr: window.devicePixelRatio || 1,
  });
  const state = { ...dimensions(), p: initial.p, visible: false, centered };
  function send(change) {
    if (disposed) return;
    Object.assign(state, change);
    if (worker) worker.postMessage(change);
    else renderer?.update(change);
  }
  const visibility = () => send({ visible: intersecting && !document.hidden, centered });
  const resize = new ResizeObserver(() => send(dimensions()));
  const observe = new IntersectionObserver((entries) => {
    const entry = entries.at(-1);
    intersecting = entry.isIntersecting;
    centered = entry.intersectionRatio >= .995;
    visibility();
  }, { threshold: [0, .995] });

  function stopWorker() {
    if (!worker) return;
    worker.onerror = worker.onmessage = null;
    worker.terminate();
    worker = null;
  }
  async function useLocalCanvas() {
    if (disposed) return;
    stopWorker();
    // A transferred canvas cannot be reclaimed by the main thread.
    canvas.remove();
    canvas = document.createElement("canvas");
    host.appendChild(canvas);
    try {
      const { createPressRenderer } = await import("./pressRenderer.mjs");
      if (disposed) return;
      renderer = createPressRenderer(canvas, state, onReady, onFailure);
      renderer.update(state);
    } catch {
      if (!disposed) onFailure();
    }
  }

  host.appendChild(canvas);
  resize.observe(host);
  observe.observe(host);
  document.addEventListener("visibilitychange", visibility);
  if (canvas.transferControlToOffscreen && typeof Worker !== "undefined") {
    try {
      worker = new Worker(new URL("./press.worker.mjs", import.meta.url), { type: "module" });
      worker.onerror = (event) => {
        event.preventDefault();
        onFailure();
        useLocalCanvas();
      };
      worker.onmessage = ({ data }) => {
        if (data === "ready") onReady();
        else onFailure();
      };
      const offscreen = canvas.transferControlToOffscreen();
      worker.postMessage({ ...state, canvas: offscreen }, [offscreen]);
    } catch {
      useLocalCanvas();
    }
  } else useLocalCanvas();

  return {
    update({ p }) { send({ p }); },
    dispose() {
      disposed = true;
      resize.disconnect();
      observe.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      stopWorker();
      renderer?.dispose();
      canvas.remove();
    },
  };
}
