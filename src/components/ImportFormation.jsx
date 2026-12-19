import { useId, useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import './import-formation.css';

gsap.registerPlugin(useGSAP);

const ink = '#215542';
const brass = '#ad945a';
const greens = ['#9eb7a4', '#668d77', '#30654f'];
const columns = [2, 3, 4, 3];

const fromTable = (x, y) => [69 + x - .108 * y, 38 + y + .067 * x];
const toPaper = (x, y) => [509 + x + .105 * y, 43 + y - .064 * x];
const cells = columns.flatMap((height, column) => Array.from({ length: height }, (_, level) => {
  const index = columns.slice(0, column).reduce((sum, value) => sum + value, 0) + level;
  return {
    source: fromTable(29 + (index % 3) * 43, 49 + Math.floor(index / 3) * 15),
    target: toPaper(29 + column * 30, 91 - level * 10),
    color: column === 2 ? brass : greens[column % greens.length],
  };
}));

export default function ImportFormation({ working }) {
  const root = useRef(null);
  const id = useId();
  const fill = name => `url(#${id}-${name})`;

  useGSAP(() => {
    if (!working) return;
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const items = gsap.utils.toArray('.formation-cell', root.current);
      // Keep breathing through the pause between batches of data.
      gsap.timeline({ repeat: -1, yoyo: true, defaults: { duration: 1.9, ease: 'sine.inOut' } })
        .to('.formation-core', { y: -4 }, 0)
        .to('.formation-shell', { scale: 1.085, svgOrigin: '359 96' }, 0)
        .fromTo('.formation-core-light', { opacity: .18, scale: .88, svgOrigin: '359 96' },
          { opacity: .68, scale: 1.06 }, 0)
        .to('.formation-shadow', { opacity: .58, scaleX: .82, svgOrigin: '359 149' }, 0);

      const timeline = gsap.timeline({ repeat: -1, repeatDelay: .28 });
      timeline.fromTo('.formation-ray', { opacity: .12 }, { opacity: .52, duration: 1.25 }, .45)
        .to('.formation-ray', { opacity: .12, duration: 1.3 }, 3.7)
        .fromTo('.formation-paper-ink', { opacity: .38 }, { opacity: .92, duration: .95 }, 2.4)
        .to('.formation-paper-ink', { opacity: .38, duration: .85 }, 5.35);

      items.forEach((cell, index) => {
        const { source: [x, y], target: [tx, ty] } = cells[index];
        const start = .25 + index * .09;
        const arc = ((index % 4) - 1.5) * 13;
        timeline.fromTo(cell, { x, y, scale: .67, rotation: 4, opacity: 0 }, {
          opacity: 1, duration: .24, immediateRender: false,
        }, start)
          .to(cell, { x: 247, y: y * .58 + 16 + arc, rotation: -19 + arc, scale: 1, duration: .64, ease: 'power2.out' }, start + .1)
          .to(cell, { x: 359, y: 97 + arc * .22, scale: .46, rotation: arc * .36, duration: .68, ease: 'sine.inOut' }, start + .74)
          .to(cell, { x: 466, y: 92 - arc, scale: .77, rotation: -arc, duration: .66, ease: 'sine.inOut' }, start + 1.42)
          .to(cell, { x: tx, y: ty, rotation: -3.6, scaleX: .82, scaleY: .79, duration: .85, ease: 'power2.out' }, start + 2.08)
          .to(cell, { opacity: 0, duration: .65, ease: 'sine.in' }, 5.48 + index * .021);
      });
    });
    return () => media.revert();
  }, { scope: root, dependencies: [working], revertOnUpdate: true });

  return <div ref={root} className="import-flow import-formation" aria-hidden="true">
    <svg viewBox="0 0 720 200" fill="none">
      <defs>
        <linearGradient id={`${id}-paper`} x1="0" y1="0" x2="148" y2="137" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fffdf7" /><stop offset="1" stopColor="#eeeee3" />
        </linearGradient>
        <linearGradient id={`${id}-core`} x1="322" y1="53" x2="393" y2="134" gradientUnits="userSpaceOnUse">
          <stop stopColor="#527b65" /><stop offset=".55" stopColor="#25513e" /><stop offset="1" stopColor="#173f33" />
        </linearGradient>
        <linearGradient id={`${id}-ray`} x1="165" y1="65" x2="560" y2="121" gradientUnits="userSpaceOnUse">
          <stop stopColor="#b7c8b6" stopOpacity=".14" /><stop offset=".48" stopColor="#b69961" /><stop offset="1" stopColor="#779d86" stopOpacity=".2" />
        </linearGradient>
        <radialGradient id={`${id}-floor`}>
          <stop stopColor="#2b4939" stopOpacity=".18" /><stop offset="1" stopColor="#2b4939" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx="139" cy="164" rx="115" ry="19" fill={fill('floor')} />
      <ellipse className="formation-shadow" cx="359" cy="149" rx="56" ry="12" fill={fill('floor')} />
      <ellipse cx="592" cy="165" rx="112" ry="19" fill={fill('floor')} />
      <g className="formation-ray" stroke={fill('ray')} strokeWidth="1.4">
        <path d="M168 80C253 18 313 111 360 96S442 44 543 106" />
        <path d="M167 95C253 48 309 104 360 96S443 72 545 90" />
        <path d="M164 121C252 163 304 90 360 96S441 146 547 105" />
      </g>

      <g transform="matrix(1 .067 -.108 1 69 38)">
        <rect x="8" y="8" width="155" height="119" rx="9" fill="#c5d1bf" stroke="#9eae9d" />
        <rect x="4" y="4" width="155" height="119" rx="9" fill="#e1e7da" stroke="#b3bdaf" />
        <rect width="155" height="119" rx="9" fill={fill('paper')} stroke="#c6cdbf" />
        <rect x="13" y="13" width="3" height="14" rx="1.5" fill={ink} />
        <path d="M23 16H72M23 22H55" stroke="#77917e" strokeWidth="2" strokeLinecap="round" />
        {Array.from({ length: cells.length }, (_, index) => <g key={index}>
          <rect x={13 + index % 3 * 43} y={44 + Math.floor(index / 3) * 15} width="32" height="10" rx="2.5" fill="#d9e4d6" />
          <path d={`M${18 + index % 3 * 43} ${49 + Math.floor(index / 3) * 15}h${8 + index % 4 * 3}`} stroke={cells[index].color} strokeWidth="1.4" strokeLinecap="round" />
        </g>)}
      </g>

      <g className="formation-sheet" transform="matrix(1 -.064 .105 1 509 43)">
        <rect x="9" y="8" width="149" height="122" rx="8" fill="#b9c9b7" stroke="#a0b29f" />
        <rect x="4" y="4" width="149" height="122" rx="8" fill="#e0e7db" stroke="#bbc8ba" />
        <rect width="149" height="122" rx="8" fill={fill('paper')} stroke="#c5cebf" />
        <path d="M15 25V19m6 6V15m6 10V11" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M35 15H84M35 22H64M12 37H135" stroke="#a4b2a2" strokeWidth="1.6" strokeLinecap="round" />
        <g className="formation-paper-ink">
          <path d="M13 61H135M13 79H135M13 97H135" stroke="#c4d0c2" />
          {columns.map((height, index) => <rect key={index} x={15 + index * 30} y={96 - height * 10} width="28" height={height * 10} rx="3" fill={index === 2 ? '#e3d5af' : '#d3ded1'} />)}
          <path d="M15 111H57m7 0h24m6 0h30" stroke="#869c88" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      </g>

      {cells.map(({ color, target: [x, y] }, index) => <g key={index} className="formation-cell" transform={`translate(${x},${y})`}>
        <rect x="-13" y="-4.5" width="26" height="9" rx="2.4" fill={color} />
        <path d="M-8-1.5H5" stroke="#fffdf6" strokeOpacity=".57" strokeLinecap="round" />
      </g>)}

      <g className="formation-core">
        <g className="formation-shell">
          <circle cx="362" cy="100" r="38" fill="#274f3d" opacity=".19" />
          <circle cx="359" cy="96" r="37" fill={fill('core')} stroke="#7b997d" />
          <circle className="formation-core-light" cx="359" cy="96" r="30" fill="none" stroke="#e4cf96" strokeWidth="1.5" />
          <path d="M330 73a36 36 0 0 1 49-6" stroke="#c8d6bc" strokeOpacity=".57" strokeLinecap="round" />
        </g>
        <text x="359" y="103" fill="#fffaf0" textAnchor="middle" fontSize="18" fontWeight="600">AI</text>
      </g>
    </svg>
  </div>;
}
