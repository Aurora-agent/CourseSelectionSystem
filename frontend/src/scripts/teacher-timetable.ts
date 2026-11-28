import { ApiError, apiGet, buildQuery } from "../lib/api";
import { requireRole } from "../lib/auth";
import { $, escapeHtml, showToast } from "../lib/dom";
import { loadMeta, semesterText } from "../lib/meta";
import { onPageInit } from "../lib/page-lifecycle";
import { renderTimetable } from "../lib/timetable";
import type { MetaPeriod, MetaSemester, TimetableResponse } from "../lib/types";

let container: HTMLElement | null = null;
let semesterSelect: HTMLSelectElement | null = null;
let metaLabel: HTMLElement | null = null;

let semesters: MetaSemester[] = [];
let periods: MetaPeriod[] = [];
let requestedSemesterId = "";
let requestSeq = 0;

function readState(): void {
  requestedSemesterId =
    new URLSearchParams(window.location.search).get("semester_id") || "";
}

function selectedSemesterId(): string {
  return semesterSelect?.value || "";
}

function syncUrl(): void {
  const params = new URLSearchParams(window.location.search);
  params.delete("week");
  if (semesterSelect?.value) params.set("semester_id", semesterSelect.value);
  else params.delete("semester_id");
  const query = params.toString();
  history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
}

function updateMeta(semesterId: number | null, count: number): void {
  if (!metaLabel) return;
  const semester = semesters.find(
    (row) => String(row.id) === String(semesterId ?? selectedSemesterId()),
  );
  metaLabel.textContent = `${semester ? `${semesterText(semester)} · ` : ""}${count} 个时段`;
}

async function load(): Promise<void> {
  if (!container) return;
  const seq = ++requestSeq;
  syncUrl();
  container.setAttribute("aria-busy", "true");
  container.innerHTML =
    '<div class="tt-empty"><span class="spinner" aria-hidden="true"></span> 正在加载课表…</div>';

  try {
    const data = await apiGet<TimetableResponse>(
      `/teacher/timetable${buildQuery({ semester_id: selectedSemesterId() })}`,
    );
    if (seq !== requestSeq) return;
    renderTimetable(container, data.slots, {
      periods,
      showSectionNo: true,
      emptyText: "当前学期没有你的课程。可以切换学期。",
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

  container = $("#timetable");
  semesterSelect = $("#semester") as HTMLSelectElement | null;
  metaLabel = $("#timetable-meta");
  semesters = [];
  requestedSemesterId = "";
  requestSeq = 0;

  readState();
  const meta = await loadMeta();
  semesters = meta.semesters;
  periods = meta.periods;

  if (semesterSelect) {
    semesterSelect.innerHTML = semesters
      .map(
        (semester) =>
          `<option value="${semester.id}">${escapeHtml(semesterText(semester))}${
            semester.is_current ? " · 当前" : ""
          }</option>`,
      )
      .join("");
    const initial =
      semesters.find((semester) => String(semester.id) === requestedSemesterId) ||
      semesters.find((semester) => semester.is_current) ||
      semesters[0];
    if (initial) semesterSelect.value = String(initial.id);
    semesterSelect.addEventListener("change", () => {
      void load();
    });
  }

  await load();
}

onPageInit("teacher-timetable", "#timetable", init);
