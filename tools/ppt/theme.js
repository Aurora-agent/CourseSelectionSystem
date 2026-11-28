// 答辩 PPT 设计 token：与 frontend/src/styles/tokens.css 的 A+C+B 对齐。
// PptxGenJS 接受不带 # 的十六进制颜色。

export const C = {
  canvas: "FAF9F5",
  canvasDeep: "F3EFE6",
  surface: "FFFDF8",
  surface2: "F7F3EA",
  ink: "141413",
  inkSoft: "3B3935",
  muted: "6F6D66",
  muted2: "8A867C",
  line: "E3DACC",
  lineStrong: "D8D1C2",
  accent: "A9583E",
  accentStrong: "8F452E",
  accentSoft: "F4E7E0",
  sky: "6A9BCC",
  olive: "788C5D",
  fig: "C46686",
  amber: "B07A1E",
  lilac: "8A6A9E",
  success: "4D6B50",
  danger: "A33A2B",
  white: "FFFFFF",
  navy: "012845",
};

export const FONT = {
  serif: "Noto Serif SC",
  body: "Noto Sans SC",
  mono: "Consolas",
};

export const PAGE = {
  w: 13.333,
  h: 7.5,
  marginX: 0.9,
  marginTop: 0.6,
  contentTop: 1.7,
  contentBottom: 6.85,
  footerY: 6.95,
};

export const TOTAL_PAGES = 18;

export function pad2(n) {
  return String(n).padStart(2, "0");
}
