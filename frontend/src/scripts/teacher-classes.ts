import { ApiError, apiGet, buildQuery } from "../lib/api";
import { requireRole } from "../lib/auth";
import { courseCategoryLabel, courseColor } from "../lib/colors";
import { $, escapeHtml, showToast } from "../lib/dom";
import {
  formatCredits,
  periodRange,
  sectionNo,
  semesterName,
  statusLabel,
  statusTone,
  weekdayName,
} from "../lib/format";
import { loadMeta, semesterText } from "../lib/meta";
import { onPageInit } from "../lib/page-lifecycle";
import type { MetaSemester, PageResult, TeachingClass } from "../lib/types";

let container: HTMLElement | null = null;
let semesterSelect: HTMLSelectElement | null = null;
let summary: HTMLElement | null = null;

let requestSeq = 0;

function scheduleCell(item: TeachingClass): string {
  if (!item.schedule.length) return '<span class="muted">待排课</span>';
  const lines = item.schedule.slice(0, 2).map(
    (slot) =>
      `<div><b>${escapeHtml(weekdayName(slot.weekday))} ${escapeHtml(
        periodRange(slot.period_start, slot.period_end),
      )}</b> · ${escapeHtml(slot.classroom)}</div>`,
  );
  if (item.schedule.length > 2) {
    lines.push(`<div class="muted">另有 ${item.schedule.length - 2} 个时段</div>`);
  }
  return `<div class="teacher-schedule">${lines.join("")}</div>`;
}

function renderList(items: TeachingClass[]): void {
  if (!container) return;
  if (!items.length) {
    container.innerHTML =
      '<div class="empty-state"><strong>没有课程</strong><p>当前筛选下没有你主讲的课程。管理员可以在 Django Admin 中安排主讲教师。</p></div>';
    return;
  }

  const rows = items
    .map((item) => {
      const color = courseColor(item.course.code);
      const percent = item.capacity
        ? Math.min(100, Math.round((item.selected_count / item.capacity) * 100))
        : 0;
      return `
        <tr>
          <td>
            <div class="teacher-class-course" style="--c:${color}">
              <div class="course-code" style="color:${color}">${escapeHtml(item.course.code)}</div>
              <div class="course-name">${escapeHtml(item.course.name)}</div>
              <div class="muted" style="font-size:9.5px">${escapeHtml(
                courseCategoryLabel(item.course.code),
              )}</div>
            </div>
          </td>
          <td class="credit-cell">${escapeHtml(formatCredits(item.course.credits))}</td>
          <td class="mono" style="font-size:11px;color:var(--ink-soft)">${escapeHtml(
            sectionNo(item.class_code, item.section_no),
          )}</td>
          <td style="font-size:11px;color:var(--muted)">${escapeHtml(
            semesterName(item.semester),
          )}</td>
          <td>${scheduleCell(item)}</td>
          <td>
            <div class="mini-capacity">
              <div class="mini-capacity__text">${item.selected_count} / ${item.capacity}</div>
              <div class="mini-capacity__bar">
                <div class="mini-capacity__fill" style="width:${percent}%;--c:${color}"></div>
              </div>
            </div>
          </td>
          <td><span class="badge-soft badge-soft--${statusTone(item.status)}">${escapeHtml(
            statusLabel(item.status),
          )}</span></td>
          <td class="action-cell">
            <a class="btn-clay" href="/teacher/classes/${item.id}">管理</a>
          </td>
        </tr>`;
    })
    .join("");

  container.innerHTML = `
    <div class="table-wrap">
      <table class="table-app">
        <thead>
          <tr>
            <th>课程</th><th>学分</th><th>课序号</th><th>学期</th><th>上课时间</th><th>人数</th><th>状态</th><th></th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

async function fetchClasses(): Promise<void> {
  const seq = ++requestSeq;
  if (container) {
    container.setAttribute("aria-busy", "true");
    container.innerHTML =
      '<div class="paper-card skeleton" style="height:300px" aria-hidden="true"></div>';
  }

  try {
    const data = await apiGet<PageResult<TeachingClass>>(
      `/teacher/classes${buildQuery({
        semester_id: semesterSelect?.value || "",
        page_size: 100,
      })}`,
    );
    if (seq !== requestSeq) return;
    renderList(data.results);
    if (summary) summary.textContent = `${data.count} 个课序号`;
  } catch (error) {
    if (seq !== requestSeq) return;
    const message = error instanceof ApiError ? error.message : "课程加载失败，请稍后重试。";
    if (container) {
      container.innerHTML = `<div class="empty-state"><strong>课程加载失败</strong><p>${escapeHtml(
        message,
      )}</p></div>`;
    }
    if (summary) summary.textContent = "加载失败";
    showToast("课程加载失败", "error", error instanceof ApiError ? error.code : undefined);
  } finally {
    if (seq === requestSeq) container?.setAttribute("aria-busy", "false");
  }
}

async function init(): Promise<void> {
  try {
    requireRole("teacher");
  } catch {
    return;
  }

  container = $("#teacher-class-list");
  semesterSelect = $("#semester") as HTMLSelectElement | null;
  summary = $("#teacher-summary");
  requestSeq = 0;

  const meta = await loadMeta();
  const semesters: MetaSemester[] = meta.semesters;
  if (semesterSelect) {
    semesterSelect.innerHTML =
      '<option value="">全部学期</option>' +
      semesters
        .map(
          (semester) =>
            `<option value="${semester.id}">${escapeHtml(semesterText(semester))}</option>`,
        )
        .join("");
    semesterSelect.addEventListener("change", () => void fetchClasses());
  }

  await fetchClasses();
}

onPageInit("teacher-classes", "#teacher-class-list", init);
