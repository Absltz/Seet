import gsap from "gsap";
import { HANDOFF_TIME, WORKBENCH_DURATION } from "./workbenchMotion.mjs";

let pending = null;
export const hasWorkbenchArrival = () => Boolean(pending && !pending.finished);

// Grow the paper from the measured avatar. Bring in the thread only once
// the paper is almost full size, so the lettering stays legible.
function panelEntrance(root, avatar) {
  const sidebar = root.querySelector(".sidebar");
  const panel = root.querySelector(".main-sheet");
  const bar = root.querySelector(".topbar");
  const composer = sidebar.querySelector(".composer");
  const box = sidebar.getBoundingClientRect();
  const sheet = panel.getBoundingClientRect();
  const travel = Math.min(sheet.width * .88, 940);
  const spring = Math.max(0, Math.min(7, (sheet.left - box.right) * .55));
  // Animate only the blank sheet. Scaling a panel full of messages forces
  // expensive re-rasterization on every change of scale.
  const paper = document.createElement("div");
  paper.className = "workbench-arrival-paper";
  paper.setAttribute("aria-hidden", "true");
  gsap.set(paper, { left: box.left, top: box.top, width: box.width, height: box.height });
  sidebar.before(paper);
  const x = avatar.left + avatar.width / 2 - box.left;
  const y = avatar.top + avatar.height / 2 - box.top;
  const sequence = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } });
  sequence
    .fromTo(bar, { y: -10, opacity: .001 }, { y: 0, opacity: 1, duration: .41 }, 1.23)
    .fromTo(paper, {
      transformOrigin: `${x}px ${y}px`, scaleX: avatar.width / box.width,
      scaleY: avatar.height / box.height, opacity: .001,
    }, { scaleX: 1, scaleY: 1, opacity: 1, duration: .49, ease: "power4.out" }, 1.48)
    .fromTo(sidebar, { opacity: .001 }, { opacity: 1, duration: .31 }, 1.73)
    // Move the full-size sheet through the workspace's right edge. Stop short
    // of the sidebar even at maximum rebound, regardless of viewport width.
    .fromTo(panel, { x: travel }, {
      x: -spring, duration: .42, ease: "power2.out",
    }, 1.56)
    .fromTo(panel, { opacity: .001 }, { opacity: 1, duration: .26 }, 1.56)
    .to(panel, { x: spring * .31, duration: .12, ease: "sine.inOut" }, 1.98)
    .to(panel, { x: 0, duration: .1, ease: "sine.inOut" }, 2.10)
    .fromTo(composer, { y: 14, opacity: .001 },
      { y: 0, opacity: 1, duration: .34 }, 1.86);
  return { sequence, paper };
}

// 主页与工作台共用这一张实时画布，落位时不销毁重建模型。
export function departForWorkbench(surface, commit) {
  const host = surface.querySelector(".home-hero .island-canvas");
  if (!host?.querySelector("canvas")) return null;
  const sourceRect = host.getBoundingClientRect();
  // 页尾入口不播放屏幕外的环绕，直接使用原来的短过渡。
  if (sourceRect.bottom <= 0 || sourceRect.top >= innerHeight) return null;
  const layer = document.createElement("div");
  layer.className = "workbench-arrival-layer";
  layer.setAttribute("aria-hidden", "true");
  document.body.append(layer);
  const detail = { host: layer, sourceRect };
  host.dispatchEvent(new CustomEvent("seet-workbench-capture", { detail }));
  if (!detail.runtime) { layer.remove(); return null; }
  const source = { runtime: detail.runtime, layer, target: null, finished: false };
  pending = source;
  const progress = { value: 0 };
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  // A resize can commit the route and finish the timeline in one tick.
  // Let the newly mounted assistant acquire this runtime before clearing pending.
  const timeline = gsap.timeline({ paused: true, onComplete: () => queueMicrotask(finish) });
  let committed = false, deadline, entrance;
  function navigate() {
    if (committed) return;
    committed = true;
    commit();
    const target = document.querySelector(".canvas-workbench .workbench-core-canvas");
    if (!target) {
      finish();
      return;
    }
    source.target = target;
    source.surface = target.closest(".canvas-workbench");
    const avatar = target.getBoundingClientRect();
    source.runtime.configureCoreDestination(avatar);
    source.surface.inert = true;
    entrance = panelEntrance(source.surface, avatar);
  }
  function cleanup() {
    source.finished = true;
    clearTimeout(deadline);
    preference.removeEventListener("change", settle);
    window.removeEventListener("resize", settle);
    document.removeEventListener("visibilitychange", onVisibility);
    entrance?.sequence.revert();
    entrance?.paper.remove();
    if (source.surface) source.surface.inert = false;
    layer.remove();
    if (pending === source) pending = null;
  }
  function finish() {
    if (source.finished) return;
    const target = source.target;
    if (target) {
      source.runtime.finishCore(target);
      if (source.options) source.runtime.attachCore(target, source.options);
      if (!target.isConnected) source.runtime.suspendCore();
    } else {
      timeline.kill();
      source.runtime.cancel();
    }
    cleanup();
  }
  function settle() {
    if (!source.finished) timeline.progress(1);
  }
  function onVisibility() {
    if (document.hidden) settle();
  }
  source.cancel = () => {
    if (source.finished) return;
    timeline.kill();
    source.runtime.cancel();
    cleanup();
  };
  source.runtime.workspaceFrame(0);
  const button = surface.querySelector(".hero-actions a");
  timeline
    .to(button, { y: 3, scale: .978, duration: .12, ease: "power2.out" }, 0)
    .to(surface, { opacity: 0, duration: .39, ease: "power2.inOut" }, .09)
    .to(progress, {
      value: 1, duration: WORKBENCH_DURATION, ease: "none",
      onUpdate() {
        const time = progress.value * WORKBENCH_DURATION;
        if (!committed && time >= HANDOFF_TIME) navigate();
        if (source.finished) return;
        source.runtime.workspaceFrame(progress.value);
        entrance?.sequence.time(time);
      },
    }, 0);
  deadline = setTimeout(settle, 4000);
  preference.addEventListener("change", settle, { once: true });
  window.addEventListener("resize", settle, { once: true });
  document.addEventListener("visibilitychange", onVisibility);
  timeline.play();
  // The route commit unmounts the home effect. The workspace now owns the flight.
  return { kill() { if (!committed) source.cancel(); } };
}

export async function mountWorkbenchCore(host, options) {
  if (pending && !pending.finished) {
    const source = pending;
    source.target = host;
    return {
      isCoreAvailable() { return source.runtime.isCoreAvailable(); },
      attachCore(nextHost, nextOptions) {
        source.target = nextHost;
        source.options = nextOptions;
        if (source.finished) source.runtime.attachCore(nextHost, nextOptions);
      },
      suspendCore() { if (source.finished) source.runtime.suspendCore(); },
      dispose() {
        if (source.finished) source.runtime.dispose();
        else source.cancel();
      },
    };
  }
  const { createDataIsland } = await import("./components/dataIsland.mjs");
  if (!host.isConnected) return null;
  return createDataIsland(host, [], { ...options, coreOnly: true });
}
