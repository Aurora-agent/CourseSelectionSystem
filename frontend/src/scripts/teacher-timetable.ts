import { ApiError, apiGet } from "../lib/api";
import { requireRole } from "../lib/auth";
import { $, escapeHtml, showToast } from "../lib/dom";
import { loadMeta, semesterText } from "../lib/meta";
import { renderTimetable, weekOptions } from "../lib/timetable";
import type { MetaSemester, TimetableResponse } from "../lib/types";

const container = $("#timetable");
const semesterSelect = $("#semester") as HTMLSelectElement | null;
const weekSelect = $("#week-select") as HTMLSelectElement | null;
const prevButton = $("#prev-week") as HTMLButtonElement | null;
const nextButton = $("#next-week") as HTMLButtonElement | null;
const metaLabel = $("#timetable-meta");
const printButton = $("#print-timetable") as HTMLButtonElement | null;

let week = 1;
let semesters: MetaSemester[] = [];
let requestSeq = 0;

function clampWeek(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(20, Math.max(1, Math.trunc(value)));
}

function readState(): void {
  const params = new URLSearchParams(window.location.search);
  week = clampWeek(Number.parseInt(params.get("week") || "1", 10));
}

function currentSemesterId(): string {
  if (semesterSelect?.value) return semesterSelect.value;
  const current = semesters.find((semester) => semester.is_current);
  return current ? String(current.id) : "";
}

function syncUrl(): void {
  const params = new URLSearchParams();
  if (semesterSelect?.value) params.set("semester_id", semesterSelect.value);
  params.set("week", String(week));
  history.replaceState(null, "", `?${params.toString()}`);
}

function updateControls(): void {
  if (weekSelect) weekSelect.value = String(week);
  if (prevButton) prevButton.disabled = week <= 1;
  if (nextButton) nextButton.disabled = week >= 20;
}

function updateMeta(semesterId: number | null, count: number): void {
  if (!metaLabel) return;
  const semester =
    semesters.find((row) => String(row.id) === String(semesterId ?? currentSemesterId())) ||
    semesters.find((row) => row.is_current);
  metaLabel.textContent = `${semester ? `${semesterText(semester)} · ` : ""}第 ${week} 周 · ${count} 个时段`;
}

async function load(): Promise<void> {
  if (!container) return;
  const seq = ++requestSeq;
  updateControls();
  syncUrl();
  container.setAttribute("aria-busy", "true");
  container.innerHTML =
    '<div class="tt-empty"><span class="spinner" aria-hidden="true"></span> 正在加载课表…</div>';

  try {
    const semesterId = currentSemesterId();
    const data = await apiGet<TimetableResponse>(
      `/teacher/timetable?semester_id=${encodeURIComponent(semesterId)}&week=${encodeURIComponent(
        String(week),
      )}`,
    );
    if (seq !== requestSeq) return;
    renderTimetable(container, data.slots, {
      showTeacher: false,
      showClassCode: true,
      emptyText: `第 ${week} 周没有你的课程。可以切换学期或周次。`,
    });
    updateMeta(data.semester_id, data.slots.length);
  } catch (error) {
    if (seq !== requestSeq) return;
    const message = error instanceof ApiError ? error.message : "课表加载失败，请稍后重试。";
    container.innerHTML = `<div class="tt-empty">${escapeHtml(message)}</div>`;
    if (metaLabel) metaLabel.textContent = "加载失败";
    showToast("课表加载失败", "error", error instanceof ApiError ? error.code : undefined);
  } finally {
    if (seq === requestSeq) container.setAttribute("aria-busy", "false");
  }
}

async function init(): Promise<void> {
  try {
    requireRole("teacher");
  } catch {
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const meta = await loadMeta();
  semesters = meta.semesters;
  readState();

  if (semesterSelect) {
    semesterSelect.innerHTML = semesters
      .map(
        (semester) =>
          `<option value="${semester.id}">${escapeHtml(semesterText(semester))}${
            semester.is_current ? " · 当前" : ""
          }</option>`,
      )
      .join("");
    const requested = params.get("semester_id");
    const initial =
      semesters.find((semester) => String(semester.id) === requested) ||
      semesters.find((semester) => semester.is_current) ||
      semesters[0];
    if (initial) semesterSelect.value = String(initial.id);
    semesterSelect.addEventListener("change", () => {
      void load();
    });
  }

  if (weekSelect) {
    weekOptions(weekSelect, week);
    weekSelect.addEventListener("change", () => {
      week = clampWeek(Number.parseInt(weekSelect.value, 10));
      void load();
    });
  }

  prevButton?.addEventListener("click", () => {
    week = clampWeek(week - 1);
    void load();
  });
  nextButton?.addEventListener("click", () => {
    week = clampWeek(week + 1);
    void load();
  });
  printButton?.addEventListener("click", () => window.print());

  await load();
}

void init();
