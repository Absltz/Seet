import * as T from "three";
import { group, mesh, tau, metal, shadow } from "./studio.mjs";
import { reportInk } from "./print.mjs";
import { ease } from "./story.mjs";

const height = 5.95,
  width = height * 0.75;
function page(parent, mat) {
  const geo = new T.PlaneGeometry(width, height, 22, 64);
  const sheet = mesh(parent, geo, mat);
  sheet.frustumCulled = false;
  const { position, uv } = geo.attributes;
  const coords = uv.array.slice();
  return function bend(length, release) {
    for (let i = 0; i < position.count; i++) {
      const t = coords[i * 2 + 1],
        x = coords[i * 2] - 0.5;
      const s = length * (1 - t);
      const curl =
        (1 - release) *
        (0.038 * s * s + 0.23 * Math.sin(s * 1.24) * ease(0, 1, s));
      const crease =
        release *
        (x * x * 0.49 + 0.115 * Math.sin(t * 4.6 + 0.5) + x * (t - 0.5) * 0.42);
      position.setXYZ(
        i,
        width * x,
        height / 2 - s + curl * 0.118,
        curl + crease,
      );
      uv.setY(i, (t * length) / height);
    }
    position.needsUpdate = uv.needsUpdate = true;
    geo.computeVertexNormals();
  };
}

function lightTrail(scene, m) {
  const trail = group(scene);
  const wires = [];
  const turns = 1.54;
  function at(t, offset = 0) {
    const a = tau * (turns * t + 0.26);
    const radius = 3.09 + 0.14 * Math.cos(2 * a) + offset;
    return new T.Vector3(
      radius * Math.cos(a),
      2.93 - 5.96 * t + offset * 0.68,
      1.88 * Math.sin(a) + 0.39,
    );
  }
  for (const [offset, r, mat] of [
    [0, 0.025, m.sage],
    [0.11, 0.009, m.gold],
  ]) {
    const path = new T.CatmullRomCurve3(
      Array.from({ length: 129 }, (_, i) => at(i / 128, offset)),
    );
    const geo = new T.TubeGeometry(path, 240, r, 8, false);
    wires.push(mesh(trail, geo, mat));
  }
  const beads = Array.from({ length: 16 }, (_, i) =>
    mesh(
      trail,
      new T.SphereGeometry(i === 0 ? 0.088 : 0.02 + (i % 4) * 0.015, 20, 12),
      i % 3 ? m.gold : m.lamp,
    ),
  );
  return (p, time, printLength) => {
    const lead = ease(0.65, 0.907, p),
      tail = ease(0.794, 0.978, p);
    trail.visible = lead > 0 && tail < 1;
    if (!trail.visible) return;
    trail.position.y = printLength - 5.32;
    const from = Math.floor(tail * 240),
      to = Math.ceil(lead * 240);
    for (const w of wires) w.geometry.setDrawRange(from * 48, (to - from) * 48);
    const path = wires[0].geometry.parameters.path;
    beads.forEach((b, i) => {
      const t =
        lead -
        (lead - tail) *
          (i === 0 ? 0 : i === 1 ? 1 : ((i - 2) / 14 + time * 0.04) % 1);
      path.getPointAt(t, b.position);
      b.scale.setScalar(ease(0, 0.06, lead - tail));
    });
  };
}

export function makePaper(scene, m) {
  const file = group(scene);
  const shade = shadow(scene, 7, 0.67, -4.1, 0.52);
  // Use the same ink for the unlit and shaded portions so the page can
  // curl in the light without lifting the dark type or dulling the white.
  const ink = reportInk();
  const print = metal(0x747477, 0, 0.85, {
    map: ink,
    side: T.DoubleSide,
    toneMapped: false,
    emissive: 0xffffff,
    emissiveMap: ink,
    emissiveIntensity: 0.79,
  });
  const face = page(file, print);
  const leaves = [
    new T.Color(2.85, 2.85, 2.8),
    new T.Color(2.1, 2.12, 2.05),
    0x92aa93,
  ].map((color) => {
    const stack = group(file);
    const bend = page(
      stack,
      metal(color, 0, 0.86, {
        side: T.DoubleSide,
      }),
    );
    return { stack, bend };
  });
  const trail = lightTrail(scene, m);
  let prev;
  return ({ p, release, printLength }, time) => {
    trail(p, time, printLength);
    shade.visible = file.visible = printLength > 0.005;
    if (!file.visible) return;
    shade.material.opacity = 0.29 * release;
    file.position.set(
      0,
      printLength -
        height / 2 -
        2.39 -
        release * 0.52 +
        0.057 * Math.sin(time) * release,
      0.05,
    );
    file.rotation.set(
      0.066 * release,
      release * (-0.285 + Math.sin(time * 0.64) * 0.05),
      -0.079 * release,
    );
    if (p === prev) return;
    prev = p;
    face(printLength, release);
    leaves.forEach(({ stack, bend }, index) => {
      stack.visible = release > 0.001;
      if (!stack.visible) return;
      const i = index + 1;
      stack.position.set(i * 0.079 * release, -0.04 * i * release, -0.057 * i);
      stack.rotation.z = i * 0.044 * release;
      bend(printLength, release);
    });
  };
}
