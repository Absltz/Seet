import {useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {ArrowLeft, ArrowRight, Calculator, Info, X} from 'lucide-react';
import {RollingValue} from './AnalysisMotion.jsx';
import DataTable from './DataTable.jsx';
import {metricEvidence} from '../metricEvidence.mjs';
import {format} from '../format.mjs';
import './metric-summary.css';

function EvidencePopover({id, anchor, evidence: e, dataset, filtered, onClose, onInspect}) {
  const panel = useRef(null);
  useLayoutEffect(() => {
    const box = panel.current;
    const position = () => {
      const r = anchor.getBoundingClientRect();
      const gap = 12;
      const below = innerHeight - r.bottom - gap * 2, above = r.top - gap * 2;
      const upward = below < box.scrollHeight && above > below;
      box.style.maxHeight = Math.max(120, upward ? above : below) + 'px';
      box.style.left = Math.max(gap, Math.min(innerWidth - box.offsetWidth - gap, r.left)) + 'px';
      box.style.top = Math.max(gap, upward ? r.top - gap - box.offsetHeight : r.bottom + gap) + 'px';
    };
    const outside = event => {
      if (!box.contains(event.target) && !anchor.contains(event.target)) onClose();
    };
    const key = event => {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); anchor.focus({preventScroll:true}); }
    };
    const scroll = event => { if (!box.contains(event.target) && event.target.contains?.(anchor)) onClose(); };
    box.showPopover?.();
    position();
    box.focus({preventScroll:true});
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', key);
    document.addEventListener('scroll', scroll, true);
    window.addEventListener('resize', position);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', key);
      document.removeEventListener('scroll', scroll, true);
      window.removeEventListener('resize', position);
      if (box.isConnected) box.hidePopover?.();
    };
  }, [anchor, onClose]);

  return <div className="evidence-pop" popover="manual" role="dialog" aria-label="计算依据" ref={panel} id={id} tabIndex={-1}>
    <header><Calculator size={16} aria-hidden="true"/>计算依据
      <button type="button" aria-label="关闭计算依据" onClick={() => {onClose(); anchor.focus({preventScroll:true});}}><X size={17}/></button>
    </header>
    <div className="evidence-formula">
      <span>{e.title} · {e.calc}</span>
      <strong>{e.formula}{e.value !== null && e.unit ? ' ' + e.unit : ''}</strong>
    </div>
    <dl>
      <dt>数据来源</dt><dd>{dataset.title}{dataset.source && dataset.source !== dataset.title && <small>{dataset.source}</small>}</dd>
      <dt>计算字段</dt><dd>{e.column}</dd>
      {!!e.filters.length && <><dt>当前筛选</dt><dd>{e.filters.map((line,i) => <div key={i}>{line}</div>)}</dd></>}
      <dt>原始记录</dt><dd>{format(dataset.rows.length)} 条{e.filters.length > 0 && '，筛选后 ' + format(filtered.rows.length) + ' 条'}</dd>
      <dt>范围内有效</dt><dd>{format(e.count)} 条{e.zeros > 0 && '，含 ' + format(e.zeros) + ' 条零值'}</dd>
      {e.groups !== null && <><dt>参与分组</dt><dd>{format(e.groups)} 组{e.excluded > 0 && '，另有 ' + format(e.excluded) + ' 组无有效值'}</dd></>}
      <dt>缺失处理</dt><dd>{format(e.missing)} 条缺失。{e.handling}</dd>
      {!!e.leaders.length && <><dt>{e.group ? '最高分组' : '最高记录'}</dt><dd>{e.leaders.slice(0,6).join('、')}{e.leaders.length > 6 && ' 等 ' + format(e.leaders.length) + ' 项'}</dd></>}
    </dl>
    <footer><button type="button" disabled={!e.rows.length} onClick={() => onInspect(e)}>
      {e.rows.length ? '查看原始数据（' + format(e.rows.length) + ' 条）' : '当前范围无记录'}<ArrowRight size={15}/>
    </button></footer>
  </div>;
}

export default function MetricSummary(props) {
  const {headline, metric, stats, view, dataset, filtered, onInspect} = props;
  const id = useId();
  const [active, setActive] = useState(null);
  const close = useCallback(() => setActive(null), []);
  const open = active?.source === filtered && active.key === metric.key;
  useEffect(() => { if (active && !open) close(); }, [active, open, close]);
  const evidence = useMemo(() => open ? metricEvidence({dataset,filtered,view,metric,stats,headline},active.kind) : null,
    [open,active,dataset,filtered,view,metric,stats,headline]);
  const valueButton = (kind, label, value, unit) => {
    const expanded = open && active.kind === kind;
    return <button className="evidence-trigger" type="button" aria-haspopup="dialog"
      aria-expanded={expanded} aria-controls={expanded ? id : undefined}
      title="查看计算依据" aria-label={label + ' ' + format(value) + (unit || '') + '，查看计算依据'}
      onClick={event => setActive(expanded ? null : {kind, source:filtered, key:metric.key, anchor:event.currentTarget})}>
      <RollingValue value={value}/> <small>{unit}</small><Info size={14} aria-hidden="true"/>
    </button>;
  };
  const avgLabel = view?.groupBy ? '每组结果平均' : '每条记录平均';
  return <div className="chart-summary">
    <div className="hero-stat">
      <span title={headline.caption}>{headline.label}</span>
      <div>{valueButton('headline', headline.label, headline.value, headline.unit || metric.unit)}</div>
    </div>
    <div className="finding">
      <span>最高值 · {stats.leaders.length ? stats.leaders.slice(0,3).join('、') + (stats.leaders.length > 3 ? ' 等 ' + format(stats.leaders.length) + ' 项' : '') : '暂无有效值'}</span>
      <strong className="numeric">{valueButton('peak','最高值',stats.max,metric.unit)}</strong>
    </div>
    <div className="finding">
      <span>{avgLabel}</span>
      <strong className="numeric">{valueButton('mean',avgLabel,stats.average,metric.unit)}</strong>
    </div>
    {evidence && <EvidencePopover id={id} anchor={active.anchor} evidence={evidence} dataset={dataset}
      filtered={filtered} onClose={close} onInspect={onInspect}/>}
  </div>;
}

export function EvidenceRows({dataset, evidence, onBack, onAll}) {
  const root = useRef(null);
  const [onlyValid,setOnlyValid] = useState(false);
  const detail = useMemo(() => ({...dataset, rows:onlyValid ? evidence.rows.filter(row => row[evidence.key] !== null) : evidence.rows}),[dataset,evidence,onlyValid]);
  const indexes = useMemo(() => new Map(dataset.rows.map((row,i) => [row, i+1])), [dataset]);
  useLayoutEffect(() => {
    root.current.focus({preventScroll:true});
    root.current.scrollIntoView({block:'nearest',behavior:'instant'});
  },[]);
  return <section className="data-panel evidence-rows" ref={root} tabIndex={-1} aria-label="计算依据明细">
    <div className="section-heading">
      <h2>{evidence.scopeLabel} <span className="count-label">{format(detail.rows.length)} 条</span></h2>
      <button type="button" className="secondary-button" onClick={onBack}><ArrowLeft size={15}/>返回图表</button>
    </div>
    <div className="evidence-context">
      <strong>{evidence.key} · {evidence.title}</strong>
      <span>{evidence.formula}{evidence.value !== null && evidence.unit ? ' ' + evidence.unit : ''}</span>
      <button type="button" className="text-button" onClick={onAll}>退出溯源</button>
    </div>
    <div className="evidence-options">
      <span>序号对应原表数据顺序{evidence.filters.length ? '，已保留当前筛选' : ''}</span>
      <label><input type="checkbox" checked={onlyValid} onChange={e => setOnlyValid(e.target.checked)}/>仅看有效值</label>
    </div>
    {detail.rows.length ? <DataTable key={String(onlyValid)} dataset={detail} highlight={evidence.key} indexes={indexes}/> : <p>当前范围没有有效值。</p>}
  </section>;
}
