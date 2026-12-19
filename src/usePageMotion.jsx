import { useLayoutEffect, useRef } from "react";
import { flushSync } from "react-dom";
import gsap from "gsap";
import { departForWorkbench, hasWorkbenchArrival } from "./workbenchArrival.js";

// Presentation-only routing: keep existing history, authentication and data flows.
export function usePageMotion(page) {
  const previous = useRef(page);
  const departure = useRef(null);
  const leaving = useRef(false);
  const deadline = useRef(null);
  useLayoutEffect(() => {
    departure.current?.kill();
    clearTimeout(deadline.current);
    departure.current = null;
    leaving.current = false;
    const changed = previous.current !== page;
    previous.current = page;
    if (
      !changed ||
      (page === "/" && hasWorkbenchArrival()) ||
      ["/home", "/login"].includes(page) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    // 内页轻移淡入内容，持续存在的页签不能随整个页面闪烁。
    const frame = document.getElementById("root")?.firstElementChild;
    const surface = frame?.classList.contains("workspace-chrome")
      ? frame.querySelector(".workspace, main, .auth-loading") : frame;
    if (!surface || surface.classList.contains('workspace')) return;
    const context = gsap.context(() => {
      gsap.fromTo(
        surface,
        { opacity: 0.7, y: 5 },
        {
          opacity: 1, y: 0,
          duration: 0.18,
          ease: "power2.out",
          clearProps: "opacity,transform",
        },
      );
    });
    return () => context.revert();
  }, [page]);
  useLayoutEffect(
    () => () => {
      departure.current?.kill();
      clearTimeout(deadline.current);
    },
    [],
  );

  return function leaveHome(commit, target) {
    const surface = document.querySelector(".home-experience");
    if (
      !surface ||
      document.hidden ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      commit();
      return;
    }
    if (leaving.current) return;
    leaving.current = true;
    let committed = false;
    const finish = () => {
      if (committed) return;
      committed = true;
      clearTimeout(deadline.current);
      flushSync(commit);
    };
    if (target === "/") {
      const handoff = departForWorkbench(surface, finish);
      if (handoff) { departure.current = handoff; return; }
    }
    // Navigation must also finish when a low frame rate throttles the tween.
    deadline.current = setTimeout(finish, 400);
    departure.current = gsap.to(surface, {
      opacity: 0,
      duration: 0.2,
      ease: "power2.in",
      overwrite: "auto",
      onComplete: finish,
    });
  };
}
