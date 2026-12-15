import * as THREE from "three";
import gsap from "gsap";
import { createScenePainter } from "./sceneFrame.mjs";
import { lightStage } from "./press/studio.mjs";
import { createExhibits, createAICore } from "./exhibitGeometry.mjs";
import { arrivalFrame, arrivalFrustum } from "../arrivalMotion.mjs";
import { workbenchOrbitFrame } from "../workbenchMotion.mjs";
import {
  orbitPose,
  frontExhibit,
  frontRightExhibit,
  nextExhibit,
  HOME_DWELL,
  HOME_TRANSITION,
  HOME_MODEL_SCALE,
  carouselFrame,
  sceneFramingScale as framingScale,
} from "./exhibitMotion.mjs";
let transferredScene = null;

export function createDataIsland(host, labels, { reduced, onFailure, coreOnly = false }) {
  if (host.closest(".home-hero") && transferredScene) {
    const existing = transferredScene;
    transferredScene = null;
    if (!reduced) {
      existing.adopt(host, labels, onFailure);
      return existing;
    }
    existing.cancel();
  }
  let disposed = false,
    transferring = false,
    adopted = false,
    homeHost,
    homeLabels,
    expiry;
  let mode = coreOnly ? "workspace" : host.closest(".login-visual") ? "login" : "home";
  let active = 0,
    phase = Math.PI / 2,
    elapsed = 0,
    homeClock = 0,
    transitioning = false,
    arrival = null;
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.domElement.setAttribute("aria-hidden", "true");
  renderer.domElement.dataset.sceneId = crypto.randomUUID();
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-6, 6, 5, -5, 0.1, 80);
  camera.position.set(8, 7, 10);
  camera.lookAt(0, 1.1, 0);
  const painter = createScenePainter(() => renderer.render(scene, camera));
  const envTarget = lightStage(renderer, scene);
  const exhibits = coreOnly ? [] : createExhibits();
  exhibits.forEach((g) => scene.add(g));
  const core = createAICore(mode === "login");
  scene.add(core);
  const coreLabel = core.children.find(object => object.isSprite);
  const labelFront = camera.getWorldDirection(new THREE.Vector3()).negate().multiplyScalar(.8);
  const labelInverse = new THREE.Quaternion();
  // 标签也参加深度测试，位于模型背面时不会透过另一物体显示。
  function faceCoreLabel() {
    if (!coreLabel) return;
    coreLabel.material.depthTest = true;
    coreLabel.position.copy(labelFront).applyQuaternion(labelInverse.copy(core.quaternion).invert());
  }
  let width = 1,
    height = 1,
    ticking = false,
    visible = true,
    suspended = false,
    contextLost = false;
  const animations = new Set();
  function animate(target, vars) {
    let tween;
    tween = gsap.to(target, {
      ...vars,
      onUpdate: () => {
        vars.onUpdate?.();
        render();
      },
      onComplete: () => {
        animations.delete(tween);
        vars.onComplete?.();
      },
    });
    animations.add(tween);
    return tween;
  }
  function emit() {
    renderer.domElement.dataset.exhibit = String(active);
    renderer.domElement.dataset.mode = mode;
    host.dispatchEvent(
      new CustomEvent("seet-scene-state", { detail: { index: active, mode } }),
    );
  }
  // Position the guide behind the exhibits along the camera axis so it
  // follows their projected path at every aspect ratio.
  const track = mode === "login" ? new THREE.Group() : null;
  if (track) {
    const points = Array.from({length: 240}, (_, i) => {
      const p = orbitPose(0, i * Math.PI / 120);
      return new THREE.Vector3(p.x, p.y, p.z);
    });
    const guide = new THREE.BufferGeometry().setFromPoints(points);
    const pins = new THREE.BufferGeometry().setFromPoints(points.filter((_, i) => i % 20 === 0));
    const ink = { color: 0xbfcead, transparent: true, depthWrite: false, toneMapped: false };
    track.add(new THREE.LineLoop(guide, new THREE.LineBasicMaterial({...ink, opacity: .29})));
    track.add(new THREE.Points(pins, new THREE.PointsMaterial({...ink, opacity: .68, size: 3})));
    track.position.copy(labelFront).multiplyScalar(-5);
    scene.add(track);
  }
  function orbitLayout() {
    exhibits.forEach((group, i) => {
      const p = orbitPose(i, phase);
      group.position.set(p.x, p.y, p.z);
      group.scale.setScalar(0.56);
      group.rotation.y = 0.4 + Math.sin(phase * 0.6 + i) * 0.14;
    });
    active = frontRightExhibit(phase);
    renderer.domElement.dataset.arrivalExhibit = String(active);
    renderer.domElement.dataset.frontExhibit = String(frontExhibit(phase));
  }
  function homeLayout() {
    core.visible = false;
    exhibits.forEach((group, i) => {
      group.visible = i === active;
      group.position.set(0, 1.1, 0);
      group.scale.setScalar(HOME_MODEL_SCALE);
      group.rotation.y = 0.27;
    });
    emit();
  }
  function materialsOf(group) {
    const result = new Set();
    group.traverse((o) => {
      if (o.material)
        for (const m of Array.isArray(o.material) ? o.material : [o.material])
          result.add(m);
    });
    return result;
  }
  // Independent palettes keep the lens translucent when an exhibit returns.
  const resting = new Map();
  [...exhibits, core].forEach(group => {
    for (const mat of materialsOf(group)) resting.set(mat, {opacity: mat.opacity, transparent: mat.transparent});
  });
  function setFade(mat, factor) {
    const base = resting.get(mat);
    const transparent = base.transparent || factor < 1;
    if (mat.transparent !== transparent) {
      mat.transparent = transparent;
      mat.needsUpdate = true;
    }
    mat.opacity = base.opacity * factor;
  }
  function fade(group, opacity, duration) {
    const materials = materialsOf(group);
    const fade = { factor: 1 };
    animate(fade, { factor: opacity, duration, ease: "sine.inOut",
      onUpdate: () => materials.forEach(material => setFade(material, fade.factor)),
    });
  }
  function enterHome(sourceRect) {
    active = frontRightExhibit(phase);
    renderer.domElement.dataset.capturedExhibit = String(active);
    const selected = exhibits[active];
    const unitsPerPixel = frameScale(width, height);
    const projected = selected.position.clone().project(camera);
    const depth = new THREE.Vector3(0, 1.1, 0).project(camera).z;
    arrival = {
      unitsPerPixel,
      center: { x: sourceRect.left + width / 2, y: sourceRect.top + height / 2 },
      start: {
        x: sourceRect.left + ((projected.x + 1) * width) / 2,
        y: sourceRect.top + ((1 - projected.y) * height) / 2,
      },
      startScale: selected.scale.x,
      depth,
      path: null,
    };
    mode = "home";
    homeClock = 0;
    transitioning = true;
    emit();
    track?.children.forEach(({ material }) => animate(material, {
      opacity: 0, duration: .35, onComplete: () => { track.visible = false; },
    }));
    animate(core.scale, {
      x: 0.001,
      y: 0.001,
      z: 0.001,
      duration: 0.65,
      ease: "power2.in",
      onComplete: () => {
        core.visible = false;
      },
    });
    exhibits.forEach((group, i) => {
      // The selected model is driven only by the shared flight progress.
      if (i !== active) {
        fade(group, 0, 0.55);
        animate(group.scale, {
          x: 0.2,
          y: 0.2,
          z: 0.2,
          duration: 0.65,
          ease: "power2.in",
          onComplete: () => {
            group.visible = false;
          },
        });
      }
    });
  }
  const arrivalPosition = new THREE.Vector3();
  function applyArrival(progress) {
    if (!arrival?.path) return;
    const selected = exhibits[active];
    const pose = arrivalFrame(progress, arrival.path);
    arrivalPosition.set((pose.x / width) * 2 - 1, 1 - (pose.y / height) * 2, arrival.depth).unproject(camera);
    selected.position.copy(arrivalPosition);
    selected.scale.setScalar(pose.scale);
    // 飞行时保留同一朝向，形状不因转向改变宽度；落位后继续自转。
    render();
    return pose;
  }

  function cycle() {
    if (transitioning || disposed) return;
    transitioning = true;
    const outgoing = exhibits[active];
    active = nextExhibit(active);
    const incoming = exhibits[active];
    const oldYaw = outgoing.rotation.y;
    const stand = host.closest(".data-sculpture");
    const oldMaterials = materialsOf(outgoing),
      newMaterials = materialsOf(incoming);
    incoming.visible = true;
    incoming.position.set(0, 1.1, 0);
    incoming.rotation.set(0, 0.06, 0);
    const progress = { value: 0 };
    const update = () => {
      const pose = carouselFrame(progress.value);
      stand?.style.setProperty("--shadow-width", String((pose.outScale + pose.inScale) / HOME_MODEL_SCALE));
      outgoing.scale.setScalar(Math.max(0.001, pose.outScale));
      incoming.scale.setScalar(Math.max(0.001, pose.inScale));
      outgoing.rotation.y = oldYaw + progress.value * 0.15;
      incoming.rotation.y = 0.06 + pose.incoming * 0.21;
      oldMaterials.forEach((m) => setFade(m, pose.outOpacity));
      newMaterials.forEach((m) => setFade(m, pose.inOpacity));
    };
    update();
    emit();
    animate(progress, {
      value: 1,
      duration: HOME_TRANSITION,
      ease: "none",
      onUpdate: update,
      onComplete: () => {
        outgoing.visible = false;
        incoming.scale.setScalar(HOME_MODEL_SCALE);
        transitioning = false;
        homeClock = 0;
      },
    });
  }
  if (mode === "login") orbitLayout();
  else if (mode === "home") homeLayout();
  const frameScale = (w, h) => mode === "workspace"
    ? 3.3 / Math.max(1, Math.min(w, h))
    : framingScale(w, h) / (mode === "login" ? 1.12 : 1);
  function render() {
    // 正常动效由同一个 GSAP 时钟在更新所有姿态后绘制，避免隔帧追赶。
    if (!disposed && !contextLost && !suspended && !ticking) painter.request();
  }
  let pixelRatio = 0;
  function resize(force = false) {
    if (suspended || disposed || contextLost) return;
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    // Bound the backing buffer when the enlarged login canvas extends past the screen.
    const ratio = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(3200000 / (w * h)));
    if (width !== w || height !== h || pixelRatio !== ratio) {
      width = w;
      height = h;
      pixelRatio = ratio;
      renderer.setDrawingBufferSize(width, height, ratio);
    } else if (!force) return;
    Object.assign(camera, arrivalFrustum(
      width, height,
      arrival?.unitsPerPixel ?? frameScale(width, height),
      arrival?.center,
    ));
    camera.updateProjectionMatrix();
    faceCoreLabel();
    painter.drawNow();
  }
  function tick(_time, deltaTime) {
    if (disposed || contextLost || suspended || reduced || !visible || document.hidden) return;
    const dt = Math.min(deltaTime / 1000, 0.05);
    elapsed += dt;
    if (mode === "home" || mode === "login") {
      for (const exhibit of exhibits) if (exhibit.visible) exhibit.userData.animate?.(elapsed);
    }
    if (mode === "login") {
      phase += dt * 0.22;
      orbitLayout();
      core.rotation.y += dt * 0.18;
      core.position.y = 1.1 + Math.sin(elapsed * 0.9) * 0.07;
    } else if (mode === "workspace") {
      core.rotation.y += dt * .55;
      core.rotation.z = Math.sin(elapsed * .65) * .09;
    } else if (mode === "rendezvous") {
      core.rotation.y += dt * .65;
    } else if (!transitioning) {
      exhibits[active].rotation.y += dt * 0.14;
      homeClock += dt;
      if (homeClock >= HOME_DWELL) cycle();
    }
    // GSAP 的 tween 更新先完成，再提交这一帧，画布和动画进度不再差一帧。
    faceCoreLabel();
    painter.drawNow();
  }
  function schedule() {
    if (!disposed && !contextLost && !suspended && !ticking && !reduced && visible && !document.hidden) {
      ticking = true;
      gsap.ticker.add(tick);
    }
  }
  function stop() {
    gsap.ticker.remove(tick);
    ticking = false;
  }
  const resizeObserver = new ResizeObserver(() => resize());
  resizeObserver.observe(host);
  const intersection = new IntersectionObserver((entries) => {
    const entry = entries.find(item => item.target === host);
    if (!entry) return;
    visible = entry.isIntersecting;
    animations.forEach((tween) => tween.paused(!visible || document.hidden));
    if (!visible) {
      stop();
    } else schedule();
  });
  intersection.observe(host);
  function visibility() {
    animations.forEach((t) => t.paused(document.hidden || !visible));
    if (document.hidden) {
      stop();
    } else schedule();
  }
  document.addEventListener("visibilitychange", visibility);
  function lost(event) {
    event.preventDefault();
    contextLost = true;
    stop();
    onFailure();
  }
  renderer.domElement.addEventListener("webglcontextlost", lost);
  function rehost(nextHost, nextLabels) {
    host.removeEventListener("seet-capture", capture);
    host.removeEventListener("seet-workbench-capture", captureWorkbench);
    resizeObserver.unobserve(host);
    intersection.unobserve(host);
    host = nextHost;
    labels = nextLabels;
    host.appendChild(renderer.domElement);
    host.addEventListener("seet-capture", capture);
    host.addEventListener("seet-workbench-capture", captureWorkbench);
    resizeObserver.observe(host);
    intersection.observe(host);
    resize(true);
    emit();
  }
  function capture(event) {
    if (disposed || reduced || !event.detail.host) return;
    // Freeze the orbital instant at authentication success, not at a later React render.
    orbitLayout();
    enterHome(event.detail.sourceRect);
    transferring = true;
    transferredScene = api;
    rehost(event.detail.host, []);
    event.detail.runtime = api;
    expiry = setTimeout(() => {
      if (!adopted) api.cancel();
    }, 5000);
  }
  let workspaceMotion = null;
  const projectedCore = new THREE.Vector3();
  function screenPosition(object, point) {
    projectedCore.set(point.x / width * 2 - 1, 1 - point.y / height * 2, workspaceMotion.depth).unproject(camera);
    // 屏幕内的椭圆和沿视线的纵深构成一个真正的三维圆周。
    projectedCore.addScaledVector(viewFront, (point.depth || 0) * arrival.unitsPerPixel);
    object.position.copy(projectedCore);
  }
  const viewFront = camera.getWorldDirection(new THREE.Vector3()).negate();
  function captureWorkbench(event) {
    if (disposed || reduced || contextLost || transferring || mode !== "home") return;
    animations.forEach(tween => tween.kill());
    animations.clear();
    // 允许在轮播中途点击：交接当前体积最大的可见模型，保持原有大小。
    active = exhibits.reduce((best, group, i) =>
      group.visible && (!exhibits[best].visible || group.scale.x > exhibits[best].scale.x) ? i : best, active);
    exhibits.forEach((group, i) => {
      if (i !== active && group.visible) fade(group, 0, .14);
    });
    const sourceRect = event.detail.sourceRect;
    const unitsPerPixel = framingScale(width, height);
    const projected = exhibits[active].position.clone().project(camera);
    const origin = { x: sourceRect.left + (projected.x + 1) * width / 2, y: sourceRect.top + (1 - projected.y) * height / 2 };
    core.userData.toAssistant?.();
    const startScale = Math.min(1.12, innerHeight * .15 * unitsPerPixel);
    core.scale.setScalar(startScale);
    const sphere = new THREE.Sphere();
    const exhibitRadius = new THREE.Box3().setFromObject(exhibits[active]).getBoundingSphere(sphere).radius / unitsPerPixel;
    const coreRadius = new THREE.Box3().setFromObject(core).getBoundingSphere(sphere).radius / unitsPerPixel;
    workspaceMotion = {
      origin, end: origin, depth: projected.z,
      focus: { x: innerWidth * .52, y: innerHeight * .48 },
      exhibitRadius, coreRadius,
      startYaw: exhibits[active].rotation.y,
      startBank: core.rotation.z,
      startScale, endScale: startScale,
      exhibitScale: exhibits[active].scale.x,
      exhibitMaterials: [...materialsOf(exhibits[active])].map(material => ({ material, factor: material.opacity / resting.get(material).opacity })),
      coreMaterials: [...materialsOf(core)],
    };
    workspaceMotion.coreMaterials.forEach(material => setFade(material, 0));
    arrival = { unitsPerPixel, center: { x: sourceRect.left + width / 2, y: sourceRect.top + height / 2 } };
    core.visible = false;
    mode = "rendezvous";
    transferring = true;
    adopted = false;
    transitioning = true;
    rehost(event.detail.host, []);
    event.detail.runtime = api;
  }
  host.addEventListener("seet-capture", capture);
  host.addEventListener("seet-workbench-capture", captureWorkbench);
  // Compile the fade variant alongside the opaque one before the login orbit
  // starts. The first moving frame can then reuse both programs.
  if (mode !== "workspace" && !reduced) {
    for (const mat of resting.keys()) mat.transparent = true;
    renderer.compile(scene, camera);
    for (const [mat, base] of resting) {
      mat.transparent = base.transparent;
      mat.needsUpdate = true;
    }
  }
  resize();
  schedule();
  const api = {
    isCoreAvailable() { return !disposed && !contextLost; },
    attachCore(nextHost, options) {
      if (disposed) throw new Error('三维场景已释放');
      reduced = options.reduced;
      onFailure = options.onFailure;
      // 公转交接期间也可能丢失上下文，将故障通知给新挂载的标题兜底。
      if (contextLost) { stop(); onFailure?.(); return; }
      suspended = false;
      visible = true;
      if (host !== nextHost) rehost(nextHost, []);
      else { resizeObserver.observe(host); intersection.observe(host); resize(); }
      if (reduced) stop();
      else schedule();
    },
    suspendCore() {
      suspended = true;
      stop();
      resizeObserver.unobserve(host);
      intersection.unobserve(host);
    },
    workspaceFrame(progress) {
      if (!workspaceMotion) return;
      const pose = workbenchOrbitFrame(progress, workspaceMotion);
      screenPosition(core, pose.core);
      screenPosition(exhibits[active], pose.exhibit);
      core.visible = pose.appearance > 0;
      core.userData.orbit.scale.setScalar(pose.orbit);
      core.rotation.z = workspaceMotion.startBank + pose.bank;
      core.scale.setScalar(pose.coreScale);
      workspaceMotion.coreMaterials.forEach(material => setFade(material, pose.appearance));
      exhibits[active].scale.setScalar(Math.max(.00001, workspaceMotion.exhibitScale * pose.exhibitScale));
      exhibits[active].rotation.y = workspaceMotion.startYaw + pose.yaw;
      exhibits[active].visible = pose.exhibitOpacity > .001;
      workspaceMotion.exhibitMaterials.forEach(({ material, factor }) => setFade(material, factor * pose.exhibitOpacity));
      faceCoreLabel();
      render();
    },
    configureCoreDestination(destination) {
      if (!workspaceMotion) return;
      workspaceMotion.end = { x: destination.left + destination.width / 2, y: destination.top + destination.height / 2 };
      workspaceMotion.endScale = arrival.unitsPerPixel * Math.min(destination.width, destination.height) / 3.3;
    },
    finishCore(nextHost) {
      if (disposed) return;
      core.visible = true;
      core.userData.orbit.scale.setScalar(1);
      arrival = null;
      workspaceMotion = null;
      mode = "workspace";
      exhibits.forEach(group => { group.visible = false; });
      core.position.set(0, 1.1, 0);
      core.scale.setScalar(1);
      transferring = false;
      rehost(nextHost, []);
    },
    adopt(nextHost, nextLabels, failure) {
      adopted = true;
      clearTimeout(expiry);
      homeHost = nextHost;
      homeLabels = nextLabels;
      onFailure = failure;
    },
    arrivalFrame: applyArrival,
    configureArrival(destination) {
      if (!arrival) return;
      arrival.path = {
        start: arrival.start,
        end: { x: destination.left + destination.width / 2, y: destination.top + destination.height / 2 },
        viewport: { width, height },
        // Includes the outermost brass pins of the rotating dial.
        halfHeightPerScale: 2.43 / arrival.unitsPerPixel,
        startScale: arrival.startScale,
        endScale: HOME_MODEL_SCALE * arrival.unitsPerPixel / framingScale(destination.width, destination.height),
      };
      applyArrival(0);
    },
    finish(nextHost, nextLabels) {
      if (disposed) return;
      applyArrival(1);
      exhibits[active].position.set(0, 1.1, 0);
      exhibits[active].scale.setScalar(HOME_MODEL_SCALE);
      arrival = null;
      rehost(homeHost || nextHost, homeLabels || nextLabels);
      transferring = false;
      transitioning = false;
      homeClock = 0;
    },
    cancel() {
      transferring = false;
      if (transferredScene === api) transferredScene = null;
      api.dispose();
    },
    dispose() {
      if (disposed || (transferring && !adopted)) return;
      disposed = true;
      painter.dispose();
      clearTimeout(expiry);
      host.removeEventListener("seet-capture", capture);
      host.removeEventListener("seet-workbench-capture", captureWorkbench);
      stop();
      animations.forEach((t) => t.kill());
      animations.clear();
      resizeObserver.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      renderer.domElement.removeEventListener("webglcontextlost", lost);
      const geometries = new Set(),
        materials = new Set(),
        textures = new Set();
      scene.traverse((o) => {
        if (o.geometry) geometries.add(o.geometry);
        if (o.material)
          for (const m of Array.isArray(o.material)
            ? o.material
            : [o.material]) {
            materials.add(m);
            if (m.map) textures.add(m.map);
          }
      });
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
  return api;
}
