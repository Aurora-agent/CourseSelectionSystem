import { ApiError, apiGet, apiPost, buildQuery } from "../lib/api";
import { requireRole } from "../lib/auth";
import { courseCategoryLabel, courseColor } from "../lib/colors";
import {
  $,
  confirmDialog,
  debounce,
  escapeHtml,
  setButtonLoading,
  showToast,
} from "../lib/dom";
import {
  formatCredits,
  periodRange,
  sectionNo,
  selectionStatus,
  selectionWindow,
  semesterName,
  statusLabel,
  statusTone,
  weekdayName,
  weeksRange,
} from "../lib/format";
import { loadMeta, semesterText } from "../lib/meta";
import { onPageInit } from "../lib/page-lifecycle";
import type { Meta, PageResult, TeachingClass } from "../lib/types";

const PAGE_SIZE = 15;

let form: HTMLFormElement | null = null;
let keywordInput: HTMLInputElement | null = null;
let departmentSelect: HTMLSelectElement | null = null;
let weekdaySelect: HTMLSelectElement | null = null;
let periodSelect: HTMLSelectElement | null = null;
let onlyAvailable: HTMLInputElement | null = null;
let list: HTMLElement | null = null;
let summary: HTMLElement | null = null;
let pager: HTMLElement | null = null;

let page = 1;
let total = 0;
let items: TeachingClass[] = [];
let requestSeq = 0;

function setBusy(busy: boolean): void {
  list?.setAttribute("aria-busy", busy ? "true" : "false");
}

function filtersFromForm(): Record<string, string | number | boolean> {
  return {
    keyword: keywordInput?.value.trim() || "",
    department_id: departmentSelect?.value || "",
    weekday: weekdaySelect?.value || "",
    period: periodSelect?.value || "",
    only_available: onlyAvailable?.checked ? "true" : "",
  };
}

function readUrl(): void {
  const params = new URLSearchParams(window.location.search);
  if (keywordInput) keywordInput.value = params.get("keyword") || "";
  if (departmentSelect) departmentSelect.value = params.get("department_id") || "";
  if (weekdaySelect) weekdaySelect.value = params.get("weekday") || "";
  if (periodSelect) periodSelect.value = params.get("period") || "";
  if (onlyAvailable) onlyAvailable.checked = params.get("only_available") === "true";
  page = Math.max(1, Number.parseInt(params.get("page") || "1", 10) || 1);
}

function syncUrl(): void {
  const params = new URLSearchParams();
  const filters = filtersFromForm();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, String(value));
  }
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
}

function renderLoading(): void {
  if (!list) return;
  list.innerHTML =
    '<div class="skeleton" style="height:260px;margin:16px" aria-hidden="true"></div>';
}

function renderEmpty(message: string): void {
  if (!list) return;
  list.innerHTML = `<div class="empty-state" style="margin:16px"><strong>没有找到课程</strong><p>${escapeHtml(
    message,
  )}</p></div>`;
}

function renderTermBanner(meta: Meta): void {
  const semester =
    meta.semesters.find((row) => row.is_current) || meta.semesters[0] || null;
  const title = $("#term-title");
  const metaNode = $("#term-meta");
  const badge = $("#term-status");

  if (!semester) {
    if (title) title.textContent = "未设置当前学期";
    if (metaNode) metaNode.textContent = "";
    return;
  }

  if (title) title.textContent = `${semesterText(semester)}学期`;
  if (metaNode) {
    const windowText = selectionWindow(semester);
    metaNode.textContent = windowText ? `选课时间：${windowText}` : "";
  }
  if (badge) {
    const status = selectionStatus(semester);
    badge.textContent = status.label;
    badge.className = `badge-soft badge-soft--${status.tone}`;
  }
}

function scheduleCell(item: TeachingClass): string {
  if (!item.schedule.length) return '<span class="muted">待排课</span>';
  const rows = item.schedule.slice(0, 2).map(
    (slot) =>
      `<div class="course-time"><b>${escapeHtml(weekdayName(slot.weekday))} ${escapeHtml(
        periodRange(slot.period_start, slot.period_end),
      )}</b><span>${escapeHtml(weeksRange(slot.week_start, slot.week_end))}</span></div>`,
  );
  if (item.schedule.length > 2) {
    rows.push(`<div class="course-time muted">另有 ${item.schedule.length - 2} 个时段</div>`);
  }
  return `<div class="course-time-list">${rows.join("")}</div>`;
}

function roomCell(item: TeachingClass): string {
  if (!item.schedule.length) return "—";
  const rooms = Array.from(new Set(item.schedule.map((slot) => slot.classroom)));
  return escapeHtml(rooms.join(" / "));
}

function renderRow(item: TeachingClass): string {
  const color = courseColor(item.course.code);
  const percent = item.capacity
    ? Math.min(100, Math.round((item.selected_count / item.capacity) * 100))
    : 0;
  const full = item.remaining <= 0;
  const selected = Boolean(item.selected);
  const section = sectionNo(item.class_code, item.section_no);

  let badge = `<span class="badge-soft badge-soft--${statusTone(item.status)}">${escapeHtml(
    statusLabel(item.status),
  )}</span>`;
  if (selected) {
    badge = '<span class="badge-soft badge-soft--success">已选</span>';
  } else if (full && item.status === "open") {
    badge = '<span class="badge-soft badge-soft--danger">已满</span>';
  }

  const selectDisabled = selected || full || item.status !== "open";
  const selectLabel = selected ? "已选" : full ? "已满" : item.status !== "open" ? "不可选" : "选课";

  return `
    <tr class="course-row${selected ? " is-selected" : ""}" data-id="${item.id}" style="--c:${color}">
      <td class="course-code-cell">${escapeHtml(item.course.code)}</td>
      <td>
        <div class="course-name-cell">
          <i class="course-dot" aria-hidden="true"></i>
          <span><b>${escapeHtml(item.course.name)}</b><small>${escapeHtml(courseCategoryLabel(item.course.code))}</small></span>
        </div>
      </td>
      <td class="credit-cell">${escapeHtml(formatCredits(item.course.credits))}</td>
      <td class="section-cell">${escapeHtml(section)}</td>
      <td>${escapeHtml(item.teacher_name || "未安排")}</td>
      <td>${scheduleCell(item)}</td>
      <td class="room-cell">${roomCell(item)}</td>
      <td>
        <div class="course-capacity">
          <span>${item.selected_count} / ${item.capacity}</span>
          <div class="course-capacity__bar">
            <div class="course-capacity__fill${full ? " is-full" : ""}" style="width:${percent}%"></div>
          </div>
        </div>
      </td>
      <td>${badge}</td>
      <td class="action-cell">
        ${
          selected
            ? `<button class="btn-ghost btn-soft-danger btn-xs" type="button" data-action="drop" data-id="${item.id}">退课</button>`
            : `<button class="btn-clay btn-xs" type="button" data-action="select" data-id="${item.id}" ${
                selectDisabled ? "disabled" : ""
              }>${selectLabel}</button>`
        }
        <button class="link-btn" type="button" data-action="detail" data-id="${item.id}">详情</button>
      </td>
    </tr>`;
}

function renderList(): void {
  if (!list) return;
  if (!items.length) {
    renderEmpty("试试放宽筛选条件，或确认当前学期已经开放选课。");
    return;
  }

  list.innerHTML = `
    <table class="table-app course-table">
      <thead>
        <tr>
          <th>课程号</th>
          <th>课程名</th>
          <th>学分</th>
          <th>课序号</th>
          <th>教师</th>
          <th>上课时间</th>
          <th>地点</th>
          <th>选课人数</th>
          <th>状态</th>
          <th></th>
        </tr>
      </thead>
      <tbody>${items.map(renderRow).join("")}</tbody>
    </table>`;
}

function renderSummary(): void {
  if (!summary) return;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  summary.innerHTML = `<span>共 <b>${total}</b> 个课序号 · 第 <b>${Math.min(
    page,
    pages,
  )}</b> / <b>${pages}</b> 页</span>`;
}

function renderPager(): void {
  if (!pager) return;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (pages <= 1) {
    pager.innerHTML = "";
    return;
  }

  const start = Math.max(1, Math.min(page - 2, pages - 4));
  const end = Math.min(pages, start + 4);
  const buttons: string[] = [];

  buttons.push(
    `<button class="pager-page" type="button" data-page="${page - 1}" ${
      page <= 1 ? "disabled" : ""
    } aria-label="上一页">‹</button>`,
  );
  for (let index = start; index <= end; index += 1) {
    buttons.push(
      `<button class="pager-page${index === page ? " is-active" : ""}" type="button" data-page="${index}" ${
        index === page ? 'aria-current="page"' : ""
      }>${index}</button>`,
    );
  }
  buttons.push(
    `<button class="pager-page" type="button" data-page="${page + 1}" ${
      page >= pages ? "disabled" : ""
    } aria-label="下一页">›</button>`,
  );

  pager.innerHTML = `
    <span>每页 ${PAGE_SIZE} 条</span>
    <div class="pager-controls">${buttons.join("")}</div>`;
}

async function fetchClasses(): Promise<void> {
  const seq = ++requestSeq;
  setBusy(true);
  renderLoading();
  syncUrl();

  try {
    const data = await apiGet<PageResult<TeachingClass>>(
      `/student/classes${buildQuery({
        ...filtersFromForm(),
        page,
        page_size: PAGE_SIZE,
      })}`,
    );
    if (seq !== requestSeq) return;
    items = data.results;
    total = data.count;
    renderList();
    renderSummary();
    renderPager();
  } catch (error) {
    if (seq !== requestSeq) return;
    const message = error instanceof ApiError ? error.message : "课程加载失败，请稍后重试。";
    renderEmpty(message);
    if (summary) summary.textContent = "加载失败";
    if (pager) pager.innerHTML = "";
    showToast("课程加载失败", "error", error instanceof ApiError ? error.code : undefined);
  } finally {
    if (seq === requestSeq) setBusy(false);
  }
}

async function selectClass(id: number, button: HTMLButtonElement): Promise<void> {
  setButtonLoading(button, true, "选课中…");
  try {
    await apiPost(`/student/classes/${id}/select`);
    const item = items.find((row) => row.id === id);
    if (item) {
      item.selected = true;
      item.selected_count += 1;
      item.remaining = Math.max(0, item.remaining - 1);
    }
    showToast("选课成功", "success");
    renderList();
  } catch (error) {
    const message = error instanceof ApiError ? error.message : "选课失败，请稍后重试。";
    const detail = error instanceof ApiError ? error.detail : undefined;
    showToast(message, "error", detail || (error instanceof ApiError ? error.code : undefined));
    await fetchClasses();
  } finally {
    setButtonLoading(button, false);
  }
}

async function dropClass(id: number, button: HTMLButtonElement): Promise<void> {
  const item = items.find((row) => row.id === id);
  const section = item ? sectionNo(item.class_code, item.section_no) : "";
  const confirmed = await confirmDialog({
    title: "确认退课？",
    message: `将退出「${item?.course.name || "该课程"}」课序号 ${section}。退课记录会保留，可以重新选，但必须在退课截止时间之前。`,
    confirmText: "确认退课",
    cancelText: "再想想",
    danger: true,
  });
  if (!confirmed) return;

  setButtonLoading(button, true, "退课中…");
  try {
    await apiPost(`/student/classes/${id}/drop`);
    if (item) {
      item.selected = false;
      item.selected_count = Math.max(0, item.selected_count - 1);
      item.remaining += 1;
    }
    showToast("已退课", "success");
    renderList();
  } catch (error) {
    const message = error instanceof ApiError ? error.message : "退课失败，请稍后重试。";
    showToast(message, "error", error instanceof ApiError ? error.detail : undefined);
  } finally {
    setButtonLoading(button, false);
  }
}

function openDetailDialog(item: TeachingClass): void {
  const dialog = document.createElement("dialog");
  dialog.className = "app-dialog";
  const section = sectionNo(item.class_code, item.section_no);

  const schedule = item.schedule.length
    ? item.schedule
        .map((slot) =>
          escapeHtml(
            `${weekdayName(slot.weekday)} ${periodRange(slot.period_start, slot.period_end)} · ${weeksRange(
              slot.week_start,
              slot.week_end,
            )} · ${slot.classroom}`,
          ),
        )
        .join("<br>")
    : "待排课";

  dialog.innerHTML = `
    <div class="dialog-inner">
      <div class="kicker">课程号 ${escapeHtml(item.course.code)} · 课序号 ${escapeHtml(section)}</div>
      <h2 class="dialog-title">${escapeHtml(item.course.name)}</h2>
      <p class="dialog-text">${escapeHtml(semesterName(item.semester))} · ${escapeHtml(
        item.teacher?.name || item.teacher_name || "未安排教师",
      )}${item.teacher?.title ? ` · ${escapeHtml(item.teacher.title)}` : ""}</p>

      <div class="detail-grid">
        <dl class="detail-item"><dt>课程号</dt><dd class="mono">${escapeHtml(item.course.code)}</dd></dl>
        <dl class="detail-item"><dt>课序号</dt><dd class="mono">${escapeHtml(section)}</dd></dl>
        <dl class="detail-item"><dt>选课人数</dt><dd>${item.selected_count} / ${item.capacity}（余量 ${item.remaining}）</dd></dl>
        <dl class="detail-item"><dt>学分</dt><dd>${escapeHtml(formatCredits(item.course.credits))}</dd></dl>
        <dl class="detail-item" style="grid-column:1/-1"><dt>上课时间</dt><dd>${schedule}</dd></dl>
        <dl class="detail-item"><dt>状态</dt><dd>${escapeHtml(statusLabel(item.status))}${
          item.selected ? " · 已选" : ""
        }</dd></dl>
      </div>

      <p class="detail-description">${escapeHtml(
        item.description || "这门课程暂时没有填写简介。",
      )}</p>

      <div class="dialog-actions">
        <button class="btn-ghost" type="button" data-close>关闭</button>
      </div>
    </div>`;

  document.body.appendChild(dialog);
  const close = () => {
    dialog.close();
    dialog.remove();
  };
  dialog.querySelector("[data-close]")?.addEventListener("click", close);
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) close();
  });
  dialog.showModal();
}

async function showDetail(id: number): Promise<void> {
  const local = items.find((row) => row.id === id);
  if (!local) return;
  try {
    const detail = await apiGet<TeachingClass>(`/student/classes/${id}`);
    openDetailDialog(detail);
  } catch (error) {
    const message = error instanceof ApiError ? error.message : "详情加载失败。";
    showToast(message, "error", error instanceof ApiError ? error.code : undefined);
  }
}

function bindEvents(): void {
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    page = 1;
    void fetchClasses();
  });

  form?.addEventListener("reset", () => {
    window.setTimeout(() => {
      page = 1;
      void fetchClasses();
    }, 0);
  });

  keywordInput?.addEventListener(
    "input",
    debounce(() => {
      page = 1;
      void fetchClasses();
    }, 380),
  );

  for (const control of [departmentSelect, weekdaySelect, periodSelect, onlyAvailable]) {
    control?.addEventListener("change", () => {
      page = 1;
      void fetchClasses();
    });
  }

  list?.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-action]");
    if (!button) return;
    const id = Number(button.dataset.id);
    if (!Number.isFinite(id)) return;

    if (button.dataset.action === "select") {
      void selectClass(id, button);
    } else if (button.dataset.action === "drop") {
      void dropClass(id, button);
    } else if (button.dataset.action === "detail") {
      void showDetail(id);
    }
  });

  pager?.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-page]");
    if (!button || button.disabled) return;
    const next = Number(button.dataset.page);
    if (!Number.isFinite(next) || next < 1) return;
    page = next;
    void fetchClasses();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

function populateMeta(meta: Meta): void {
  if (!departmentSelect) return;
  const current = departmentSelect.value;
  departmentSelect.innerHTML =
    '<option value="">全部学院</option>' +
    meta.departments
      .map(
        (department) =>
          `<option value="${department.id}">${escapeHtml(department.name)}</option>`,
      )
      .join("");
  if (current && meta.departments.some((department) => String(department.id) === current)) {
    departmentSelect.value = current;
  }
}

async function init(): Promise<void> {
  try {
    requireRole("student");
  } catch {
    return;
  }

  form = $("#filter-form") as HTMLFormElement | null;
  keywordInput = $("#keyword") as HTMLInputElement | null;
  departmentSelect = $("#department") as HTMLSelectElement | null;
  weekdaySelect = $("#weekday") as HTMLSelectElement | null;
  periodSelect = $("#period") as HTMLSelectElement | null;
  onlyAvailable = $("#only-available") as HTMLInputElement | null;
  list = $("#course-list");
  summary = $("#result-summary");
  pager = $("#pager");

  page = 1;
  total = 0;
  items = [];
  requestSeq = 0;

  readUrl();
  bindEvents();
  const meta = await loadMeta();
  renderTermBanner(meta);
  populateMeta(meta);
  await fetchClasses();
}

onPageInit("student-classes", "#course-list", init);
