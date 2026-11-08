import { ApiError, apiGet } from "../lib/api";
import { requireRole } from "../lib/auth";
import { $, showToast } from "../lib/dom";
import { loadMeta, semesterText } from "../lib/meta";
import { renderTimetable, weekOptions } from "../lib/timetable";
import type { MetaSemester, TimetableResponse } from "../lib/types";

const container = $("#timetable");
const weekSelect = $("#week-select") as HTMLSelectElement | null;
const prevButton = $("#prev-week") as HTMLButtonElement | null;
const nextButton = $("#next-week") as HTMLButtonElement | null;
const metaLabel = $("#timetable-meta");
const printButton = $("#print-timetable") as HTMLButtonElement | null;

let week = 1;
let requestSeq = 0;
let semesters: MetaSemester[] = [];

function clampWeek(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(20, Math.max(1, Math.trunc(value)));
}

function readWeek(): void {
  const raw = new URLSearchParams(window.location.search).get("week");
  week = clampWeek(Number.parseInt(raw || "1", 10));
}

function syncUrl(): void {
  const params = new URLSearchParams(window.location.search);
  params.set("week", String(week));
  history.replaceState(null, "", `?${params.toString()}`);
}

function updateWeekControls(): void {
  if (weekSelect) weekSelect.value = String(week);
  if (prevButton) prevButton.disabled = week <= 1;
  if (nextButton) nextButton.disabled = week >= 20;
}

function updateMetaLabel(semesterId: number | null, count: number): void {
  if (!metaLabel) return;
  const semester = semesters.find((row) => row.id === semesterId);
  const semesterPart = semester ? semesterText(semester) : "";
  metaLabel.textContent = `${semesterPart ? `${semesterPart} · ` : ""}第 ${week} 周 · ${count} 个时段`;
}

async function load(): Promise<void> {
  if (!container) return;
  const seq = ++requestSeq;
  updateWeekControls();
  syncUrl();
  container.setAttribute("aria-busy", "true");
  container.innerHTML =
    '<div class="tt-empty"><span class="spinner" aria-hidden="true"></span> 正在加载课表…</div>';

  try {
    const data = await apiGet<TimetableResponse>(
      `/student/timetable?week=${encodeURIComponent(String(week))}`,
    );
    if (seq !== requestSeq) return;
    renderTimetable(container, data.slots, {
      showTeacher: true,
      emptyText: `第 ${week} 周还没有课程。可以切换周次，或先去教学班检索选课。`,
    });
    updateMetaLabel(data.semester_id, data.slots.length);
  } catch (error) {
    if (seq !== requestSeq) return;
    const message = error instanceof ApiError ? error.message : "课表加载失败，请稍后重试。";
    container.innerHTML = `<div class="tt-empty">${message}</div>`;
    if (metaLabel) metaLabel.textContent = "加载失败";
    showToast("课表加载失败", "error", error instanceof ApiError ? error.code : undefined);
  } finally {
    if (seq === requestSeq) container.setAttribute("aria-busy", "false");
  }
}

async function init(): Promise<void> {
  try {
    requireRole("student");
  } catch {
    return;
  }

  readWeek();
  const meta = await loadMeta();
  semesters = meta.semesters;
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
