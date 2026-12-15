import * as T from "three";
import { box, group, shadow, disk, decal, fuse } from "./studio.mjs";
import { rowFlight, mix, ease, values, peak } from "./story.mjs";
import { surface, cardInk } from "./print.mjs";

export function makeLedger(scene, m) {
  const back = group(scene);
  const base = group(back);
  const shade = shadow(scene, 6.65, 0.73, -4.05, 0.28);
  box(base, m.dark, 4.92, 5.96, 0.4, 0, 0, -0.24, 0.19);
  box(base, m.gold, 4.98, 5.98, 0.12, 0, 0, -0.04, 0.06);
  box(base, m.shell, 4.96, 5.96, 0.28, 0, 0, 0.09, 0.14);
  box(base, m.rubber, 4.58, 4.89, 0.056, 0, -0.28, 0.23);
  box(base, m.bronze, 4.48, 4.8, 0.07, 0, -0.28, 0.24);
  box(base, m.dark, 4.43, 4.76, 0.08, 0, -0.28, 0.25);
  const logo = surface(1440, 214, ({ label, mark }) => {
    mark(12, 94, 116, "#bfcead");
    label("Seet", 155, 144, 128, "#f5f4ee", 600);
    label("每日销量", 1426, 138, 72, "#f5f4ee", 500, "right");
  });
  decal(base, logo, 4.05, 0.6, 0, 2.51, 0.238);
  for (let side of [-1, 1]) {
    for (let end of [-1, 1]) {
      const bolt = disk(
        base,
        m.sage,
        0.061,
        0.042,
        end * 2.78,
        0.229,
        side * 2.275,
        24,
      );
      bolt.rotation.x = Math.PI / 2;
      box(
        base,
        m.bronze,
        0.078,
        0.015,
        0.012,
        side * 2.275,
        end * 2.78,
        0.252,
      ).rotation.z = side * 0.5;
    }
    for (let j = 0; j < 21; j++)
      box(
        base,
        m.gold,
        0.025,
        0.034,
        0.23,
        side * 2.46,
        1.8 - j * 0.18,
        0.04,
        0.01,
      );
  }
  for (let j = 0; j < 31; j++)
    box(base, m.brass, 0.064, 0.053, 0.01, (j - 15) * 0.113, -2.84, 0.23);
  const cards = values.map((value, i) => {
    const piece = group(scene);
    const gold = value === peak;
    box(piece, m.bronze, 4.24, 0.585, 0.125, 0, 0, -0.109, 0.061);
    box(
      piece,
      gold ? m.bronze : m.ivory,
      4.24,
      0.582,
      0.195,
      0,
      0,
      0.012,
      0.073,
    );
    decal(piece, cardInk(i), 4.06, 0.433, 0, 0, 0.111);
    return piece;
  });
  fuse(base);
  const v = new T.Vector3(),
    q = new T.Quaternion(),
    r = new T.Euler();
  // All cards start in the ledger's local coordinates and converge on the moving inlet.
  return (state, time) => {
    const { p, lift, pressY } = state;
    back.visible = p < 0.35;
    shade.material.opacity = 0.16 * (1 - ease(0, 0.14, p));
    shade.visible = shade.material.opacity > 0;
    back.rotation.set(
      0.24 - lift * 0.4,
      -0.48 + lift * 0.62 + 0.05 * Math.sin(time * 0.63),
      -0.14 - lift * 0.17,
    );
    back.position.set(
      -lift * 0.85,
      lift * (8.2 + state.extra) + 0.07 * Math.sin(time * 1.1),
      0,
    );
    cards.forEach((piece, i) => {
      const u = rowFlight(p, i);
      piece.visible = u < 1;
      if (!piece.visible) return;

      const arc = Math.sin(u * Math.PI);
      v.set(
        0,
        1.7 - i * 0.66,
        0.515 + 0.046 * Math.sin(time * 1.45 + i * 0.65),
      );
      v.applyQuaternion(back.quaternion).add(back.position);
      const intake = ease(0.48, 0.79, u);
      const above = mix(v.y, pressY + 1.29, u) + arc * 1.04;
      piece.position.set(
        (mix(v.x, 0, u) + arc * (i % 2 ? 1 : -1) * (0.67 + i * 0.058)) *
          (1 - 0.8 * intake),
        above,
        mix(v.z, 0.12, u) +
          arc * 1.21 * (1 - intake) +
          intake * state.pitch * (above - pressY),
      );
      piece.quaternion
        .copy(back.quaternion)
        .slerp(q.setFromEuler(r.set(-0.52, 1.1 * (i % 2 ? 1 : -1), -0.2)), u);
      piece.rotateZ(arc * (i % 2 ? 0.44 : -0.44));
      piece.scale.setScalar(
        (1 - 0.85 * u - 0.08 * arc) * (1 - ease(0.944, 1, u)),
      );
    });
  };
}
