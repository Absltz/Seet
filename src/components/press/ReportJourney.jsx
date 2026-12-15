import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { frame, stops, peakDay, peak, total } from "./story.mjs";
import "./journey.css";

const chapters = [
  {
    label: "原始数据",
    title: (
      <>
        一周里，
        <br />
        哪天卖得最多？
      </>
    ),
    body: (
      <>
        以一家咖啡店的销售表为例。
        <br />
        导入七天的记录，直接问见数。
      </>
    ),
  },
  {
    label: "AI 分析",
    title: (
      <>
        读懂问题，
        <br />
        再动手计算。
      </>
    ),
    body: (
      <>
        AI 识别日期和销量，调用统计工具
        <br />
        按天汇总、比较，再绘出销售趋势。
      </>
    ),
  },
  {
    label: "分析报告",
    title: (
      <>
        把发现，
        <br />
        写进报告。
      </>
    ),
    body: (
      <>
        {peakDay}售出 {peak} 杯，居全周首位。
        <br />
        见数将图表、结论和你的提问整理成报告，
        <br />
        可在数据集库查看，也能导出 PDF。
      </>
    ),
  },
];

export default function ReportJourney({ navigate }) {
  const root = useRef(null);
  const jumpTween = useRef(null);
  useGSAP(
    () => {
      const node = root.current;
      const media = gsap.matchMedia();
      media.add(
        "(prefers-reduced-motion: no-preference) and (min-width: 761px) and (min-height: 480px)",
        () => {
          let press,
            inactive = false,
            last = -1;
          const mount = node.querySelector(".press-model");
          const texts = [...node.querySelectorAll(".press-copy")];
          const tabs = [...node.querySelectorAll(".press-index button")];
          const control = { p: 0 };
          let offset = -1;
          function paint() {
            const state = frame(control.p);
            const { input, output, chapter } = state;
            node.style.setProperty("--travel", state.p);
            if (offset !== input + output) {
              offset = input + output;
              node.style.setProperty("--press-offset", -offset * 100 + "svh");
            }
            if (chapter !== last) {
              node.dataset.chapter = chapter;
              tabs.forEach((tab, i) =>
                tab.setAttribute(
                  "aria-current",
                  i === chapter ? "step" : "false",
                ),
              );
              texts.forEach((text, i) => {
                text.inert = i !== chapter;
              });
              last = chapter;
            }
            press?.update(state);
          }
          node.classList.add("is-linked");
          const tween = gsap.to(control, {
            p: 1,
            ease: "none",
            onUpdate: paint,
            scrollTrigger: {
              trigger: node,
              start: "top top",
              end: "bottom bottom",
              scrub: 0.28,
              invalidateOnRefresh: true,
            },
          });
          paint();
          const still = () => node.classList.remove("is-live");
          const home = node.closest(".home-experience");
          const observer = new IntersectionObserver(
            ([entry]) => {
              if (!entry.isIntersecting) return;
              observer.disconnect();
              import("./scene.mjs")
                .then(({ createPress }) => {
                  if (inactive) return;
                  press = createPress(
                    mount,
                    frame(control.p),
                    () => node.classList.add("is-live"),
                    still,
                  );
                })
                .catch(still);
            },
            { rootMargin: "85% 0px" },
          );
          // The parent starts the login flight in its layout effect. Wait until
          // the shared canvas has landed before allocating a second GL context.
          const observe = () => observer.observe(node);
          const firstFrame = requestAnimationFrame(() => {
            if (home?.classList.contains("is-arriving"))
              home.addEventListener("seet-arrived", observe, { once: true });
            else observe();
          });
          return () => {
            inactive = true;
            cancelAnimationFrame(firstFrame);
            home?.removeEventListener("seet-arrived", observe);
            jumpTween.current?.kill();
            observer.disconnect();
            tween.scrollTrigger?.kill();
            tween.kill();
            press?.dispose();
            node.classList.remove("is-linked", "is-live");
            node.style.removeProperty("--press-offset");
            node.style.removeProperty("--travel");
            texts.forEach((text) => {
              text.inert = false;
            });
          };
        },
      );
      return () => media.revert();
    },
    { scope: root },
  );

  function jump(i) {
    const stage = root.current;
    jumpTween.current?.kill();
    jumpTween.current = gsap.to(window, {
      scrollTo: {
        y:
          window.scrollY +
          stage.getBoundingClientRect().top +
          stops[i] *
            (stage.offsetHeight - stage.firstElementChild.offsetHeight),
        autoKill: true,
      },
      duration: 0.97,
      ease: "power2.inOut",
      overwrite: "auto",
    });
  }
  return (
    <section
      className="press-story"
      id="report"
      ref={root}
      tabIndex={-1}
      aria-label="一周咖啡销量分析示例"
    >
      <div className="press-sticky">
        <div className="press-layout experience-container">
          <div className="press-model" aria-hidden="true" />
          {chapters.map(({ label, title, body }, i) => (
            <article key={label} className="press-copy">
              <div>
                <div className="press-label">
                  <span>0{i + 1}</span>
                  {label}
                </div>
                <h2>{title}</h2>
                <p>{body}</p>
                {i !== 2 ? (
                  <button
                    type="button"
                    className="press-next"
                    onClick={() => jump(i + 1)}
                  >
                    {i ? "查看报告" : "看看 AI 怎么分析"}
                    <ArrowDown size={17} />
                  </button>
                ) : (
                  <a
                    className="press-next"
                    href="/"
                    onClick={(e) => {
                      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)
                        return;
                      e.preventDefault();
                      navigate("/");
                    }}
                  >
                    分析我的数据
                    <ArrowUpRight size={18} />
                  </a>
                )}
              </div>
              <img
                className="press-poster"
                src={"/press-" + i + ".webp"}
                alt={i === 2 ? "一周咖啡销量分析报告，共 " + total + " 杯" : ""}
                loading="lazy"
              />
            </article>
          ))}
          <nav className="press-index" aria-label="演示步骤">
            {chapters.map(({ label }, i) => (
              <button
                key={label}
                type="button"
                aria-label={label}
                title={label}
                onClick={() => jump(i)}
              >
                <span />
              </button>
            ))}
          </nav>
        </div>
      </div>
    </section>
  );
}
