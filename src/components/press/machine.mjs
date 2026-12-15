import { dial } from "./dial.mjs";
import {
  group,
  box,
  lathe,
  torus,
  disk,
  tau,
  fuse,
  decal,
  shadow,
} from "./studio.mjs";
import { surface } from "./print.mjs";
import { ease } from "./story.mjs";

function hopper(root, m) {
  const head = group(root);
  const profile = [
    [0.61, 1.35],
    [0.63, 1.55],
    [0.71, 1.69],
    [1.31, 2.49],
    [1.358, 2.63],
    [1.36, 3.01],
  ];
  lathe(head, m.glass, profile);
  for (const [r, y] of [
    [1.36, 3],
    [1.36, 2.92],
    [1.33, 2.55],
    [0.69, 1.64],
  ])
    torus(head, m.silver, r, 0.021, y);
  lathe(head, m.ivory, [
    [1.35, 2.98],
    [1.41, 3.01],
    [1.41, 3.1],
    [1.38, 3.13],
    [1.28, 3.13],
    [1.27, 3.06],
    [1.32, 3],
  ]);
  torus(head, m.dark, 1.35, 0.036, 2.96);
  const seams = group(head);
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24;
    const strip = lathe(
      i % 6 === 0 ? head : seams,
      i % 6 === 0 ? m.gold : m.glass,
      profile.slice(2),
      a,
      i % 6 === 0 ? 0.022 : 0.009,
    );
    strip.scale.set(1.005, 1, 1.005);
  }
  // Keep the clear hopper separate, batching only its matching seams.
  fuse(seams, true);
  for (let i = 0; i < 12; i++) {
    const a = i * 0.42;
    box(
      head,
      m.ivory,
      i % 3 === 0 ? 0.17 : 0.072,
      0.015,
      0.012,
      0,
      1.88 + i * 0.076,
      0.858 + i * 0.056,
    ).rotation.x = 0.63;
  }
  lathe(head, m.dark, [
    [0.55, 1.05],
    [0.84, 1.19],
    [0.84, 1.43],
    [0.8, 1.58],
    [0.6, 1.58],
    [0.58, 1.49],
    [0.52, 1.17],
  ]);
  for (const y of [1.3, 1.48, 1.56])
    torus(head, m.brass, y === 1.56 ? 0.79 : 0.846, 0.04, y);
  const wheel = group(root);
  for (let i = 0; i < 68; i++) {
    const a = (tau * i) / 68;
    box(
      wheel,
      m.silver,
      0.041,
      0.119,
      0.045,
      0.843 * Math.sin(a),
      1.39,
      0.843 * Math.cos(a),
      0.009,
    ).rotation.y = a;
  }
  fuse(wheel);
  fuse(head);
  return wheel;
}

function casing(root, m, side) {
  const shell = group(root);
  const a = side > 0 ? 0.155 : Math.PI + 0.155;
  const span = Math.PI - 0.31;
  const wall = group(shell);
  const arc = (mat, points) => lathe(wall, mat, points, a, span);
  arc(m.panel, [
    [1.35, -1.27],
    [1.48, -1.24],
    [1.54, -1.15],
    [1.54, 1.03],
    [1.5, 1.12],
    [1.39, 1.16],
    [1.35, 1.12],
  ]);
  arc(m.dark, [
    [1.35, 1.12],
    [1.35, -1.27],
  ]);
  for (const y of [-1.15, 1.02]) {
    arc(m.ivory, [
      [1.53, y - 0.048],
      [1.56, y - 0.024],
      [1.56, y + 0.043],
      [1.54, y + 0.052],
    ]);
    arc(m.brass, [
      [1.54, y + (y > 0 ? -0.15 : 0.15)],
      [1.547, y + (y > 0 ? -0.144 : 0.144)],
      [1.547, y + (y > 0 ? -0.13 : 0.13)],
      [1.54, y + (y > 0 ? -0.128 : 0.128)],
    ]);
  }
  for (let i = 0; i < 22; i++) {
    const angle = side * (0.51 + i * 0.056);
    const point = (r) => [r * Math.sin(angle), r * Math.cos(angle)];
    const [x, z] = point(1.54);
    box(wall, m.dark, 0.046, 1.48, 0.03, x, -0.07, z, 0.014).rotation.y = angle;
    const [ax, az] = point(1.556);
    box(
      wall,
      m.panel,
      0.018,
      1.44,
      0.014,
      ax,
      -0.07,
      az,
      0.007,
    ).rotation.y = angle;
  }
  for (const dir of [1, -1]) {
    box(wall, m.brass, 0.06, 2.33, 0.202, side * 0.23, -0.061, dir * 1.43);
    box(wall, m.dark, 0.07, 2.13, 0.127, side * 0.22, -0.061, dir * 1.43);
    for (const y of [-0.91, 0.82]) {
      const cap = disk(
        wall,
        m.gold,
        0.045,
        0.028,
        y,
        1.53 * dir,
        0.43 * side,
        24,
      );
      cap.rotation.x = Math.PI / 2;
    }
  }
  fuse(wall);
  return shell;
}

function printer(root, m) {
  const bottom = group(root);
  disk(bottom, m.dark, 1.27, 0.34, -1.575);
  for (let i = 0; i < 4; i++)
    torus(bottom, i % 2 ? m.brass : m.silver, 1.21, 0.042, -1.52 - i * 0.102);
  box(bottom, m.shell, 4.94, 0.67, 1.57, 0, -2.025, 0, 0.18);
  box(bottom, m.gold, 4.93, 0.084, 1.52, 0, -2.233, 0, 0.037);
  box(bottom, m.dark, 4.83, 0.208, 1.48, 0, -2.327, 0, 0.082);
  box(bottom, m.rubber, 4.63, 0.242, 0.1, 0, -2.018, 0.768, 0.05);
  for (let side of [-1, 1]) {
    const axle = disk(bottom, m.gold, 0.235, 0.09, -2.036, 0, side * 2.471);
    axle.rotation.z = Math.PI / 2;
    box(bottom, m.brass, 0.135, 0.43, 1.43, side * 2.26, -2.03, 0.04);
    box(bottom, m.dark, 0.125, 0.337, 1.426, side * 2.26, -2.03, 0.049);
    for (let i = 0; i < 5; i++)
      box(
        bottom,
        i === 4 ? m.lamp : m.light,
        0.069,
        0.03,
        0.02,
        side * (1.59 + i * 0.11),
        -1.807,
        0.776,
      );
  }
  const shaft = group(root, 0, -2.036, 0.79);
  disk(shaft, m.silver, 0.073, 4.32, 0).rotation.z = Math.PI / 2;
  for (let j = -4; j <= 4; j++)
    disk(shaft, m.rubber, 0.1, 0.214, 0, 0, j * 0.454).rotation.z = Math.PI / 2;
  for (let j = -2; j < 3; j++)
    box(shaft, m.gold, 0.031, 0.026, 0.02, j * 0.454, 0, 0.098);
  fuse(shaft);
  fuse(bottom);
  return shaft;
}

export function makeMachine(scene, m) {
  const root = group(scene);
  const body = group(root);
  const shade = shadow(scene, 7.1, 0.73, -3.61);
  const intake = hopper(root, m),
    lens = dial(root, m),
    shaft = printer(root, m);
  const sides = [-1, 1].map((side) => casing(root, m, side));
  const rods = [];
  disk(body, m.rubber, 1.12, 2.26, -0.08);
  for (let i = 0; i < 19; i++)
    torus(body, i % 3 ? m.dark : m.brass, 1.121, 0.038, -1 + i * 0.112);
  for (let side of [-1, 1]) {
    for (let y of [-0.72, 0.72]) {
      const rod = disk(root, m.silver, 0.054, 1, y, -0.19, 0, 28);
      rod.rotation.z = Math.PI / 2;
      rods.push({ rod, side });
      disk(body, m.dark, 0.098, 0.34, y, -0.19, side * 1.222, 32).rotation.z =
        Math.PI / 2;
    }
    for (let j = 0; j < 3; j++) {
      const x = side * (1.17 - j * 0.116),
        z = 0.24 + j * 0.245;
      disk(body, j === 1 ? m.silver : m.brass, 0.055, 2.25, -0.08, z, x, 28);
      for (const y of [-0.93, 0.94])
        disk(body, m.dark, 0.089, 0.124, y, z, x, 28);
    }
  }
  for (let edge of [-1, 1]) {
    const y = edge * 1.28 - 0.078;
    disk(body, m.dark, 1.51, 0.28, y);
    disk(body, m.gold, 1.534, 0.078, y + edge * 0.12);
    disk(body, m.ivory, 1.495, 0.07, y + edge * 0.19);
    torus(body, m.gold, 1.51, 0.023, y - edge * 0.09);
    for (let j = 0; j < 96; j++) {
      if (edge < 0 && (j < 8 || j > 88)) continue;
      const a = (tau * j) / 96;
      box(
        body,
        j % 4 ? m.brass : m.ivory,
        0.021,
        j % 4 ? 0.071 : 0.128,
        0.021,
        1.509 * Math.sin(a),
        y,
        1.509 * Math.cos(a),
        0.005,
      ).rotation.y = a;
    }
  }
  fuse(body);
  const trim = surface(1024, 80, ({ label }) =>
    label("见数  Seet", 512, 63, 64, "#f5f4ee", 500, "center"),
  );
  decal(body, trim, 1.44, 0.115, 0, -1.331, 1.533);
  return ({ p, open, pressY, feed, pitch }, time) => {
    root.visible = p > 0.04 && p < 0.99;
    shade.material.opacity =
      0.28 * ease(0.28, 0.385, p) * (1 - ease(0.55, 0.63, p));
    shade.visible = shade.material.opacity > 0;
    root.position.y = pressY;
    const angle = 1 - ease(0.488, 0.565, p);
    root.rotation.set(
      pitch,
      (-0.74 +
        1.01 * ease(0.148, 0.488, p) +
        0.033 * Math.sin(time * 0.7) * open) *
        angle,
      0,
    );
    for (const { rod, side } of rods) {
      rod.scale.y = 0.25 + 1.76 * open;
      rod.position.x = side * (1.14 + rod.scale.y / 2);
    }
    sides.forEach((shell, i) => {
      const side = i * 2 - 1;
      shell.position.x = side * (0.014 + 1.73 * open);
      shell.rotation.y = -side * open * 0.295;
    });
    intake.rotation.y = -p * 26 - time * 0.27;
    lens.rotation.y = 18 * p + time * 0.73;
    shaft.rotation.x = -feed * 45;
  };
}
