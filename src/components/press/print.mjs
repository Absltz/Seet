import * as T from "three";
import { values, weekdays, total, peakDay, peak } from "./story.mjs";

const ink = "#183c30",
  fern = "#286549",
  muted = "#52665a",
  gilt = "#a58b58",
  paper = "#fdfdfb";
export function surface(w, h, draw) {
  const canvas = typeof document === "undefined"
    ? new OffscreenCanvas(w, h)
    : Object.assign(document.createElement("canvas"), { width: w, height: h });
  const ctx = canvas.getContext("2d");
  function label(
    text,
    x,
    y,
    size,
    fill = ink,
    weight = 500,
    align = "left",
    family = "Arial",
  ) {
    ctx.fillStyle = fill;
    ctx.textAlign = align;
    ctx.font =
      weight + " " + size + "px " + family + ', "Microsoft YaHei", sans-serif';
    ctx.fillText(text, x, y);
  }
  function rect(x, y, width, height, color, r = 0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, r);
    ctx.fill();
  }
  function mark(x, y, s, color) {
    for (let i = 0; i < 3; i++)
      rect(
        x + i * s * 0.36,
        y - i * 0.25 * s,
        0.2 * s,
        (0.46 + i * 0.2) * s,
        color,
        0.1 * s,
      );
  }
  draw({ ctx, label, rect, mark });
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function cardInk(i) {
  return surface(1200, 128, ({ label, rect }) => {
    const bright = values[i] === peak,
      lettering = bright ? "#fffceb" : ink;
    label(weekdays[i], 46, 88, 66, lettering, 600);
    rect(216, 20, 2, 88, "#acbcb1");
    for (let j = 0; j < 28; j++)
      rect(
        268 + j * 21,
        38,
        13,
        55,
        j < values[i] / 10 ? (bright ? "#fff7cc" : fern) : "#d3dacd",
        5,
      );
    label(values[i], 1074, 94, 84, lettering, 600, "right");
    label("杯", 1100, 87, 46, lettering, 500);
  });
}

export function reportInk() {
  return surface(1584, 2112, ({ ctx, rect, mark, label }) => {
    rect(0, 0, 1584, 2112, paper);
    rect(0, 0, 1584, 22, ink);
    mark(115, 137, 80, fern);
    label("见数  Seet", 215, 162, 64, ink, 600);
    label("AI  分析报告     /     示例", 1460, 157, 43, muted, 500, "right");
    rect(115, 223, 1350, 3, "#b8c9bd");
    label("一周咖啡销量分析", 108, 416, 123, ink, 700);
    label("门店经营周报", 116, 523, 54, muted);
    label("01  /  01", 1458, 520, 45, muted, 500, "right");
    rect(112, 610, 1358, 300, "#e4ebdd", 21);
    const figures = [
      ["累计售出", total.toLocaleString("en-US")],
      ["日均销量", total / 7],
      ["最高销量", peak],
    ];
    figures.forEach(([k, v], i) => {
      const x = 176 + 453 * i;
      if (i) rect(x - 62, 667, 3, 184, "#b1c7b5");
      label(k, x, 711, 52, fern, 500);
      label(v, x, 839, 106, ink, 600);
      label("杯", x + (i ? 208 : 288), 834, 48, ink);
    });
    label("每日销量", 115, 1068, 62, ink, 600);
    label("单位  /  杯", 1460, 1067, 44, muted, 500, "right");
    const base = 1560;
    for (let i = 0; i <= 3; i++) rect(118, base - i * 130, 1348, 3, "#d9e1d6");
    values.forEach((v, i) => {
      const x = 215 + i * 192,
        h = v * 1.28;
      rect(x - 55, base - h, 110, h, v === peak ? gilt : fern, [11, 11, 0, 0]);
      label(v, x, base - h - 24, 52, ink, 600, "center");
      label(weekdays[i], x, base + 79, 46, muted, 500, "center");
    });
    rect(112, 1740, 1358, 4, "#b8c9bd");
    rect(117, 1826, 13, 142, gilt);
    label(
      peakDay + "销量最高，达到 " + peak + " 杯。",
      172,
      1880,
      62,
      ink,
      600,
    );
    label(
      "周末共售出 " + (values[5] + values[6]) + " 杯，建议提前安排备货。",
      172,
      1969,
      50,
      muted,
    );
    // A thin irregular fibre pattern stays anchored to the paper as it bends.
    let seed = 37;
    for (let j = 0; j < 73000; j++) {
      seed = (seed * 16807) % 2147483647;
      const x = seed % 1584;
      seed = (seed * 16807) % 2147483647;
      ctx.fillStyle = j % 2 ? "rgba(58,49,20,.052)" : "rgba(255,255,255,.15)";
      ctx.fillRect(x, seed % 2112, 3, 1.3);
    }
  });
}

export function dialInk() {
  return surface(768, 768, ({ ctx, label, rect, mark }) => {
    ctx.translate(384, 384);
    rect(-384, -384, 768, 768, "#27634d");
    for (let i = 0; i < 100; i++) {
      rect(
        -2,
        -352,
        i % 5 ? 3 : 6,
        i % 5 ? 17 : 39,
        i % 5 ? "#87a38e" : "#d2dcbf",
      );
      ctx.rotate(Math.PI / 50);
    }
    label("AI", 0, 114, 272, "#f5f4ee", 600, "center");
    mark(-38, -158, 84, "#bfcead");
  });
}
