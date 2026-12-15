import * as THREE from "three";
import {
  group,
  mesh,
  box,
  disk,
  torus,
  decal,
  fuse,
  palette,
  tau,
} from "./press/studio.mjs";
import { dial } from "./press/dial.mjs";
import { surface, reportInk } from "./press/print.mjs";
import { values, peak, weekdays } from "./press/story.mjs";

function chartModel(root, m) {
  // The seven columns are the same records that detach from the ledger below.
  const plinth = group(root);
  box(plinth, m.dark, 4.96, 0.23, 2.63, 0, -0.34, 0, 0.1);
  box(plinth, m.gold, 5, 0.07, 2.69, 0, -0.223, 0, 0.03);
  box(plinth, m.shell, 5.04, 0.34, 2.72, 0, -0.04, 0, 0.145);
  box(plinth, m.brass, 4.83, 0.064, 2.5, 0, 0.12, 0);
  box(plinth, m.ivory, 4.76, 0.061, 2.44, 0, 0.155, 0);
  for (const x of [-2.24, 2.24]) {
    for (const z of [-1.06, 1.06]) {
      disk(plinth, m.brass, 0.056, 0.02, 0.19, z, x, 28);
      box(plinth, m.bronze, 0.074, 0.01, 0.012, x, 0.201, z).rotation.y = 0.58;
    }
    for (let i = 0; i < 13; i++)
      box(
        plinth,
        m.dark,
        0.02,
        0.147,
        0.036,
        Math.sign(x) * 2.52,
        -0.032,
        -0.72 + 0.12 * i,
        0.006,
      );
  }
  for (let i = 0; i < 9; i++)
    box(plinth, m.brass, 4.28, 0.004, 0.009, 0, 0.189, -1.035 + i * 0.166);
  const columns = group(root);
  values.forEach((value, i) => {
    const x = (i - 3) * 0.63,
      h = value / 102,
      high = value === peak;
    box(plinth, m.dark, 0.577, 0.075, 1.02, x, 0.208, -0.206, 0.037);
    box(plinth, m.sage, 0.54, 0.05, 0.955, x, 0.258, -0.206, 0.025);
    box(
      columns,
      high ? m.brass : m.shell,
      0.486,
      h,
      0.86,
      x,
      0.264 + h / 2,
      -0.206,
      0.07,
    );
    box(
      columns,
      high ? m.bronze : m.sage,
      0.48,
      0.042,
      0.85,
      x,
      h + 0.205,
      -0.206,
      0.021,
    );
    box(
      columns,
      high ? m.gold : m.shell,
      0.458,
      0.057,
      0.81,
      x,
      h + 0.257,
      -0.206,
      0.028,
    );
    for (let j = 0; j < 5; j++)
      box(
        columns,
        high ? m.bronze : m.dark,
        0.021,
        h - 0.48,
        0.012,
        x + (j - 2) * 0.071,
        0.325 + (h - 0.48) / 2,
        0.225,
        0.005,
      );
    const num = surface(224, 128, ({ label }) =>
      label(value, 112, 98, 93, high ? "#1b3025" : "#f5f4ee", 600, "center"),
    );
    decal(columns, num, 0.366, 0.211, x, h + 0.004, 0.228);
  });
  const scale = surface(1680, 204, ({ rect, label }) => {
    for (let i = 0; i < 7; i++) {
      label(weekdays[i], i * 240 + 120, 125, 86, "#174539", 600, "center");
      for (let j = 0; j < 7; j++)
        rect(i * 240 + 16 + j * 35, 164, 4, j === 3 ? 31 : 16, "#96805b");
    }
  });
  decal(plinth, scale, 4.41, 0.555, 0, 0.195, 0.805).rotation.x = -Math.PI / 2;
  const badge = surface(1280, 72, ({ mark, label }) => {
    mark(547, 33, 48, "#bfcead");
    label("Seet", 609, 55, 58, "#f5f4ee", 600);
  });
  decal(plinth, badge, 4.56, 0.234, 0, -0.037, 1.363);
  fuse(plinth);
  fuse(columns);
  root.rotation.z = -0.055;
}

function coreModel(root, m) {
  // The removable dial is also the face inside the opening machine.
  const gyroscope = group(root);
  gyroscope.rotation.x = -0.33;
  const housing = group(gyroscope, 0, 0, -0.17);
  mesh(housing, new THREE.SphereGeometry(1.245, 88, 48), m.shell);
  for (let i = -2; i <= 2; i++) {
    const y = i * 0.125;
    torus(housing, i === 0 ? m.brass : m.dark, Math.sqrt(1.245 ** 2 - y * y), 0.021, y);
  }
  const needle = dial(gyroscope, m);
  fuse(housing);
  const pivots = [];
  for (let i = 0; i < 3; i++) {
    const orbit = group(gyroscope);
    const r = 1.56 + i * 0.34;
    orbit.rotation.set(
      [0.12, 0.81, -0.55][i],
      [0.93, -0.34, 0.19][i],
      [0.5, -0.61, 0.31][i],
    );
    const hoop = group(orbit);
    torus(
      hoop,
      [m.sage, m.shell, m.gold][i],
      r,
      i === 1 ? 0.056 : 0.03,
    ).rotation.x = 0;
    if (i === 2) torus(hoop, m.sage, r + 0.071, 0.012).rotation.x = 0;
    for (let j = 0; j < 6; j++) {
      const a = (tau * (j + i * 0.25)) / 6;
      const pin = group(hoop, r * Math.cos(a), r * Math.sin(a), 0);
      pin.rotation.z = a;
      const large = j % 3 === 0;
      disk(
        pin,
        m.brass,
        large ? 0.122 : 0.056,
        large ? 0.15 : 0.1,
        0,
        0,
        0,
        24,
      );
      mesh(
        pin,
        new THREE.SphereGeometry(large ? 0.129 : 0.06, 24, 16),
        large ? (i === 1 ? m.gold : m.shell) : m.ivory,
      );
      fuse(pin);
    }
    fuse(hoop);
    pivots.push(hoop);
  }
  return (time) => {
    needle.rotation.y = 0.72 * time;
    pivots.forEach(
      (hoop, i) => (hoop.rotation.z = time * [0.24, -0.18, 0.125][i]),
    );
  };
}

function reportModel(root, m) {
  // Solid covers give the ivory pages a silhouette even against warm white.
  const file = group(root);
  file.rotation.set(-0.24, 0.05, -0.093);
  for (let i = 2; i >= 0; i--) {
    const leaf = group(file, i * 0.265, 0.022 * i, -i * 0.165);
    leaf.rotation.z = 0.125 * i;
    box(
      leaf,
      i === 0 ? m.shell : m.dark,
      2.91,
      3.82,
      0.109,
      0,
      0,
      -0.025,
      0.05,
    );
    box(leaf, m.sage, 2.84, 3.74, 0.047, 0, 0, 0.036, 0.021);
    box(leaf, m.ivory, 2.77, 3.666, 0.048, 0, 0, 0.069, 0.02);
    if (!i) {
      const page = mesh(
        leaf,
        new THREE.PlaneGeometry(2.73, 3.64),
        new THREE.MeshBasicMaterial({ map: reportInk(), toneMapped: false }),
        0,
        0,
        0.095,
      );
      page.renderOrder = 1;
      box(leaf, m.dark, 0.98, 0.153, 0.155, 0, 1.888, 0.041, 0.047);
      box(leaf, m.brass, 0.94, 0.137, 0.085, 0, 1.88, 0.121, 0.04);
      for (const side of [-1, 1]) {
        disk(
          leaf,
          m.gold,
          0.035,
          0.014,
          1.879,
          0.165,
          side * 0.395,
          24,
        ).rotation.x = Math.PI / 2;
      }
      for (let j = -7; j <= 7; j++) {
        box(
          leaf,
          m.bronze,
          0.017,
          0.072,
          0.012,
          j * 0.041,
          1.883,
          0.164,
          0.005,
        );
      }
    }
    fuse(leaf);
  }
}

export function createExhibits() {
  return [chartModel, coreModel, reportModel].map((build) => {
    const pivot = new THREE.Group();
    const model = group(pivot);
    const animate = build(model, palette());
    model.position.sub(
      new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3()),
    );
    if (animate) pivot.userData.animate = animate;
    return pivot;
  });
}

export function createAICore(login = false) {
  const core = new THREE.Group();
  const { ivory: pearl, gold } = palette();
  const center = new THREE.Mesh(new THREE.SphereGeometry(0.77, 56, 36), pearl);
  core.add(center);
  const orbit = group(core);
  core.userData.orbit = orbit;
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.12 + i * 0.09, 0.018, 8, 100),
      gold,
    );
    ring.rotation.set(0.5 + i * 0.8, 0.3 + i * 0.45, i * 0.8);
    orbit.add(ring);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const node = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), gold);
    node.position.set(
      Math.cos(a) * 1.3,
      Math.sin(a * 2) * 0.3,
      Math.sin(a) * 1.3,
    );
    orbit.add(node);
  }
  function emblem(brand) {
    return surface(256, 128, ({ label, mark }) => {
      if (brand) mark(80, 66, 104, "#124e3e");
      else label("AI", 128, 93, 80, "#204e3b", 600, "center");
    });
  }
  const texture = emblem(login);
  const label = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      depthTest: false,
      depthWrite: false,
    }),
  );
  label.scale.set(0.9, 0.45, 1);
  if (login)
    core.userData.toAssistant = () => {
      label.material.map.dispose();
      label.material.map = emblem(false);
    };
  core.add(label);
  core.position.y = 1.1;
  return core;
}
