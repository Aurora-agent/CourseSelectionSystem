import { C, FONT, PAGE, TOTAL_PAGES, pad2 } from "./theme.js";

export function newSlide(pptx, background = C.canvas) {
  const slide = pptx.addSlide();
  slide.background = { color: background };
  return slide;
}

export function addText(slide, content, box, opts = {}) {
  const {
    size = 14,
    color = C.inkSoft,
    font = FONT.body,
    bold = false,
    align = "left",
    valign = "top",
    line = 1.3,
    margin = 0,
    charSpacing,
    italic = false,
    fit = "shrink",
    transparent = false,
    ...rest
  } = opts;
  slide.addText(content, {
    x: box.x,
    y: box.y,
    w: box.w,
    h: box.h,
    fontFace: font,
    fontSize: size,
    color,
    bold,
    italic,
    align,
    valign,
    lineSpacingMultiple: line,
    margin,
    charSpacing,
    fit,
    transparency: transparent ? 100 : undefined,
    ...rest,
  });
}

export function addRule(slide, x, y, w, color = C.line, width = 0.75) {
  slide.addShape("line", {
    x,
    y,
    w,
    h: 0,
    line: { color, width },
  });
}

export function addHeader(slide, { kicker, title, section, subtitle }) {
  if (kicker) {
    addText(
      slide,
      kicker,
      { x: PAGE.marginX, y: PAGE.marginTop, w: 7.2, h: 0.24 },
      { size: 10.5, color: C.accent, font: FONT.body, charSpacing: 0.8, fit: "none" },
    );
  }
  addText(
    slide,
    title,
    { x: PAGE.marginX, y: PAGE.marginTop + 0.26, w: 10.6, h: 0.62 },
    { size: 28, color: C.ink, font: FONT.serif, bold: true, line: 1.12, fit: "shrink" },
  );
  if (section) {
    addText(
      slide,
      section,
      { x: PAGE.w - PAGE.marginX - 0.8, y: PAGE.marginTop + 0.05, w: 0.8, h: 0.5 },
      { size: 26, color: C.accentSoft, font: FONT.mono, align: "right", fit: "none" },
    );
  }
  if (subtitle) {
    addText(
      slide,
      subtitle,
      { x: PAGE.marginX, y: PAGE.marginTop + 0.98, w: 10.9, h: 0.34 },
      { size: 12.5, color: C.muted, line: 1.25 },
    );
  }
  addRule(slide, PAGE.marginX, 1.55, PAGE.w - PAGE.marginX * 2, C.line, 0.75);
}

export function addFooter(slide, pageNo, total = TOTAL_PAGES) {
  addRule(slide, PAGE.marginX, PAGE.footerY, PAGE.w - PAGE.marginX * 2, C.line, 0.5);
  addText(
    slide,
    "学生选课与成绩管理系统 · 第16组",
    { x: PAGE.marginX, y: PAGE.footerY + 0.08, w: 6, h: 0.22 },
    { size: 9.5, color: C.muted, fit: "none" },
  );
  addText(
    slide,
    `${pad2(pageNo)} / ${total}`,
    { x: PAGE.w - PAGE.marginX - 1.1, y: PAGE.footerY + 0.08, w: 1.1, h: 0.22 },
    { size: 9.5, color: C.muted, font: FONT.mono, align: "right", fit: "none" },
  );
}

export function addSectionLabel(slide, label, x, y, color = C.accent) {
  addText(
    slide,
    label,
    { x, y, w: 1.2, h: 0.22 },
    { size: 10.5, color, font: FONT.mono, charSpacing: 1.4, fit: "none" },
  );
}

export function addCard(slide, { x, y, w, h, accent, title, lines = [], footer, fontSize = 11.5 }) {
  slide.addShape("roundRect", {
    x,
    y,
    w,
    h,
    rectRadius: 0.08,
    fill: { color: C.surface },
    line: { color: C.line, width: 0.75 },
  });
  slide.addShape("rect", {
    x,
    y: y + 0.14,
    w: 0.045,
    h: h - 0.28,
    fill: { color: accent },
    line: { color: accent, width: 0 },
  });
  addText(
    slide,
    title,
    { x: x + 0.2, y: y + 0.16, w: w - 0.36, h: 0.32 },
    { size: 15.5, color: C.ink, bold: true, line: 1.1 },
  );
  if (lines.length) {
    const rich = [];
    for (const line of lines) {
      if (typeof line === "string") {
        rich.push({ text: line, options: { breakLine: true } });
      } else {
        rich.push({
          text: line.text,
          options: {
            fontFace: line.mono ? FONT.mono : FONT.body,
            fontSize: line.size || fontSize,
            color: line.color || C.inkSoft,
            bold: line.bold || false,
            breakLine: true,
          },
        });
      }
    }
    addText(
      slide,
      rich,
      { x: x + 0.2, y: y + 0.58, w: w - 0.38, h: h - 0.75 },
      { size: fontSize, color: C.inkSoft, line: 1.32 },
    );
  }
  if (footer) {
    addText(
      slide,
      footer,
      { x: x + 0.2, y: y + h - 0.36, w: w - 0.36, h: 0.24 },
      { size: 9.5, color: C.muted, fit: "none" },
    );
  }
}

export function addNumberedItem(slide, { x, y, w, no, title, body, color = C.accent }) {
  addText(
    slide,
    no,
    { x, y, w: 0.5, h: 0.3 },
    { size: 12, color, font: FONT.mono, bold: true, fit: "none" },
  );
  addText(
    slide,
    title,
    { x: x + 0.5, y, w: w - 0.5, h: 0.3 },
    { size: 14, color: C.ink, bold: true, line: 1.1 },
  );
  addText(
    slide,
    body,
    { x: x + 0.5, y: y + 0.3, w: w - 0.5, h: 0.66 },
    { size: 11.5, color: C.muted, line: 1.3 },
  );
}

export function addScreenshot(slide, { path, x, y, w, h, caption }) {
  slide.addShape("rect", {
    x: x - 0.02,
    y: y - 0.02,
    w: w + 0.04,
    h: h + 0.04,
    fill: { color: C.surface },
    line: { color: C.line, width: 0.75 },
  });
  slide.addImage({ path, x, y, w, h, sizing: { type: "cover", w, h } });
  if (caption) {
    addText(
      slide,
      caption,
      { x, y: y + h + 0.08, w, h: 0.24 },
      { size: 9.5, color: C.muted, fit: "none" },
    );
  }
}

export function addCodeBlock(slide, { x, y, w, h, code, fontSize = 10.5 }) {
  slide.addShape("roundRect", {
    x,
    y,
    w,
    h,
    rectRadius: 0.06,
    fill: { color: C.surface2 },
    line: { color: C.line, width: 0.75 },
  });
  addText(
    slide,
    code,
    { x: x + 0.18, y: y + 0.14, w: w - 0.36, h: h - 0.28 },
    { size: fontSize, color: C.ink, font: FONT.mono, line: 1.28, fit: "none" },
  );
}

export function addNotes(slide, notes) {
  slide.addNotes(notes);
}
