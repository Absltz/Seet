export const WORKBENCH_DURATION = 2.2;
export const HANDOFF_TIME = 0.76;

const mix = (a, b, t) => t === 1 ? b : a + (b - a) * t;
function ease(time, start, end) {
  const t = Math.max(0, Math.min(1, (time - start) / (end - start)));
  return t * t * t * (t * (6 * t - 15) + 10);
}

// All positions are projected CSS pixels. The avatar is measured after the
// route change, so nothing before takeoff can depend on its final position.
export function workbenchOrbitFrame(progress, config) {
  const { origin, focus, end, exhibitRadius, coreRadius, startScale, endScale } = config;
  const time = progress * WORKBENCH_DURATION;
  const drawIn = ease(time, 0, .83);
  const turn = ease(time, .19, .88);
  const emerge = ease(time, .32, .89);
  const fly = ease(time, .9, 1.58);
  const land = ease(time, 1.51, 1.64) - ease(time, 1.64, 1.84);
  const x = mix(origin.x, focus.x, drawIn);
  const y = mix(origin.y, focus.y, drawIn);
  const exhibitScale = (1 - .12 * drawIn) * (1 - ease(time, .29, .86));
  const scale = startScale * (.16 + .84 * emerge);
  const coreScale = mix(scale, endScale, fly) * (1 + .06 * land);
  // During the cross-fade keep the core in front of the spinning model in
  // camera space, even when their projected centres coincide.
  const clearance = exhibitRadius * exhibitScale + coreRadius * coreScale / startScale + 12;
  const lift = Math.min(116, Math.abs(x - end.x) * .17, Math.max(0, y - end.y) * .43);
  return {
    exhibit: { x, y: y + 22 * turn, depth: 0 },
    exhibitScale,
    exhibitOpacity: 1 - ease(time, .31, .78),
    yaw: turn * 1.68,
    core: {
      x: mix(x, end.x, fly),
      y: mix(y, end.y, fly) - 4 * lift * fly * (1 - fly) + 1.8 * land,
      depth: clearance * (1 - fly),
    },
    coreScale,
    appearance: ease(time, .36, .68),
    orbit: .56 + .44 * ease(time, .42, .97),
    bank: -.26 * Math.sin(Math.PI * fly),
  };
}
