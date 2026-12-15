import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { surface } from "./print.mjs";

export const tau = 2 * Math.PI;
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
export function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
export function box(parent, material, w, h, d, x, y, z, r = 0.03) {
  // Engraved ticks are only a few pixels wide. Keep the bevels on the housing.
  const thickness = Math.min(w, h, d);
  if (thickness < 0.03 || !r)
    return mesh(parent, new T.BoxGeometry(w, h, d), material, x, y, z);
  const segments = thickness < 0.05 ? 1 : 3;
  return mesh(
    parent,
    new RoundedBoxGeometry(w, h, d, segments, r),
    material,
    x,
    y,
    z,
  );
}
export function disk(parent, mat, r, h, y, z = 0, x = 0, n = 96) {
  return mesh(parent, new T.CylinderGeometry(r, r, h, n), mat, x, y, z);
}
export function torus(parent, mat, r, t, y = 0) {
  const m = mesh(parent, new T.TorusGeometry(r, t, t < 0.05 ? 6 : 12, 112), mat, 0, y);
  m.rotation.x = Math.PI / 2;
  return m;
}
export function lathe(parent, mat, points, start = 0, span = tau) {
  return mesh(
    parent,
    new T.LatheGeometry(
      points.map(([x, y]) => new T.Vector2(x, y)),
      Math.ceil(span * 24),
      start,
      span,
    ),
    mat,
  );
}
export function decal(parent, map, w, h, x, y, z) {
  const mat = new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  return mesh(parent, new T.PlaneGeometry(w, h), mat, x, y, z);
}
// Batch only rigid parts of one assembly, retaining independent pivots for moving parts.
export function fuse(parent, includeTransparent = false) {
  const sets = new Map();
  for (const m of parent.children) {
    if (!m.isMesh || (m.material.transparent && !includeTransparent)) continue;
    if (!sets.has(m.material)) sets.set(m.material, []);
    sets.get(m.material).push(m);
  }
  for (const [mat, parts] of sets) {
    if (parts.length < 2) continue;
    const geos = parts.map((m) => {
      m.updateMatrix();
      const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
      geo.applyMatrix4(m.matrix);
      parent.remove(m);
      return geo;
    });
    mesh(parent, mergeGeometries(geos), mat);
  }
}

export function metal(color, metalness = 0.15, roughness = 0.7, extra = {}) {
  return new T.MeshStandardMaterial({ color, metalness, roughness, ...extra });
}
export function palette() {
  return {
    // Powder-coated green bodies, uncoated paper and a satin finish on hardware.
    shell: metal(0x347558, 0.06, 0.79),
    panel: metal(0x56896c, 0.06, 0.79),
    dark: metal(0x214b3a, 0.09, 0.76),
    rubber: metal(0x152720, 0, 0.91),
    // Compensate the white enamel for ACES locally, keeping bevels light-dependent.
    ivory: metal(new T.Color(3.8, 3.8, 3.75), 0, 0.88),
    sage: metal(0x9bb29b, 0.06, 0.74),
    silver: metal(0xb6c4b9, 0.34, 0.58),
    brass: metal(0xb49a68, 0.36, 0.61),
    gold: metal(0xc6b286, 0.42, 0.54),
    bronze: metal(0x806a47, 0.27, 0.69),
    glass: metal(0xb8cfc1, 0.04, 0.47, {
      transparent: true,
      opacity: 0.21,
      side: T.DoubleSide,
      depthWrite: false,
    }),
    lens: metal(0xd8e3d6, 0.05, 0.54, {
      transparent: true,
      opacity: 0.065,
      depthWrite: false,
    }),
    lamp: new T.MeshBasicMaterial({ color: 0xdbc89d, toneMapped: false }),
    light: new T.MeshBasicMaterial({ color: 0xb8ceae, toneMapped: false }),
  };
}

export function shadow(parent, w, h, y, opacity = 0.4) {
  const tex = surface(256, 256, ({ ctx }) => {
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "rgba(4,18,12,1)");
    g.addColorStop(0.45, "rgba(4,18,12,.56)");
    g.addColorStop(1, "rgba(4,18,12,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  });
  const m = decal(parent, tex, w, h, 0, y, -2.2);
  m.material.opacity = opacity;
  return m;
}

// Large, soft sources keep the bevels readable without moving streaks of white.
export function lightStage(renderer, scene) {
  const room = new T.Scene();
  room.background = new T.Color(0.22, 0.235, 0.21);
  function softbox(x, y, z, w, h, power, color) {
    const light = mesh(
      room,
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        color: new T.Color(color).multiplyScalar(power),
        side: T.DoubleSide,
      }),
      x,
      y,
      z,
    );
    light.lookAt(0, 0, 0);
  }
  softbox(-5, 5, 4, 9, 10, 2.05, 0xfffaf0);
  softbox(4, 3, -4, 7, 8, 1.45, 0xf3faf4);
  softbox(0, 6, 0, 8, 7, 1.24, 0xfffdf6);
  const pm = new T.PMREMGenerator(renderer);
  const env = pm.fromScene(room, 0.12);
  pm.dispose();
  destroy(room);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.56;
  const key = new T.DirectionalLight(0xfffcf4, 1.94);
  key.position.set(-5, 8, 7);
  const edge = new T.DirectionalLight(0xe6eee4, 1.05);
  edge.position.set(4, 4, -4);
  scene.add(key, edge, new T.HemisphereLight(0xfffef9, 0xbecabd, 0.64));
  return env;
}
export function destroy(scene) {
  const assets = new Set();
  scene.traverse((m) => {
    if (m.geometry) assets.add(m.geometry);
    if (m.material) {
      assets.add(m.material);
      if (m.material.map) assets.add(m.material.map);
    }
  });
  assets.forEach((a) => a.dispose());
}
