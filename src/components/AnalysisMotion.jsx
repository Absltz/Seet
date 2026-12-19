import { Component, createRef, useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { format } from '../format.mjs';
import './analysis-motion.css';

const enabled = () => !document.hidden && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const formatter = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });

export function RollingValue({value}) {
  const label = useRef(null);
  const current = useRef({ number: value });
  useLayoutEffect(() => {
    const node = label.current, state = current.current;
    const paint = () => { node.textContent = formatter.format(state.number); };
    if (!enabled() || !Number.isFinite(value) || !Number.isFinite(state.number) || state.number === value) {
      state.number = value;
      node.textContent = format(value);
      return;
    }
    paint();
    const tween = gsap.to(state, {number: value, duration: .38, ease: 'power2.out', onUpdate: paint,
      onComplete: () => { state.number = value; node.textContent = format(value); }});
    return () => tween.kill();
  }, [value]);
  return <><span aria-hidden="true" className="rolling-value" ref={label}/><span className="sr-only">{format(value)}</span></>;
}

// Copy only the rendered plot, never the table, handlers, tooltip or live controls.
function plotCopy(stage) {
  const plot = stage?.querySelector('svg.recharts-surface');
  if (!plot) return null;
  // A long series can contain thousands of interactive points. Keep just the line.
  const dense = plot.getElementsByTagName('*').length > 1300;
  const ghost = plot.cloneNode(!dense);
  if (dense) {
    const path = plot.querySelector('.recharts-line-curve');
    if (!path) return null;
    ghost.append(path.cloneNode(true));
  }
  ghost.setAttribute('aria-hidden', 'true');
  ghost.setAttribute('inert', '');
  ghost.querySelectorAll('defs, .recharts-tooltip-cursor').forEach(el => el.remove());
  ghost.querySelectorAll('[id], [clip-path]').forEach(el => {
    el.removeAttribute('id');
    el.removeAttribute('clip-path');
  });
  Object.assign(ghost.style, {position:'absolute', inset:0, width:'100%', height:'100%', pointerEvents:'none'});
  return ghost;
}

// React takes this snapshot before Recharts replaces the old SVG.
export class PlotTransition extends Component {
  stage = createRef();
  getSnapshotBeforeUpdate(prev) {
    if (!this.props.active || !enabled()) return null;
    if (prev.type !== this.props.type)
      return { ghost: plotCopy(this.stage.current.firstElementChild), switchType: true };
    if (prev.selection !== this.props.selection || prev.metric !== this.props.metric || prev.rows.length !== this.props.rows.length ||
        prev.rows.some((r,i) => r.value !== this.props.rows[i].value || r.name !== this.props.rows[i].name))
      return {switchType: false};
    return null;
  }
  componentDidUpdate(prev, state, snapshot) {
    if (!snapshot) return;
    this.cleanup?.();
    const live = this.stage.current.firstElementChild;
    const {ghost, switchType} = snapshot;
    if (ghost) this.stage.current.append(ghost);
    const tl = gsap.timeline({onComplete: () => ghost?.remove()});
    if (ghost) tl.to(ghost, {opacity:0, scaleY:.92, transformOrigin:'50% 88%', duration:.23, ease:'power2.inOut'}, 0);
    tl.fromTo(live, {opacity:switchType ? 0 : .65, scaleY:this.props.type === 'bar' ? 1 : switchType ? .85 : .98, transformOrigin:'50% 88%'},
      {opacity:1, scaleY:1, duration:switchType ? .44 : .32, ease:'power2.out', clearProps:'opacity,transform,transformOrigin'}, 0);
    this.cleanup = () => { tl.kill(); ghost?.remove(); };
  }
  componentWillUnmount() { this.cleanup?.(); }
  render() {
    return <div className="chart-stage" style={this.props.style} ref={this.stage}>
      <div className="live-plot">{this.props.children}</div>
    </div>;
  }
}

export function paperPosition() {
  if (!enabled()) return null;
  const rect = document.querySelector('.import-formation .formation-sheet')?.getBoundingClientRect();
  return rect?.width && rect.bottom > 0 && rect.top < innerHeight ? rect : null;
}

export function useAnalysisMotion(dataset) {
  const origin = useRef(null), panel = useRef(null), flight = useRef(null);
  useLayoutEffect(() => {
    const rect = origin.current, node = panel.current;
    origin.current = null;
    if (!rect || !node || !enabled()) return;
    const target = node.getBoundingClientRect();
    if (!target.width || !target.height) return;
    const ctx = gsap.context(() => {
      gsap.timeline({defaults:{ease:'power3.out'}})
        .fromTo(node, {
          x:rect.left-target.left, y:rect.top-target.top, scaleX:rect.width/target.width,
          scaleY:rect.height/target.height, rotation:-3.5, opacity:.24, transformOrigin:'0 0',
        }, {x:0, y:0, rotation:0, scaleX:1, scaleY:1, opacity:1, duration:.58,
          clearProps:'transform,opacity,transformOrigin'}, 0)
        .from(node.querySelectorAll('.chart-summary, .chart-box'), {opacity:0, y:10, duration:.33, stagger:.055, clearProps:'opacity,transform'}, .16);
    }, node);
    return () => ctx.revert();
  }, [dataset]);
  useLayoutEffect(() => () => flight.current?.(), [dataset]);

  function flyToBoard() {
    if (!enabled()) return;
    const stage = panel.current?.querySelector('.live-plot');
    const tab = document.querySelector('[data-destination="/boards"]');
    const source = panel.current?.querySelector('.chart-scroll') || document.querySelector('[data-pin-chart]');
    if (!tab || !source) return;
    const a = source.getBoundingClientRect(), b = tab.getBoundingClientRect();
    if (!a.width || !b.width) return;
    const ghost = plotCopy(stage) || document.querySelector('[data-pin-chart] svg')?.cloneNode(true);
    if (!ghost) return;
    flight.current?.();
    const sheet = document.createElement('div');
    sheet.className = 'board-flight';
    sheet.setAttribute('aria-hidden','true');
    sheet.append(ghost);
    if (!stage) sheet.classList.add('board-flight-icon');
    document.body.append(sheet);
    const x = b.left + b.width/2, y = b.top + b.height/2;
    const tl = gsap.timeline({onComplete: () => { sheet.remove(); flight.current = null; }});
    tl.set(sheet, {left:a.left, top:a.top, width:a.width, height:a.height, opacity:0})
      .to(sheet, {opacity:1, scale:.43, rotation:-4, y:-42, duration:.21, ease:'power2.out'})
      .to(sheet, {x:x-a.left-a.width/2, y:y-a.top-a.height/2, scale:.05, rotation:0, duration:.46, ease:'power2.inOut'})
      .to(sheet, {opacity:0, duration:.1}, .57)
      .fromTo(tab, {scale:1}, {scale:1.07, duration:.15, yoyo:true, repeat:1, clearProps:'transform'}, .56);
    flight.current = () => { tl.kill(); sheet.remove(); gsap.set(tab,{clearProps:'transform'}); };
  }
  return {origin, panel, flyToBoard};
}
