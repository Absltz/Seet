import {useRef} from 'react';
import gsap from 'gsap';
import {useGSAP} from '@gsap/react';

gsap.registerPlugin(useGSAP);

export default function ReportAssembly({stage, statistical}) {
  const root = useRef(null);
  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const timeline = gsap.timeline({repeat:-1, repeatDelay:.5, defaults:{ease:'power2.inOut'}});
      timeline.fromTo('.assembly-data', {x:0,y:0,opacity:0}, {opacity:1,duration:.22,stagger:.09},0)
        .to('.assembly-data', {x:140, y:i => (1-i)*10, duration:1.12, stagger:.09},.12)
        .to('.assembly-data', {opacity:0,duration:.22,stagger:.09},.98)
        .fromTo('.assembly-bars', {x:0,opacity:0}, {opacity:1,duration:.22,stagger:.07},.52)
        .to('.assembly-bars', {x:-145,y:18, duration:1.15,stagger:.07},.65)
        .to('.assembly-bars', {opacity:0,duration:.22,stagger:.07},1.53)
        .fromTo('.assembly-text',{scaleX:.1,opacity:.15},{scaleX:1,opacity:1,stagger:.12,duration:.56},1)
        .fromTo('.assembly-ink',{scaleY:.08,opacity:.3},{scaleY:1,opacity:1,duration:.56,stagger:.08},1.57)
        .fromTo('.assembly-front',{y:0},{y:-5,duration:.54,yoyo:true,repeat:1},2.24)
        .to('.assembly-text, .assembly-ink',{opacity:.42,duration:.48},3.62);
    });
    return () => media.revert();
  },{scope:root});
  return <figure className="report-flow-figure" ref={root}>
    <svg className="report-flow report-assembly" viewBox="0 0 560 174" fill="none" aria-hidden="true">
      <path d="M124 88H434" stroke="#c6d4c7" strokeDasharray="3 6"/>
      <g transform="rotate(-5 77 87)">
        <rect x="26" y="42" width="106" height="92" rx="9" fill="#e2e9de"/>
        <rect x="21" y="37" width="106" height="92" rx="9" fill="#fff" stroke="#a4bdaf"/>
        <path d="M34 55H113M34 70H113M34 85H113M34 100H113M34 115H113M58 55V115M88 55V115" stroke="#cbd9cc"/>
        <path d="M35 55H112" stroke="#42755e" strokeWidth="4" strokeLinecap="round"/>
        <path d="M40 78H51M64 93H80M94 108H107" stroke="#b49b64" strokeWidth="3" strokeLinecap="round"/>
      </g>
      <g transform="rotate(5 485 86)">
        <rect x="438" y="43" width="105" height="92" rx="9" fill="#e2e9de"/>
        <rect x="433" y="38" width="105" height="92" rx="9" fill="#fff" stroke="#a4bdaf"/>
        <path d="M448 115H523M448 95H523M448 75H523" stroke="#dce5db"/>
        {[20,38,29,57].map((h,i)=><rect key={i} x={451+18*i} y={114-h} width="12" height={h} rx="2" fill={i===3?'#b79a60':'#477c65'}/>)}
      </g>
      {[0,1,2].map(i=><rect key={i} className="assembly-data" x="110" y={67+i*15} width={20+i*4} height="6" rx="3" fill="#68917b" opacity="0"/>)}
      {[12,23,17].map((h,i)=><rect key={i} className="assembly-bars" x={410+i*11} y={96-h} height={h} width="7" rx="2" fill={i===1?'#ad935e':'#35624f'} opacity="0"/>)}
      <rect x="224" y="16" width="123" height="149" rx="7" fill="#dae6d9" stroke="#a5bda8" transform="rotate(5 280 92)"/>
      <rect x="215" y="15" width="123" height="149" rx="7" fill="#f4f5eb" stroke="#bdcbb9" transform="rotate(-4 280 92)"/>
      <g className="assembly-front">
        <rect x="218" y="10" width="124" height="150" rx="7" fill="#fffef9" stroke="#8ba99a"/>
        <path d="M233 33v-4m5 4v-8m5 8V21" stroke="#205842" strokeWidth="3" strokeLinecap="round"/>
        <text x="250" y="34" fontSize="12" fill="#205842" fontWeight="600">Seet</text>
        <text x="327" y="33" textAnchor="end" fontSize="10" fill="#837148">{statistical?'Σ':'AI'}</text>
        <path d="M232 44H328" stroke="#d6dfd0"/>
        {[76,95,57].map((w,i)=><rect key={i} className="assembly-text" x="232" y={55+i*9} width={w} height="3" rx="1.5" fill={i?'#afc2b4':'#386851'}/>)}
        {[15,28,21,40,32].map((h,i)=><rect key={i} className="assembly-ink" x={234+19*i} y={132-h} height={h} width="13" rx="2" fill={i===3?'#b69b61':'#356953'}/>)}
        <path d="M232 139H328" stroke="#bfcfc1"/>
      </g>
    </svg>
    <figcaption><span>原始数据</span><span>{['核对数据','整理分析','排版成稿'][stage]}</span><span>统计图表</span></figcaption>
  </figure>;
}
