import { ApiError, apiGet, buildQuery } from "../lib/api";
import { requireRole } from "../lib/auth";
import { courseCategoryLabel, courseColor } from "../lib/colors";
import { $, escapeHtml, showToast } from "../lib/dom";
import {
  enrollmentTypeLabel,
  formatCredits,
  formatScore,
  sectionNo,
  semesterName,
} from "../lib/format";
import { loadMeta, semesterText } from "../lib/meta";
import { onPageInit } from "../lib/page-lifecycle";
import type { MetaSemester, StudentEnrollmentGrade, StudentGradeGroup } from "../lib/types";

let container: HTMLElement | null = null;
let semesterSelect: HTMLSelectElement | null = null;
let summary: HTMLElement | null = null;
let printButton: HTMLButtonElement | null = null;

let semesters: MetaSemester[] = [];
let requestSeq = 0;

function renderLoading(): void {
  if (!container) return;
  container.innerHTML = `
    <div class="paper-card skeleton" style="height:180px;margin-bottom:14px" aria-hidden="true"></div>
    <div class="paper-card skeleton" style="height:180px" aria-hidden="true"></div>`;
}

function renderEnrollment(item: StudentEnrollmentGrade): string {
  const color = courseColor(item.course.code);
  const graded = Boolean(item.graded);
  const totalClass = graded ? (item.is_pass ? "" : " is-fail") : " is-missing";
  const totalText = graded ? formatScore(item.total_score) : "未生成";
  const passBadge = !graded
    ? '<span class="badge-soft badge-soft--neutral">待录分</span>'
    : item.is_pass
      ? '<span class="badge-soft badge-soft--success">及格</span>'
      : '<span class="badge-soft badge-soft--danger">不及格</span>';
  const retakeBadge =
    item.type === "retake"
      ? '<span class="badge-soft badge-soft--info">重修</span>'
      : "";

  const rows = item.items.length
    ? item.items
        .map(
          (row) => `
            <tr>
              <td>${escapeHtml(row.name)}</td>
              <td class="num">${escapeHtml(String(row.weight))}%</td>
              <td class="num">${
                row.score === null || row.score === undefined
                  ? '<span class="missing">未录入</span>'
                  : escapeHtml(formatScore(row.score))
              }</td>
            </tr>`,
        )
        .join("")
    : '<tr><td colspan="3"><span class="missing">教师尚未配置成绩项</span></td></tr>';

  return `
    <article class="grade-card" style="--c:${color}">
      <div class="grade-card__head">
        <div class="grade-card__course">
          <div class="course-code">${escapeHtml(item.course.code)}</div>
          <div class="course-name">${escapeHtml(item.course.name)}</div>
          <div class="grade-card__meta">
            <span>课序号 ${escapeHtml(sectionNo(item.class_code))}</span>
            <span>·</span>
            <span>${escapeHtml(item.teacher_name || "未安排教师")}</span>
            <span>·</span>
            <span>${escapeHtml(courseCategoryLabel(item.course.code))}</span>
            <span>·</span>
            <span>${escapeHtml(formatCredits(item.course.credits))} 学分</span>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:4px;align-items:flex-end">
          ${passBadge}
          ${retakeBadge}
        </div>
      </div>

      <table class="grade-items" aria-label="${escapeHtml(item.course.name)}成绩项">
        <thead>
          <tr><th>成绩项</th><th class="num">权重</th><th class="num">分数</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>

      <div class="grade-total">
        <div>
          <div class="grade-total__label">Total score</div>
          <div class="grade-total__value${totalClass}">${escapeHtml(totalText)}</div>
        </div>
        <div class="grade-total__side">
          <span class="mono" style="color:var(--muted-2);font-size:10px">${escapeHtml(
            enrollmentTypeLabel(item.type),
          )}</span>
        </div>
      </div>

      ${
        graded
          ? ""
          : '<div class="grade-note">存在未录入的分项，总评和是否及格暂不生成。</div>'
      }
    </article>`;
}

function renderGroups(groups: StudentGradeGroup[]): void {
  if (!container) return;
  if (!groups.length) {
    container.innerHTML =
      '<div class="empty-state"><strong>还没有成绩记录</strong><p>选课并完成成绩录入后，成绩会按学期出现在这里。</p></div>';
    return;
  }

  container.innerHTML = groups
    .map((group) => {
      const rows = group.enrollments.map(renderEnrollment).join("");
      return `
        <section class="grade-semester">
          <div class="grade-semester__head">
            <h2>${escapeHtml(semesterName(group.semester))}</h2>
            <span>${group.enrollments.length} 门课程</span>
          </div>
          <div class="grade-list">${rows}</div>
        </section>`;
    })
    .join("");
}

function updateSummary(groups: StudentGradeGroup[]): void {
  if (!summary) return;
  const courses = groups.reduce((sum, group) => sum + group.enrollments.length, 0);
  const graded = groups.reduce(
    (sum, group) => sum + group.enrollments.filter((item) => item.graded).length,
    0,
  );
  summary.textContent = `${groups.length} 个学期 · ${courses} 门课程 · ${graded} 门已出总评`;
}

async function fetchGrades(): Promise<void> {
  const seq = ++requestSeq;
  renderLoading();
  container?.setAttribute("aria-busy", "true");

  try {
    const semesterId = semesterSelect?.value || "";
    const groups = await apiGet<StudentGradeGroup[]>(
      `/student/grades${buildQuery({ semester_id: semesterId })}`,
    );
    if (seq !== requestSeq) return;
    renderGroups(groups);
    updateSummary(groups);
  } catch (error) {
    if (seq !== requestSeq) return;
    const message = error instanceof ApiError ? error.message : "成绩加载失败，请稍后重试。";
    if (container) {
      container.innerHTML = `<div class="empty-state"><strong>成绩加载失败</strong><p>${escapeHtml(
        message,
      )}</p></div>`;
    }
    if (summary) summary.textContent = "加载失败";
    showToast("成绩加载失败", "error", error instanceof ApiError ? error.code : undefined);
  } finally {
    if (seq === requestSeq) container?.setAttribute("aria-busy", "false");
  }
}

async function init(): Promise<void> {
  try {
    requireRole("student");
  } catch {
    return;
  }

  container = $("#grades-container");
  semesterSelect = $("#semester") as HTMLSelectElement | null;
  summary = $("#grades-summary");
  printButton = $("#print-grades") as HTMLButtonElement | null;
  semesters = [];
  requestSeq = 0;

  const meta = await loadMeta();
  semesters = meta.semesters;

  const urlSemester = new URLSearchParams(window.location.search).get("semester_id") || "";
  const select = semesterSelect;
  if (select) {
    select.innerHTML =
      '<option value="">全部学期</option>' +
      semesters
        .map(
          (semester) =>
            `<option value="${semester.id}">${escapeHtml(semesterText(semester))}</option>`,
        )
        .join("");
    if (urlSemester && semesters.some((semester) => String(semester.id) === urlSemester)) {
      select.value = urlSemester;
    }

    select.addEventListener("change", () => {
      const params = new URLSearchParams(window.location.search);
      if (select.value) params.set("semester_id", select.value);
      else params.delete("semester_id");
      const query = params.toString();
      history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
      void fetchGrades();
    });
  }

  printButton?.addEventListener("click", () => window.print());
  await fetchGrades();
}

onPageInit("student-grades", "#grades-container", init);
