import { courseColor } from "./colors";
import { escapeHtml } from "./dom";
import { periodRange, sectionNo, weekdayName, weeksRange } from "./format";
import type { MetaPeriod, TimetableSlot } from "./types";

const DAYS = [1, 2, 3, 4, 5];

const DEFAULT_PERIOD_TIMES: Record<number, string> = {
  1: "08:00",
  2: "08:55",
  3: "10:00",
  4: "10:55",
  5: "14:00",
  6: "14:55",
  7: "16:00",
  8: "16:55",
  9: "19:00",
  10: "19:55",
  11: "20:50",
  12: "21:45",
};

export interface TimetableOptions {
  periods?: MetaPeriod[];
  showTeacher?: boolean;
  showSectionNo?: boolean;
  emptyText?: string;
}

function periodTimeMap(periods?: MetaPeriod[]): Map<number, string> {
  const map = new Map<number, string>();
  for (const period of periods || []) {
    map.set(period.period_no, period.start_time);
  }
  return map;
}

export function renderTimetable(
  container: HTMLElement,
  slots: TimetableSlot[],
  options: TimetableOptions = {},
): void {
  if (!slots.length) {
    container.innerHTML = `<div class="tt-empty">${escapeHtml(
      options.emptyText || "这一周还没有课程，切换周次或先去选课。",
    )}</div>`;
    return;
  }

  const times = periodTimeMap(options.periods);
  const parts: string[] = [];
  parts.push('<div class="tt-scroll"><div class="tt-grid" role="table" aria-label="课程表">');
  parts.push('<div class="tt-corner" aria-hidden="true">节次</div>');

  for (const day of DAYS) {
    parts.push(
      `<div class="tt-day" role="columnheader" style="grid-column:${day + 1};grid-row:1">${weekdayName(day)}</div>`,
    );
  }

  for (let period = 1; period <= 12; period += 1) {
    const time = times.get(period) || DEFAULT_PERIOD_TIMES[period] || "";
    parts.push(
      `<div class="tt-period" aria-hidden="true" style="grid-column:1;grid-row:${period + 1}">` +
        `<b>${String(period).padStart(2, "0")}</b><span>${escapeHtml(time)}</span></div>`,
    );
  }

  for (let period = 1; period <= 12; period += 1) {
    for (const day of DAYS) {
      parts.push(
        `<div class="tt-cell" aria-hidden="true" style="grid-column:${day + 1};grid-row:${period + 1}"></div>`,
      );
    }
  }

  for (const slot of slots) {
    const weekday = Number(slot.weekday);
    const start = Math.max(1, Math.min(12, Number(slot.period_start)));
    const end = Math.max(start, Math.min(12, Number(slot.period_end)));
    if (!DAYS.includes(weekday)) continue;

    const span = end - start + 1;
    const color = courseColor(slot.course_code);
    const metaParts = [
      options.showTeacher ? slot.teacher_name : null,
      slot.classroom,
      options.showSectionNo ? `课序号 ${sectionNo(slot.class_code)}` : null,
    ].filter(Boolean);
    const meta = metaParts.join(" · ");
    const time = `${weekdayName(weekday)} ${periodRange(start, end)} · ${weeksRange(
      Number(slot.week_start),
      Number(slot.week_end),
    )}`;

    parts.push(
      `<div class="tt-card" role="cell" tabindex="0" style="grid-column:${weekday + 1};` +
        `grid-row:${start + 1} / span ${span};--c:${color}" ` +
        `title="${escapeHtml(`${slot.course_name} ${time} ${slot.classroom}`)}">` +
        `<div class="tt-card__code">${escapeHtml(slot.course_code)}</div>` +
        `<div class="tt-card__name">${escapeHtml(slot.course_name)}</div>` +
        `<div class="tt-card__meta">${escapeHtml(meta)}</div>` +
        `<div class="tt-card__time">${escapeHtml(time)}</div>` +
        `</div>`,
    );
  }

  parts.push("</div></div>");

  const courses = new Map<string, string>();
  for (const slot of slots) {
    if (!courses.has(slot.course_code)) courses.set(slot.course_code, slot.course_name);
  }
  if (courses.size) {
    parts.push('<div class="tt-legend">');
    for (const [code, name] of courses) {
      parts.push(
        `<span class="tt-legend__item"><i class="tt-legend__dot" style="--c:${courseColor(
          code,
        )}"></i>${escapeHtml(code)} ${escapeHtml(name)}</span>`,
      );
    }
    parts.push("</div>");
  }

  container.innerHTML = parts.join("");
}

export function weekOptions(select: HTMLSelectElement, current: number): void {
  select.innerHTML = "";
  for (let week = 1; week <= 20; week += 1) {
    const option = document.createElement("option");
    option.value = String(week);
    option.textContent = `第 ${week} 周`;
    option.selected = week === current;
    select.appendChild(option);
  }
}
