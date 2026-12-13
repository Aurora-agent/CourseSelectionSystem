import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import PptxGenJS from "pptxgenjs";

import { C, FONT, PAGE } from "./theme.js";
import {
  newSlide,
  addText,
  addRule,
  addHeader,
  addFooter,
  addCard,
  addScreenshot,
  addCodeBlock,
  addNotes,
} from "./layouts.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const ASSETS = path.join(ROOT, "docs/ppt/assets");
const SHOTS = path.join(ASSETS, "screenshots");
const OUT_DIR = path.join(ROOT, "docs/ppt/samples");

const TOTAL = 9;

function createDeck() {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.author = "第16组";
  pptx.company = "2026 数据库课程设计";
  pptx.subject = "学生选课与成绩管理系统";
  pptx.title = "学生选课与成绩管理系统 · 答辩PPT";
  pptx.lang = "zh-CN";
  pptx.theme = {
    headFontFace: FONT.serif,
    bodyFontFace: FONT.body,
    lang: "zh-CN",
  };
  pptx.defineSlideMaster({
    title: "BLANK",
    background: { color: C.canvas },
  });
  return pptx;
}

function addArrow(slide, { x1, y1, x2, y2, color = C.muted, width = 0.9, label, labelX, labelY }) {
  const reversed = x2 < x1 || y2 < y1;
  slide.addShape("line", {
    x: Math.min(x1, x2),
    y: Math.min(y1, y2),
    w: Math.abs(x2 - x1),
    h: Math.abs(y2 - y1),
    line: {
      color,
      width,
      beginArrowType: reversed ? "triangle" : "none",
      endArrowType: reversed ? "none" : "triangle",
    },
  });
  if (label) {
    addText(
      slide,
      label,
      { x: labelX ?? (x1 + x2) / 2 - 0.4, y: labelY ?? (y1 + y2) / 2 - 0.28, w: 0.8, h: 0.22 },
      { size: 9, color: C.muted, align: "center", fit: "none" },
    );
  }
}

function addTable(slide, { x, y, w, colW, rows, fontSize = 10.5, rowH = 0.32, header = true, margin = 0.05 }) {
  const tableRows = rows.map((row, ri) =>
    row.map((cell) => {
      if (typeof cell === "object" && cell !== null) {
        return { text: cell.text, options: { fontSize, ...cell.options } };
      }
      const isHeader = header && ri === 0;
      return {
        text: String(cell),
        options: isHeader
          ? { bold: true, color: C.muted, fill: { color: C.surface2 }, fontSize: fontSize - 0.5 }
          : { color: C.inkSoft, fontSize },
      };
    }),
  );
  slide.addTable(tableRows, {
    x,
    y,
    w,
    colW,
    rowH,
    border: { type: "solid", color: C.line, pt: 0.5 },
    fontFace: FONT.body,
    valign: "middle",
    margin,
    autoPage: false,
  });
}

function addAppendixTitle(slide, title) {
  addText(
    slide,
    title,
    { x: 0.9, y: 0.62, w: 9.6, h: 0.6 },
    { size: 26, color: C.ink, font: FONT.serif, bold: true },
  );
  addRule(slide, 0.9, 1.35, 11.52, C.line, 0.75);
}

// 01 封面
function slideCover(pptx) {
  const s = newSlide(pptx);
  const imgX = 7.05;
  const imgW = PAGE.w - imgX;
  const erW = 5.05;
  const erH = 6.15;

  s.addImage({
    path: path.join(ASSETS, "er-core.png"),
    x: imgX + (imgW - erW) / 2,
    y: 0.65,
    w: erW,
    h: erH,
    sizing: { type: "contain", w: erW, h: erH },
  });
  s.addShape("line", {
    x: imgX,
    y: 0.55,
    w: 0,
    h: 6.4,
    line: { color: C.line, width: 0.75 },
  });

  addText(
    s,
    "2026 数据库课程设计 · 第16组",
    { x: PAGE.marginX, y: 0.72, w: 5.8, h: 0.26 },
    { size: 10.5, color: C.accent, font: FONT.body, fit: "none" },
  );
  addText(
    s,
    "学生选课与\n成绩管理系统",
    { x: PAGE.marginX, y: 1.55, w: 5.9, h: 2.05 },
    { size: 40, color: C.ink, font: FONT.serif, bold: true, line: 1.12 },
  );
  addRule(s, PAGE.marginX, 3.92, 1.25, C.accent, 2.25);
  addText(
    s,
    "课程设计答辩",
    { x: PAGE.marginX, y: 4.15, w: 5.6, h: 0.36 },
    { size: 16, color: C.inkSoft, line: 1.2 },
  );
  addText(
    s,
    "第16组 · 2026 年 12 月",
    { x: PAGE.marginX, y: 4.58, w: 5.5, h: 0.3 },
    { size: 11, color: C.muted, line: 1.2 },
  );

  addRule(s, PAGE.marginX, 6.55, 5.4, C.line, 0.75);
  addText(
    s,
    "数据库设计 · 系统实现 · 演示",
    { x: PAGE.marginX, y: 6.68, w: 5.2, h: 0.24 },
    { size: 9.5, color: C.muted, fit: "none" },
  );
  addNotes(s, "各位老师好，我们是第16组。下面先介绍系统概览，再用选课、冲突和成绩三个功能说明数据库如何保证业务规则，最后是异常处理。");
}

// 02 目录
function slideToc(pptx) {
  const s = newSlide(pptx);
  addText(
    s,
    "目录",
    { x: PAGE.marginX, y: 0.72, w: 5, h: 0.75 },
    { size: 38, color: C.ink, font: FONT.serif, bold: true, line: 1.05 },
  );
  addRule(s, PAGE.marginX, 1.55, PAGE.w - PAGE.marginX * 2, C.line, 0.75);

  const items = [
    { no: "01", title: "系统概览", desc: "三类角色、系统架构与数据库对象" },
    { no: "02", title: "选课与冲突", desc: "选课事务、双行锁与三类时间冲突" },
    { no: "03", title: "成绩", desc: "成绩项、总评、重修与统计" },
    { no: "04", title: "异常处理", desc: "选课、排课、成绩与权限错误码" },
  ];
  const colX = [PAGE.marginX, 6.85];
  const rowY = [2.0, 3.85];

  items.forEach((item, i) => {
    const x = colX[i % 2];
    const y = rowY[Math.floor(i / 2)];
    addText(
      s,
      item.no,
      { x, y, w: 0.6, h: 0.3 },
      { size: 14, color: C.accent, font: FONT.mono, fit: "none" },
    );
    addText(
      s,
      item.title,
      { x: x + 0.68, y: y - 0.08, w: 4.2, h: 0.45 },
      { size: 22, color: C.ink, font: FONT.serif, bold: true, line: 1.1 },
    );
    addText(
      s,
      item.desc,
      { x: x + 0.68, y: y + 0.45, w: 4.5, h: 0.32 },
      { size: 10.5, color: C.muted, line: 1.25 },
    );
  });

  s.addShape("line", {
    x: 6.5,
    y: 1.95,
    w: 0,
    h: 3.55,
    line: { color: C.line, width: 0.75 },
  });
  addText(
    s,
    "附录：完整 ER 图、必做 SQL、异常清单、表结构与关键 SQL",
    { x: 0.9, y: 5.7, w: 11.5, h: 0.3 },
    { size: 10.5, color: C.muted },
  );
  addFooter(s, 2, TOTAL);
  addNotes(s, "内容分四部分：系统概览、选课与冲突、成绩、异常处理。附录留给问答时使用。");
}

// 03 系统概览
function slideOverview(pptx) {
  const s = newSlide(pptx);
  addHeader(s, {
    kicker: "01 系统概览",
    title: "系统概览",
    section: "01",
    subtitle: "学生按教学班选课，教师维护自己教学班的成绩，管理员维护课程、学期、教学班和排课。",
  });

  const roles = [
    {
      accent: C.sky,
      title: "学生",
      scope: "数据范围：本人",
      items: "检索教学班 / 选课与退课 / 我的课表 / 成绩查询",
    },
    {
      accent: C.olive,
      title: "教师",
      scope: "数据范围：本人教学班",
      items: "我的课程 / 学生名单 / 成绩项配置 / 成绩录入 / 班级统计",
    },
    {
      accent: C.accent,
      title: "管理员",
      scope: "数据范围：全部",
      items: "院系、专业、课程 / 教学班与排课 / 选课统计 / 平均分排名",
    },
  ];

  roles.forEach((role, i) => {
    const x = 0.9;
    const y = 1.88 + i * 1.24;
    const w = 5.85;
    const h = 1.12;
    s.addShape("roundRect", {
      x,
      y,
      w,
      h,
      rectRadius: 0.06,
      fill: { color: C.surface },
      line: { color: C.line, width: 0.75 },
    });
    s.addShape("rect", {
      x,
      y: y + 0.12,
      w: 0.045,
      h: h - 0.24,
      fill: { color: role.accent },
      line: { color: role.accent, width: 0 },
    });
    addText(
      s,
      role.title,
      { x: x + 0.18, y: y + 0.1, w: 1.4, h: 0.3 },
      { size: 13.5, color: C.ink, bold: true },
    );
    addText(
      s,
      role.scope,
      { x: x + 0.18, y: y + 0.44, w: 1.5, h: 0.5 },
      { size: 9, color: C.muted, line: 1.2 },
    );
    addText(
      s,
      role.items,
      { x: x + 1.78, y: y + 0.14, w: 3.9, h: 0.86 },
      { size: 10, color: C.inkSoft, line: 1.35 },
    );
  });

  addText(
    s,
    "架构：Astro 前端 → Django DRF / JWT → PostgreSQL。管理端走 Django Admin。",
    { x: 0.9, y: 5.72, w: 5.85, h: 0.5 },
    { size: 9.3, color: C.muted, line: 1.3 },
  );

  s.addImage({
    path: path.join(ASSETS, "er-core.png"),
    x: 7.0,
    y: 1.85,
    w: 4.85,
    h: 4.05,
    sizing: { type: "contain", w: 4.85, h: 4.05 },
  });
  addText(
    s,
    "核心关系：课程 1:N 教学班；学生 N:M 教学班（经 enrollment）；教学班 1:N 成绩项；选课 1:N 成绩。",
    { x: 7.0, y: 5.95, w: 4.85, h: 0.42 },
    { size: 8.6, color: C.muted, line: 1.25 },
  );

  const counts = [
    ["14", "表"],
    ["9", "视图"],
    ["2", "业务函数"],
    ["11", "触发器"],
    ["1", "EXCLUDE"],
    ["15", "命名索引"],
  ];
  counts.forEach((count, i) => {
    const x = 0.9 + i * 1.94;
    addText(
      s,
      count[0],
      { x: x + 0.02, y: 6.42, w: 0.58, h: 0.32 },
      { size: 15, color: C.accent, font: FONT.serif, bold: true, fit: "none" },
    );
    addText(
      s,
      count[1],
      { x: x + 0.6, y: 6.47, w: 1.2, h: 0.26 },
      { size: 8.5, color: C.muted, fit: "none" },
    );
  });

  addFooter(s, 3, TOTAL);
  addNotes(s, "系统分学生、教师、管理员三类角色。学生选教学班，教师管自己教学班的成绩，管理员维护基础数据。数据库有 14 张表、9 个视图、2 个业务函数和 11 个触发器。");
}

// 04 选课与退课
function slideSelect(pptx) {
  const s = newSlide(pptx);
  addHeader(s, {
    kicker: "02 选课与冲突",
    title: "选课与退课",
    section: "02",
    subtitle: "选课和退课只通过 fn_select_class 和 fn_drop_class 写入。",
  });

  const steps = [
    ["01", "锁定记录", "教学班行 + 学生行"],
    ["02", "学生状态", "student / account 有效"],
    ["03", "教学班状态", "必须为 open"],
    ["04", "选课窗口", "当前时间在选课窗口内"],
    ["05", "重复选班", "没有 selected 记录"],
    ["06", "同学期同课程", "没有其他 selected 班"],
    ["07", "剩余容量", "已选人数 < capacity"],
    ["08", "时间冲突", "与已选课程不重叠"],
    ["09", "重修资格", "已合格拒绝；不及格标记 retake"],
  ];
  const xs = [0.9, 3.0, 5.1];
  const ys = [1.88, 2.93, 3.98];
  steps.forEach((step, i) => {
    const x = xs[i % 3];
    const y = ys[Math.floor(i / 3)];
    s.addShape("roundRect", {
      x,
      y,
      w: 2.0,
      h: 0.95,
      rectRadius: 0.06,
      fill: { color: C.surface },
      line: { color: C.line, width: 0.75 },
    });
    addText(
      s,
      step[0],
      { x: x + 0.14, y: y + 0.12, w: 0.36, h: 0.24 },
      { size: 9.5, color: C.accent, font: FONT.mono, fit: "none" },
    );
    addText(
      s,
      step[1],
      { x: x + 0.52, y: y + 0.08, w: 1.4, h: 0.28 },
      { size: 11.5, color: C.ink, bold: true, fit: "none" },
    );
    addText(
      s,
      step[2],
      { x: x + 0.14, y: y + 0.42, w: 1.72, h: 0.46 },
      { size: 8.8, color: C.muted, line: 1.22 },
    );
  });

  s.addShape("roundRect", {
    x: 0.9,
    y: 5.12,
    w: 6.2,
    h: 0.55,
    rectRadius: 0.05,
    fill: { color: C.accentSoft },
    line: { color: C.accentSoft, width: 0 },
  });
  addText(
    s,
    "第 1 步先锁教学班、再锁学生；并发选课在容量检查前串行化。",
    { x: 0.98, y: 5.2, w: 6.05, h: 0.4 },
    { size: 10.2, color: C.accentStrong, bold: true },
  );
  addText(
    s,
    "触发器再检查容量、同学期同课程、时间冲突和重修资格。",
    { x: 0.9, y: 5.8, w: 6.2, h: 0.4 },
    { size: 9.3, color: C.muted, line: 1.25 },
  );

  addScreenshot(s, {
    path: path.join(SHOTS, "student-classes.png"),
    x: 7.35,
    y: 1.88,
    w: 5.05,
    h: 3.16,
    caption: "学生端选课页：按课程号、课程名、学院和时间筛选；同一课程号只能选一个课序号。",
  });
  addText(
    s,
    "退课：校验 drop_deadline，status 改为 dropped；记录保留",
    { x: 7.35, y: 5.72, w: 5.05, h: 0.5 },
    { size: 9.3, color: C.muted, line: 1.25 },
  );
  addText(
    s,
    "选课窗口由 semester.select_start / select_end 控制。",
    { x: 7.35, y: 6.3, w: 5.05, h: 0.3 },
    { size: 9.3, color: C.muted, line: 1.25 },
  );

  addFooter(s, 4, TOTAL);
  addNotes(s, "选课函数按 9 步检查：锁记录、学生状态、教学班状态、窗口、重复、同课程、容量、时间冲突、重修资格。第 1 步先锁教学班再锁学生，避免并发超容量。这里切到学生端演示一次选课。");
}

// 05 时间冲突检查
function slideConflict(pptx) {
  const s = newSlide(pptx);
  addHeader(s, {
    kicker: "02 选课与冲突",
    title: "时间冲突检查",
    section: "02",
    subtitle: "教室冲突由 EXCLUDE 约束拒绝；教师、学生和同班冲突由触发器检查。",
  });

  const cards = [
    {
      x: 0.9,
      accent: C.sky,
      title: "教室冲突",
      lines: ["同一教室、星期、节次和周次重叠。", "EXCLUDE 约束 + btree_gist"],
    },
    {
      x: 3.83,
      accent: C.olive,
      title: "教师冲突",
      lines: ["同一教师不能有两个重叠教学班", "两个触发器检查"],
    },
    {
      x: 6.76,
      accent: C.accent,
      title: "学生冲突",
      lines: ["已选课程之间不能时间重叠。", "选课和改排课都检查"],
    },
    {
      x: 9.69,
      accent: C.fig,
      title: "同班自身",
      lines: ["同一教学班两条排课不能重叠。", "trg_schedule_self_conflict"],
    },
  ];
  cards.forEach((card) =>
    addCard(s, { x: card.x, y: 1.88, w: 2.73, h: 2.35, fontSize: 9.8, ...card }),
  );

  addText(
    s,
    "教室冲突：声明式约束",
    { x: 0.9, y: 4.36, w: 6.9, h: 0.22 },
    { size: 9, color: C.accent, font: FONT.mono, fit: "none" },
  );
  addCodeBlock(s, {
    x: 0.9,
    y: 4.62,
    w: 6.9,
    h: 1.65,
    fontSize: 9.2,
    code: "EXCLUDE USING gist (\n  classroom_id WITH =,\n  weekday WITH =,\n  int4range(period_start::int, period_end::int + 1) WITH &&,\n  int4range(week_start::int, week_end::int + 1) WITH &&\n)",
  });
  addText(
    s,
    "半开区间：第 1–2 节与第 3–4 节不冲突。",
    { x: 0.9, y: 6.34, w: 6.9, h: 0.25 },
    { size: 9, color: C.muted, fit: "none" },
  );

  s.addShape("rect", {
    x: 8.28,
    y: 4.53,
    w: 3.64,
    h: 1.35,
    fill: { color: C.surface },
    line: { color: C.line, width: 0.75 },
  });
  s.addImage({
    path: path.join(SHOTS, "conflict-toast.png"),
    x: 8.3,
    y: 4.55,
    w: 3.6,
    h: 1.31,
  });
  addText(
    s,
    "学生端提示：与已选课程时间冲突",
    { x: 8.1, y: 5.95, w: 4.3, h: 0.28 },
    { size: 8.5, color: C.muted, align: "center", fit: "none" },
  );

  addFooter(s, 5, TOTAL);
  addNotes(s, "冲突分四类：教室由 EXCLUDE 约束拒绝，教师、学生和同班自身由触发器检查。改排课时也会重新检查已选学生，避免把学生课表改乱。这里演示一次时间冲突。");
}

// 06 成绩
function slideGrades(pptx) {
  const s = newSlide(pptx);
  addHeader(s, {
    kicker: "03 成绩",
    title: "成绩",
    section: "03",
    subtitle: "成绩项按权重计算总评，权重和在事务提交时校验。",
  });

  s.addShape("roundRect", {
    x: 0.9,
    y: 1.88,
    w: 6.2,
    h: 0.66,
    rectRadius: 0.06,
    fill: { color: C.accentSoft },
    line: { color: C.accentSoft, width: 0 },
  });
  addText(
    s,
    "总评 = SUM(score × weight) / 100",
    { x: 0.9, y: 2.0, w: 6.2, h: 0.42 },
    { size: 16, color: C.accentStrong, font: FONT.mono, align: "center" },
  );

  addTable(s, {
    x: 0.9,
    y: 2.72,
    w: 6.2,
    colW: [1.5, 1.2, 1.2, 1.5],
    rowH: 0.38,
    rows: [
      ["成绩项", "权重", "分数", "加权分"],
      ["平时", "20%", "85", "17.00"],
      ["实验", "30%", "88", "26.40"],
      ["期末", "50%", "90", "45.00"],
      [
        { text: "总评", options: { bold: true, color: C.accentStrong } },
        { text: "100%", options: { bold: true } },
        { text: "", options: {} },
        { text: "88.40", options: { bold: true, color: C.accentStrong } },
      ],
    ],
  });

  const rules = [
    ["01", "权重合计", "必须为 100；事务提交时校验。"],
    ["02", "未录入", "任一项未录入，总评为 NULL。"],
    ["03", "重修", "取最高合格总评，不及格记录保留。"],
    ["04", "平均分", "只统计最高合格成绩，算术平均。"],
  ];
  rules.forEach((rule, i) => {
    const x = 0.9 + (i % 2) * 3.05;
    const y = 4.92 + Math.floor(i / 2) * 0.72;
    addText(
      s,
      rule[0],
      { x, y, w: 0.34, h: 0.22 },
      { size: 9, color: C.accent, font: FONT.mono, fit: "none" },
    );
    addText(
      s,
      rule[1],
      { x: x + 0.34, y: y - 0.04, w: 2.5, h: 0.26 },
      { size: 11.2, color: C.ink, bold: true, fit: "none" },
    );
    addText(
      s,
      rule[2],
      { x: x + 0.34, y: y + 0.25, w: 2.55, h: 0.4 },
      { size: 8.8, color: C.muted, line: 1.22 },
    );
  });

  addScreenshot(s, {
    path: path.join(SHOTS, "teacher-class-grades.png"),
    x: 7.35,
    y: 1.88,
    w: 5.05,
    h: 3.16,
    caption: "教师端成绩录入：行是学生，列是成绩项；分数 0–100，保存时批量提交。",
  });
  addText(
    s,
    "成绩项一次性配置；已有成绩时锁定。教师只能写自己教学班的成绩。",
    { x: 7.35, y: 5.72, w: 5.05, h: 0.5 },
    { size: 9.3, color: C.muted, line: 1.25 },
  );
  addText(
    s,
    "总评由 v_enrollment_total 视图计算，不存冗余字段。",
    { x: 7.35, y: 6.3, w: 5.05, h: 0.3 },
    { size: 9.3, color: C.muted, line: 1.25 },
  );

  addFooter(s, 6, TOTAL);
  addNotes(s, "成绩项按权重算总评。权重和必须为 100，由延迟约束在事务提交时检查；任一项没录，总评为空。重修取最高合格成绩。这里演示教师录入成绩。");
}

// 07 异常处理：选课与退课
function slideExceptionsSelect(pptx) {
  const s = newSlide(pptx);
  addHeader(s, {
    kicker: "04 异常处理",
    title: "异常处理：选课与退课",
    section: "04",
    subtitle: "9 类异常由函数和触发器检查，接口返回错误码和中文提示。",
  });

  addTable(s, {
    x: 0.9,
    y: 1.85,
    w: 11.5,
    colW: [2.5, 3.2, 5.8],
    rowH: 0.42,
    fontSize: 9.8,
    rows: [
      ["场景", "错误码", "数据库保障"],
      ["教学班满员", "CLASS_FULL", "fn 检查容量；trg_enrollment_capacity 锁行复核"],
      ["重复选同一班", "DUPLICATE_CLASS", "部分唯一索引 uq_enrollment_selected"],
      ["同学期同课程", "SAME_COURSE_SELECTED", "fn 检查；trg_enrollment_same_course"],
      ["与已选课程时间冲突", "TIME_CONFLICT", "fn 检查；trg_enrollment_time_conflict"],
      ["不在选课窗口", "SELECT_WINDOW_CLOSED", "fn 比较 semester.select_start / select_end"],
      ["过退课截止", "DROP_WINDOW_CLOSED", "fn_drop_class 比较 semester.drop_deadline"],
      ["未选就退", "NOT_ENROLLED", "fn_drop_class 查不到 selected 记录"],
      ["教学班非 open", "CLASS_NOT_OPEN", "fn 检查 status；trg_class_status_guard"],
      ["已合格仍重修", "ALREADY_PASSED", "fn 查最高合格总评；trg_enrollment_retake"],
    ],
  });

  addText(
    s,
    "演示时触发满员、时间冲突和重复选班；错误码与 docs/api.md 一致。",
    { x: 0.9, y: 6.15, w: 11.5, h: 0.3 },
    { size: 9.5, color: C.muted },
  );
  addFooter(s, 7, TOTAL);
  addNotes(s, "选课和退课有 9 类异常。容量、重复、同课程、时间冲突和重修资格由函数和触发器检查；窗口和退课截止时间比较 semester 表。老师如果追问异常处理，可以看这一页和附录的 25 条清单。");
}

// 08 异常处理：排课、成绩与权限
function slideExceptionsOther(pptx) {
  const s = newSlide(pptx);
  addHeader(s, {
    kicker: "04 异常处理",
    title: "异常处理：排课、成绩与权限",
    section: "04",
    subtitle: "8 类异常由约束、触发器和对象级权限检查。",
  });

  addTable(s, {
    x: 0.9,
    y: 1.85,
    w: 11.5,
    colW: [2.9, 3.4, 5.2],
    rowH: 0.44,
    fontSize: 9.5,
    rows: [
      ["场景", "错误码", "数据库保障"],
      ["关闭/取消有选课的班", "CLASS_HAS_ENROLLMENTS", "trg_class_status_guard"],
      ["容量低于已选人数", "CAPACITY_BELOW_ENROLLED", "trg_class_status_guard"],
      ["缺主讲/排课就 open", "CLASS_NOT_READY", "trg_class_status_guard"],
      ["教师被排到重叠班", "TEACHER_CONFLICT", "trg_schedule_teacher_conflict / trg_class_teacher_conflict"],
      ["同教室同时间", "ROOM_CONFLICT", "EXCLUDE 约束（SQLSTATE 23P01）"],
      ["权重和不为 100", "WEIGHT_SUM_INVALID", "延迟约束触发器 trg_grade_item_weight"],
      ["分数越界", "SCORE_OUT_OF_RANGE", "CHECK (score BETWEEN 0 AND 100)"],
      ["教师访问非自己教学班", "PERMISSION_DENIED", "Django 对象级校验 teacher_id"],
    ],
  });

  addText(
    s,
    "错误码统一映射到 HTTP 400 / 403 / 404 / 409；前端按错误码显示中文提示。",
    { x: 0.9, y: 5.95, w: 11.5, h: 0.3 },
    { size: 9.5, color: C.muted },
  );
  addText(
    s,
    "权限校验在 Django 层，数据库约束保证数据本身不会错。",
    { x: 0.9, y: 6.32, w: 11.5, h: 0.3 },
    { size: 9.5, color: C.muted },
  );
  addFooter(s, 8, TOTAL);
  addNotes(s, "排课、成绩和权限有 8 类异常。状态变更由 trg_class_status_guard 拦住；教室冲突由 EXCLUDE 约束；成绩权重由延迟约束；教师只能访问自己的教学班。");
}

// 09 结束
function slideThanks(pptx) {
  const s = newSlide(pptx);
  addText(
    s,
    "谢谢各位老师",
    { x: 0.9, y: 2.55, w: 11.5, h: 0.9 },
    { size: 40, color: C.ink, font: FONT.serif, bold: true, align: "center" },
  );
  addRule(s, 5.6, 3.6, 2.1, C.accent, 2.0);
  addText(
    s,
    "第16组 · 学生选课与成绩管理系统",
    { x: 0.9, y: 3.85, w: 11.5, h: 0.36 },
    { size: 14, color: C.muted, align: "center" },
  );
  addText(
    s,
    "附录：完整 ER、必做 SQL、异常清单、表结构与关键 SQL",
    { x: 0.9, y: 4.55, w: 11.5, h: 0.3 },
    { size: 10.5, color: C.muted, align: "center" },
  );
  addFooter(s, 9, TOTAL);
  addNotes(s, "以上是系统功能和数据库规则的介绍。接下来回答各位老师的问题。");
}

// 附录 A1：完整 ER 图
function slideAppendixEr(pptx) {
  const s = newSlide(pptx);
  addAppendixTitle(s, "附录：完整 ER 图");

  s.addImage({
    path: path.join(ROOT, "docs/er-diagram.png"),
    x: 2.95,
    y: 1.55,
    w: 7.3,
    h: 5.9,
    sizing: { type: "contain", w: 7.3, h: 5.9 },
  });

  const legend = [
    ["组织与人员", "5 张表", C.sky],
    ["教学基础", "6 张表", C.olive],
    ["选课与成绩", "3 张表", C.accent],
  ];
  legend.forEach((item, i) => {
    const y = 1.7 + i * 1.2;
    s.addShape("ellipse", {
      x: 0.95,
      y: y + 0.08,
      w: 0.12,
      h: 0.12,
      fill: { color: item[2] },
      line: { color: item[2], width: 0 },
    });
    addText(
      s,
      item[0],
      { x: 1.15, y, w: 1.55, h: 0.25 },
      { size: 10.5, color: C.ink, bold: true },
    );
    addText(
      s,
      item[1],
      { x: 1.15, y: y + 0.25, w: 1.55, h: 0.22 },
      { size: 9.5, color: C.muted, fit: "none" },
    );
  });
  addText(
    s,
    "14 张表 / 16 条关系",
    { x: 0.9, y: 5.3, w: 2.0, h: 0.3 },
    { size: 10.5, color: C.accentStrong, bold: true },
  );
  addText(
    s,
    "period 为独立字典，class_schedule 只存节次号，不画外键。",
    { x: 0.9, y: 5.7, w: 1.95, h: 0.8 },
    { size: 9.2, color: C.muted, line: 1.3 },
  );
  addFooter(s, "A1", "附录");
  addNotes(s, "附录是完整 14 表 ER 图。课程、教学班、选课、成绩项和成绩是核心；period 只存节次时间，class_schedule 用节次号，不建外键。");
}

// 附录 A2：必做 SQL 与索引
function slideAppendixSql(pptx) {
  const s = newSlide(pptx);
  addAppendixTitle(s, "附录：必做 SQL 与索引");

  const star = (text) => ({ text, options: { bold: true, color: C.accentStrong } });
  addTable(s, {
    x: 0.9,
    y: 1.55,
    w: 11.52,
    colW: [0.95, 4.0, 3.2, 3.37],
    rowH: 0.4,
    fontSize: 9.2,
    rows: [
      ["编号", "查询目的", "实现", "索引"],
      [star("★ Q01"), "某学生本学期所选教学班", "v_student_timetable", "idx_enrollment_student_status"],
      [star("★ Q02"), "某教师本学期承担的教学班", "teaching_class + course", "idx_class_teacher / idx_class_semester_status"],
      [star("★ Q03"), "每门课程或教学班的选课人数", "v_course_enrollment", "idx_enrollment_class_status"],
      [star("★ Q04"), "平均成绩排名前 10 的学生", "v_student_avg_score", "idx_grade_enrollment"],
      ["Q05", "某学生本学期课表", "v_student_timetable", "idx_schedule_class"],
      ["Q06", "某教学班成绩名单与总评", "v_enrollment_total + rank", "idx_enrollment_class_status"],
      ["Q07", "某学生全部修读历史", "enrollment + v_enrollment_total", "idx_enrollment_student_status"],
      ["Q08", "教师课表", "v_teacher_timetable", "idx_class_teacher"],
      ["Q09", "课程或教学班余量", "v_class_enrollment", "idx_enrollment_class_status"],
    ],
  });

  addText(
    s,
    "★ 为作业要求的 4 条必做查询。索引按过滤条件建立，执行计划可在 psql 中用 EXPLAIN 查看。",
    { x: 0.9, y: 5.75, w: 11.5, h: 0.3 },
    { size: 9.3, color: C.muted },
  );
  addText(
    s,
    "Q03 / Q04 通过视图计算，不存冗余统计列；Q01 也可直接查 v_student_timetable。",
    { x: 0.9, y: 6.15, w: 11.5, h: 0.3 },
    { size: 9.3, color: C.muted },
  );
  addFooter(s, "A2", "附录");
  addNotes(s, "附录列出 9 条查询，其中 Q01–Q04 是作业要求的必做查询。Q01、Q02 是多表查询；Q03、Q04 通过视图统计；索引对应常用的过滤条件。");
}

// 附录 A3：25 条异常清单
function slideAppendixExceptions(pptx) {
  const s = newSlide(pptx);
  addAppendixTitle(s, "附录：异常清单（25 条）");

  const rows = [
    ["编号", "场景", "错误码", "数据库保障"],
    ["E01", "教学班满员", "CLASS_FULL", "fn 容量检查 + trg_enrollment_capacity"],
    ["E02", "重复选同一教学班", "DUPLICATE_CLASS", "uq_enrollment_selected 部分唯一索引"],
    ["E03", "同学期选同课程两个班", "SAME_COURSE_SELECTED", "fn + trg_enrollment_same_course"],
    ["E04", "与已选课程时间冲突", "TIME_CONFLICT", "fn + trg_enrollment_time_conflict"],
    ["E05", "不在选课窗口", "SELECT_WINDOW_CLOSED", "fn 比较 semester.select_start / select_end"],
    ["E06", "过退课截止", "DROP_WINDOW_CLOSED", "fn_drop_class 比较 drop_deadline"],
    ["E07", "未选就退", "NOT_ENROLLED", "fn_drop_class 查不到 selected 记录"],
    ["E08", "教学班非 open", "CLASS_NOT_OPEN", "fn 检查 status；trg_class_status_guard"],
    ["E09", "已合格仍重修", "ALREADY_PASSED", "fn + trg_enrollment_retake"],
    ["E10", "关闭/取消有选课的班", "CLASS_HAS_ENROLLMENTS", "trg_class_status_guard"],
    ["E11", "容量低于已选人数", "CAPACITY_BELOW_ENROLLED", "trg_class_status_guard"],
    ["E12", "缺主讲/排课就 open", "CLASS_NOT_READY", "trg_class_status_guard"],
    ["E13", "教师被排到重叠班", "TEACHER_CONFLICT", "trg_schedule_teacher_conflict / trg_class_teacher_conflict"],
    ["E14", "同教室同时间", "ROOM_CONFLICT", "EXCLUDE 约束（SQLSTATE 23P01）"],
    ["E15", "改排课导致学生冲突", "TIME_CONFLICT", "trg_schedule_student_conflict"],
    ["E15a", "同班两条排课自身重叠", "TIME_CONFLICT", "trg_schedule_self_conflict"],
    ["E16", "权重和不为 100", "WEIGHT_SUM_INVALID", "延迟约束触发器 trg_grade_item_weight"],
    ["E17", "分数越界", "SCORE_OUT_OF_RANGE", "CHECK (score BETWEEN 0 AND 100)"],
    ["E18", "成绩项不属于该班", "GRADE_ITEM_MISMATCH", "trg_grade_item_match"],
    ["E19", "学生调教师接口", "PERMISSION_DENIED", "Django 角色权限"],
    ["E20", "教师访问非自己教学班", "PERMISSION_DENIED", "Django 对象级校验 teacher_id"],
    ["E21", "并发抢最后名额", "CLASS_FULL", "双行锁 + 容量检查"],
    ["E22", "停用账号登录", "ACCOUNT_INACTIVE", "account.is_active 登录检查"],
    ["E23", "成绩项重名", "VALIDATION_ERROR", "UNIQUE (teaching_class_id, name)"],
    ["E24", "删除已有成绩的成绩项", "VALIDATION_ERROR", "grade 外键 RESTRICT + 应用校验"],
  ];

  addTable(s, {
    x: 0.9,
    y: 1.42,
    w: 11.52,
    colW: [0.65, 3.15, 3.05, 4.67],
    rowH: 0.17,
    fontSize: 7.4,
    margin: 0.02,
    rows,
  });

  addText(
    s,
    "E15a 为同一教学班两条排课自身重叠；E21 为并发抢最后名额。",
    { x: 0.9, y: 5.95, w: 11.5, h: 0.25 },
    { size: 8.5, color: C.muted },
  );
  addFooter(s, "A3", "附录");
  addNotes(s, "附录是 25 条异常清单，按选课、排课、成绩、权限分组。每条都写明了数据库保障。");
}

// 附录 A4：14 表结构与关键约束
function slideAppendixTables(pptx) {
  const s = newSlide(pptx);
  addAppendixTitle(s, "附录：表结构与关键约束");

  addTable(s, {
    x: 0.9,
    y: 1.45,
    w: 11.52,
    colW: [1.95, 1.25, 4.3, 4.02],
    rowH: 0.3,
    fontSize: 8.3,
    rows: [
      ["表名", "中文", "关键字段", "关键约束"],
      ["department", "院系", "code, name", "UNIQUE code / name"],
      ["major", "专业", "code, name, department_id", "UNIQUE (department_id, name)"],
      ["student", "学生", "student_no, name, major_id, is_active", "UNIQUE student_no；CHECK gender / year"],
      ["teacher", "教师", "teacher_no, name, department_id, is_active", "UNIQUE teacher_no"],
      ["account", "账号", "username, role, student_id, teacher_id, is_staff", "CHECK 角色↔外键三态；admin ⇔ is_staff"],
      ["course", "课程", "code, name, credits, department_id", "UNIQUE code；CHECK 0 < credits <= 20"],
      ["semester", "学期", "academic_year, term, select_start/end, drop_deadline, is_current", "UNIQUE (year, term)；部分唯一 is_current"],
      ["classroom", "教室", "building, room_no, capacity", "UNIQUE (building, room_no)"],
      ["period", "节次", "period_no, start_time, end_time", "UNIQUE period_no；CHECK 1–12"],
      ["teaching_class", "教学班", "class_code, course_id, semester_id, teacher_id, capacity, status", "UNIQUE class_code；CHECK status"],
      ["class_schedule", "排课", "teaching_class_id, classroom_id, weekday, period_start/end, week_start/end", "EXCLUDE 教室冲突；CHECK 区间"],
      ["enrollment", "选课", "student_id, teaching_class_id, status, type, selected_at, dropped_at", "部分唯一 selected；CHECK status↔dropped_at"],
      ["grade_item", "成绩项", "teaching_class_id, name, weight, sort_order", "UNIQUE (class_id, name)；CHECK weight；延迟 100"],
      ["grade", "成绩", "enrollment_id, grade_item_id, score, updated_by_id", "UNIQUE (enrollment, item)；CHECK score 0–100"],
    ],
  });

  addText(
    s,
    "字段类型与完整约束见 docs/database.md；14 张表按组织人员、教学基础、选课成绩三组。",
    { x: 0.9, y: 6.05, w: 11.5, h: 0.3 },
    { size: 8.8, color: C.muted },
  );
  addFooter(s, "A4", "附录");
  addNotes(s, "附录是 14 张表的字段和关键约束。重点看 account 的角色一致性、semester 的当前学期唯一索引、enrollment 的在选唯一索引和 grade_item 的权重合计。");
}

// 附录 A5：关键 SQL
function slideAppendixKeySql(pptx) {
  const s = newSlide(pptx);
  addAppendixTitle(s, "附录：关键 SQL");

  addText(
    s,
    "选课：固定顺序加锁",
    { x: 0.9, y: 1.45, w: 5.55, h: 0.24 },
    { size: 9, color: C.accent, font: FONT.mono, fit: "none" },
  );
  addCodeBlock(s, {
    x: 0.9,
    y: 1.75,
    w: 5.55,
    h: 2.2,
    fontSize: 9.2,
    code: "SELECT * FROM teaching_class\n WHERE id = p_teaching_class_id\n FOR UPDATE;\n\nSELECT * FROM student\n WHERE id = p_student_id\n FOR UPDATE;",
  });

  addText(
    s,
    "成绩：延迟约束触发器",
    { x: 6.85, y: 1.45, w: 5.55, h: 0.24 },
    { size: 9, color: C.accent, font: FONT.mono, fit: "none" },
  );
  addCodeBlock(s, {
    x: 6.85,
    y: 1.75,
    w: 5.55,
    h: 2.2,
    fontSize: 9.2,
    code: "CREATE CONSTRAINT TRIGGER\n  trg_grade_item_weight\nAFTER INSERT OR UPDATE OR DELETE\n  ON grade_item\nDEFERRABLE INITIALLY DEFERRED\nFOR EACH ROW EXECUTE FUNCTION\n  fn_grade_item_weight_check();",
  });

  addText(
    s,
    "教室冲突：半开区间",
    { x: 0.9, y: 4.2, w: 11.5, h: 0.24 },
    { size: 9, color: C.accent, font: FONT.mono, fit: "none" },
  );
  addCodeBlock(s, {
    x: 0.9,
    y: 4.5,
    w: 11.52,
    h: 1.55,
    fontSize: 9.2,
    code: "EXCLUDE USING gist (\n  classroom_id WITH =,\n  weekday WITH =,\n  int4range(period_start::int, period_end::int + 1) WITH &&,\n  int4range(week_start::int, week_end::int + 1) WITH &&\n)",
  });

  addText(
    s,
    "选课和退课只通过函数写入；触发器在直接写表时兜底。",
    { x: 0.9, y: 6.2, w: 11.5, h: 0.3 },
    { size: 9.3, color: C.muted },
  );
  addFooter(s, "A5", "附录");
  addNotes(s, "附录是三个关键 SQL：选课函数的固定顺序双行锁、成绩项权重的延迟约束触发器、教室冲突的 EXCLUDE 约束。");
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const pptx = createDeck();
  slideCover(pptx);
  slideToc(pptx);
  slideOverview(pptx);
  slideSelect(pptx);
  slideConflict(pptx);
  slideGrades(pptx);
  slideExceptionsSelect(pptx);
  slideExceptionsOther(pptx);
  slideThanks(pptx);
  slideAppendixEr(pptx);
  slideAppendixSql(pptx);
  slideAppendixExceptions(pptx);
  slideAppendixTables(pptx);
  slideAppendixKeySql(pptx);

  const out = path.join(OUT_DIR, "course-selection-defense.pptx");
  await pptx.writeFile({ fileName: out });
  console.log(`Wrote ${out}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
