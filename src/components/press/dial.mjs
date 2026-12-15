import * as T from "three";
import { group, mesh, disk, torus, box, tau, fuse } from "./studio.mjs";
import { dialInk } from "./print.mjs";

export function dial(root, m) {
  const head = group(root, 0, -0.025, 0.84);
  head.rotation.x = Math.PI / 2;
  const bezel = group(head);
  disk(bezel, m.dark, 1.025, 0.32, 0.0);
  disk(bezel, m.brass, 0.975, 0.17, 0.18);
  disk(bezel, m.dark, 0.942, 0.12, 0.258);
  torus(bezel, m.gold, 0.95, 0.025, 0.305);
  torus(bezel, m.silver, 0.784, 0.032, 0.324);
  torus(bezel, m.gold, 0.742, 0.014, 0.346);
  for (let i = 0; i < 8; i++) {
    const a = (tau * (i + 0.5)) / 8,
      x = 0.875 * Math.sin(a),
      z = 0.875 * Math.cos(a);
    disk(bezel, m.gold, 0.046, 0.023, 0.326, z, x, 20);
    box(bezel, m.bronze, 0.061, 0.011, 0.013, x, 0.338, z).rotation.y = a;
  }
  const gauge = mesh(
    bezel,
    new T.CircleGeometry(0.734, 112),
    new T.MeshBasicMaterial({ map: dialInk(), toneMapped: false }),
    0,
    0.343,
  );
  gauge.rotation.x = -Math.PI / 2;
  const glass = mesh(
    bezel,
    new T.SphereGeometry(0.74, 80, 24, 0, tau, 0, Math.PI / 2),
    m.lens,
    0,
    0.345,
  );
  glass.scale.y = 0.165;
  const ring = group(head);
  for (let i = 0; i < 100; i++) {
    const a = (tau * i) / 100;
    box(
      ring,
      i % 5 ? m.silver : m.gold,
      0.025,
      0.115,
      0.042,
      0.969 * Math.sin(a),
      0.216,
      0.969 * Math.cos(a),
      0.008,
    ).rotation.y = a;
  }
  const needle = mesh(
    ring,
    new T.RingGeometry(0.692, 0.72, 42, 1, 0, 0.73),
    m.lamp,
    0,
    0.352,
    0,
  );
  needle.rotation.x = -Math.PI / 2;
  fuse(ring);
  fuse(bezel);
  return ring;
}
