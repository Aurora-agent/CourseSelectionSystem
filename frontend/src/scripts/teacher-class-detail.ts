import { ApiError, apiGet, apiPut } from "../lib/api";
import { requireRole } from "../lib/auth";
import {
  $,
  escapeHtml,
  setButtonLoading,
  showToast,
} from "../lib/dom";
import {
  formatCredits,
  formatPercent,
  formatScore,
  periodRange,
  sectionNo,
  semesterName,
  statusLabel,
  weekdayName,
  weeksRange,
} from "../lib/format";
import { onPageInit } from "../lib/page-lifecycle";
import type {
  ClassStats,
  GradeItem,
  GradeMatrix,
  GradeSaveResponse,
  TeacherStudent,
  TeacherStudentList,
  TeachingClass,
} from "../lib/types";

type TabName = "students" | "items" | "grades" | "stats";

interface DraftItem {
  name: string;
  weight: string;
  sort_order: string;
}

let root: HTMLElement | null = null;
let classId = 0;
let hashHandler: (() => void) | null = null;

let classInfo: TeachingClass | null = null;
let students: TeacherStudent[] = [];
let gradeItems: GradeItem[] = [];
let matrix: GradeMatrix | null = null;
let stats: ClassStats | null = null;
let editingItems = false;
let draftItems: DraftItem[] = [];

function panel(name: TabName): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-panel="${name}"]`);
}

function setStatus(text: string): void {
  const node = $("#detail-status");
  if (node) node.textContent = text;
}

function updateTabCounts(): void {
  const countStudents = document.querySelector('[data-tab-count="students"]');
  const countItems = document.querySelector('[data-tab-count="items"]');
  const countGrades = document.querySelector('[data-tab-count="grades"]');
  if (countStudents) countStudents.textContent = students.length ? String(students.length) : "";
  if (countItems) countItems.textContent = gradeItems.length ? String(gradeItems.length) : "";
  if (countGrades) {
    const graded = matrix
      ? matrix.students.filter((student) => student.total_score !== null).length
      : 0;
    countGrades.textContent = matrix ? `${graded}/${matrix.students.length}` : "";
  }
}

function scheduleChips(item: TeachingClass): string {
  if (!item.schedule.length) return '<span class="muted">待排课</span>';
  return item.schedule
    .map(
      (slot) =>
        `<span>${escapeHtml(weekdayName(slot.weekday))} ${escapeHtml(
          periodRange(slot.period_start, slot.period_end),
        )} · ${escapeHtml(weeksRange(slot.week_start, slot.week_end))} · ${escapeHtml(
          slot.classroom,
        )}</span>`,
    )
    .join("");
}

function renderHeader(): void {
  if (!classInfo) return;
  const subtitle = $("#class-subtitle");
  const hero = $("#class-hero");
  if (subtitle) {
    subtitle.textContent = `${classInfo.course.name} · 课序号 ${sectionNo(
      classInfo.class_code,
      classInfo.section_no,
    )} · ${semesterName(classInfo.semester)} · ${
      classInfo.teacher?.name || classInfo.teacher_name || "未安排教师"
    }`;
  }
  if (hero) {
    hero.innerHTML = `
      <div class="class-hero">
        <div class="class-hero__main">
          <div class="class-hero__kicker">课程号 ${escapeHtml(
            classInfo.course.code,
          )} · 课序号 ${escapeHtml(sectionNo(classInfo.class_code, classInfo.section_no))}</div>
          <h2 class="class-hero__name">${escapeHtml(classInfo.course.name)}</h2>
          <div class="class-hero__meta">
            <span>${escapeHtml(semesterName(classInfo.semester))}</span>
            <span>·</span>
            <span>${escapeHtml(classInfo.teacher?.name || classInfo.teacher_name || "未安排教师")}${
              classInfo.teacher?.title ? ` · ${escapeHtml(classInfo.teacher.title)}` : ""
            }</span>
            <span>·</span>
            <span>${escapeHtml(formatCredits(classInfo.course.credits))} 学分</span>
          </div>
          <div class="class-hero__schedule">${scheduleChips(classInfo)}</div>
        </div>
        <div class="class-hero__stats" aria-label="课程概览">
          <div class="hero-stat"><b>${classInfo.selected_count}</b><span>已选</span></div>
          <div class="hero-stat"><b>${classInfo.capacity}</b><span>容量</span></div>
          <div class="hero-stat"><b>${escapeHtml(statusLabel(classInfo.status))}</b><span>状态</span></div>
        </div>
      </div>`;
    hero.setAttribute("aria-busy", "false");
  }
  setStatus(
    `${classInfo.selected_count} / ${classInfo.capacity} 人 · 余量 ${classInfo.remaining}`,
  );
}

function renderStudents(): void {
  const target = panel("students");
  if (!target) return;
  if (!students.length) {
    target.innerHTML =
      '<div class="empty-state"><strong>还没有学生选课</strong><p>学生选课后，名单会出现在这里。</p></div>';
    updateTabCounts();
    return;
  }

  const rows = students
    .map(
      (student) => `
        <tr>
          <td class="mono" style="font-size:10.5px;color:var(--muted)">${escapeHtml(
            student.student_no,
          )}</td>
          <td><b style="font-size:12.5px">${escapeHtml(student.name)}</b></td>
          <td>${escapeHtml(student.major_name)}</td>
          <td>${escapeHtml(student.admin_class)}</td>
        </tr>`,
    )
    .join("");

  target.innerHTML = `
    <div class="paper-card panel">
      <div class="detail-panel-head">
        <div>
          <h2>学生名单</h2>
          <p>只显示状态为“已选”的学生；退课学生不计入名单和统计。</p>
        </div>
        <span class="chip">${students.length} 人</span>
      </div>
      <div class="table-wrap">
        <table class="table-app">
          <thead><tr><th>学号</th><th>姓名</th><th>专业</th><th>行政班</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </div>`;
  updateTabCounts();
}

function hasAnyGrade(): boolean {
  return Boolean(
    matrix?.students.some((student) =>
      Object.values(student.scores).some((score) => score !== null && score !== undefined),
    ),
  );
}

function weightSum(): number {
  return draftItems.reduce((sum, item) => {
    const value = Number.parseFloat(item.weight);
    return sum + (Number.isFinite(value) ? value : 0);
  }, 0);
}

function updateWeightSum(): void {
  const node = $("#weight-sum");
  if (!node) return;
  const sum = weightSum();
  const valid = Math.abs(sum - 100) < 0.001;
  node.classList.toggle("is-valid", valid);
  node.classList.toggle("is-invalid", !valid);
  const value = node.querySelector("b");
  if (value) value.textContent = `${sum.toFixed(2)}%`;
}

function renderItemEditor(): void {
  const target = panel("items");
  if (!target) return;

  const rows = draftItems
    .map(
      (item, index) => `
        <div class="item-row" data-item-row="${index}">
          <div class="item-row__field">
            <label for="item-name-${index}">成绩项名称</label>
            <input id="item-name-${index}" class="form-control" data-item-field="name" data-index="${index}" value="${escapeHtml(
              item.name,
            )}" placeholder="例如 平时" />
          </div>
          <div class="item-row__field">
            <label for="item-weight-${index}">权重 %</label>
            <input id="item-weight-${index}" class="form-control" data-item-field="weight" data-index="${index}" type="number" min="0.01" max="100" step="0.01" value="${escapeHtml(
              item.weight,
            )}" />
          </div>
          <div class="item-row__field">
            <label for="item-sort-${index}">排序</label>
            <input id="item-sort-${index}" class="form-control" data-item-field="sort_order" data-index="${index}" type="number" min="1" step="1" value="${escapeHtml(
              item.sort_order,
            )}" />
          </div>
          <button class="item-remove" type="button" data-action="remove-item" data-index="${index}" aria-label="删除第 ${index + 1} 个成绩项" ${
            draftItems.length <= 1 ? "disabled" : ""
          }>×</button>
        </div>`,
    )
    .join("");

  target.innerHTML = `
    <div class="paper-card panel">
      <div class="detail-panel-head">
        <div>
          <h2>配置成绩项</h2>
          <p>权重合计必须为 100；已录入成绩后不可修改。</p>
        </div>
        <div class="inline-actions">
          <button class="btn-ghost" type="button" data-action="add-item">添加成绩项</button>
          ${
            gradeItems.length
              ? '<button class="btn-ghost" type="button" data-action="cancel-items">取消</button>'
              : ""
          }
          <button class="btn-clay" type="button" data-action="save-items">保存成绩项</button>
        </div>
      </div>

      <div class="item-editor" id="item-editor">${rows}</div>

      <div id="weight-sum" class="weight-sum">
        <span>权重合计 <b>0.00%</b>（必须为 100%）</span>
        <span class="mono">按 0–100 保留两位小数</span>
      </div>
    </div>`;

  updateWeightSum();
}

function renderItems(): void {
  const target = panel("items");
  if (!target) return;

  if (editingItems || !gradeItems.length) {
    if (!editingItems && !gradeItems.length) {
      editingItems = true;
      draftItems = [
        { name: "平时", weight: "30", sort_order: "1" },
        { name: "期末", weight: "70", sort_order: "2" },
      ];
    }
    renderItemEditor();
    return;
  }

  const total = gradeItems.reduce((sum, item) => sum + Number(item.weight || 0), 0);
  const locked = hasAnyGrade();
  const rows = gradeItems
    .map(
      (item) => `
        <tr>
          <td>${escapeHtml(item.name)}</td>
          <td class="num">${escapeHtml(String(item.weight))}%</td>
          <td class="num">${escapeHtml(String(item.sort_order ?? "—"))}</td>
        </tr>`,
    )
    .join("");

  target.innerHTML = `
    <div class="paper-card panel">
      <div class="detail-panel-head">
        <div>
          <h2>成绩项</h2>
          <p>总评 = Σ(分数 × 权重) / 100。任一分项未录入，总评为未生成。</p>
        </div>
        <div class="inline-actions">
          <button class="btn-clay" type="button" data-action="edit-items" ${
            locked ? "disabled" : ""
          } title="${locked ? "已录入成绩，不能重新配置" : "重新配置成绩项"}">重新配置</button>
        </div>
      </div>
      <div class="table-wrap">
        <table class="table-app">
          <thead><tr><th>成绩项</th><th class="num">权重</th><th class="num">排序</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <div class="weight-sum ${Math.abs(total - 100) < 0.001 ? "is-valid" : "is-invalid"}">
        <span>权重合计 <b>${total.toFixed(2)}%</b></span>
        <span>${locked ? "已有成绩，成绩项已锁定" : "尚未录入成绩，可重新配置"}</span>
      </div>
    </div>`;
  updateTabCounts();
}

function rowTotal(row: HTMLTableRowElement): void {
  if (!matrix) return;
  const totalCell = row.querySelector<HTMLElement>("[data-total]");
  const statusCell = row.querySelector<HTMLElement>("[data-status]");
  if (!totalCell || !statusCell) return;

  let sum = 0;
  let missing = false;
  for (const item of matrix.grade_items) {
    const input = row.querySelector<HTMLInputElement>(
      `[data-grade-item-id="${item.id}"]`,
    );
    const value = input?.value.trim() || "";
    if (value === "") {
      missing = true;
      break;
    }
    const number = Number(value);
    if (!Number.isFinite(number)) {
      missing = true;
      break;
    }
    sum += (number * Number(item.weight)) / 100;
  }

  if (missing) {
    totalCell.textContent = "未生成";
    totalCell.className = "total-cell is-missing";
    statusCell.innerHTML = '<span class="badge-soft badge-soft--neutral">待录分</span>';
    return;
  }

  const total = Number(sum.toFixed(2));
  totalCell.textContent = total.toFixed(2);
  totalCell.className = `total-cell${total < 60 ? " is-fail" : ""}`;
  statusCell.innerHTML =
    total >= 60
      ? '<span class="badge-soft badge-soft--success">及格</span>'
      : '<span class="badge-soft badge-soft--danger">不及格</span>';
}

function renderGrades(): void {
  const target = panel("grades");
  if (!target) return;

  if (!gradeItems.length) {
    target.innerHTML =
      '<div class="empty-state"><strong>还没有配置成绩项</strong><p>先到“成绩项”页签配置名称和权重，再录入成绩。</p><button class="btn-clay" type="button" data-action="go-items">去配置成绩项</button></div>';
    return;
  }
  if (!matrix || !matrix.students.length) {
    target.innerHTML =
      '<div class="empty-state"><strong>还没有学生</strong><p>学生选课成功后，才能录入成绩。</p></div>';
    return;
  }

  const graded = matrix.students.filter((student) => student.total_score !== null).length;
  const headerCells = matrix.grade_items
    .map(
      (item) =>
        `<th style="text-align:right">${escapeHtml(item.name)}<br><span style="font-weight:400">${escapeHtml(
          String(item.weight),
        )}%</span></th>`,
    )
    .join("");

  const rows = matrix.students
    .map((student) => {
      const inputs = matrix!.grade_items
        .map((item) => {
          const score = student.scores[String(item.id)];
          return `<td style="text-align:right"><input class="score-input" data-grade-item-id="${item.id}" data-student-id="${student.student_id}" type="number" min="0" max="100" step="0.01" inputmode="decimal" value="${
            score === null || score === undefined ? "" : escapeHtml(String(score))
          }" aria-label="${escapeHtml(student.name)} ${escapeHtml(item.name)} 分数" /></td>`;
        })
        .join("");

      const totalText = formatScore(student.total_score);
      const totalClass =
        student.total_score === null
          ? " is-missing"
          : Number(student.total_score) < 60
            ? " is-fail"
            : "";
      const status =
        student.total_score === null
          ? '<span class="badge-soft badge-soft--neutral">待录分</span>'
          : Number(student.total_score) >= 60
            ? '<span class="badge-soft badge-soft--success">及格</span>'
            : '<span class="badge-soft badge-soft--danger">不及格</span>';

      return `
        <tr data-student-row="${student.student_id}">
          <td class="student-cell"><b>${escapeHtml(student.name)}</b><span>${escapeHtml(
            student.student_no,
          )}</span></td>
          ${inputs}
          <td class="total-cell${totalClass}" data-total>${escapeHtml(totalText)}</td>
          <td class="status-cell" data-status>${status}</td>
        </tr>`;
    })
    .join("");

  target.innerHTML = `
    <div class="paper-card panel">
      <div class="detail-panel-head">
        <div>
          <h2>成绩录入</h2>
          <p>行是学生，列是成绩项；分数 0–100，留空表示不修改。</p>
        </div>
        <span class="chip">${graded} / ${matrix.students.length} 已出总评</span>
      </div>

      <div class="matrix-toolbar">
        <span class="matrix-hint">输入后实时预览总评，最终以保存结果为准。</span>
        <div class="inline-actions">
          <button class="btn-ghost" type="button" data-action="reset-grades">重置修改</button>
          <button class="btn-clay" type="button" data-action="save-grades">保存成绩</button>
        </div>
      </div>

      <div class="matrix-wrap">
        <table class="matrix">
          <thead>
            <tr>
              <th>学生</th>
              ${headerCells}
              <th style="text-align:right">总评</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </div>`;
  updateTabCounts();
}

function bandColor(range: string): string {
  if (range.startsWith("90")) return "var(--olive)";
  if (range.startsWith("80")) return "var(--sky)";
  if (range.startsWith("70")) return "var(--accent)";
  if (range.startsWith("60")) return "var(--amber)";
  return "var(--fig)";
}

function renderStats(): void {
  const target = panel("stats");
  if (!target) return;
  if (!stats) {
    target.innerHTML =
      '<div class="empty-state"><strong>统计数据加载失败</strong><p>请刷新页面后重试。</p></div>';
    return;
  }
  if (!stats.graded_count) {
    target.innerHTML = `
      <div class="paper-card panel">
        <div class="detail-panel-head">
          <div><h2>成绩统计</h2><p>只统计总评已经生成的学生；当前还没有可统计的成绩。</p></div>
        </div>
        <div class="empty-state"><strong>暂无统计数据</strong><p>至少录入一名学生的全部成绩项后，这里会出现平均分、及格率、分数段和班内排名。</p></div>
      </div>`;
    return;
  }

  const maxCount = Math.max(...stats.distribution.map((band) => band.count), 1);
  const distribution = stats.distribution
    .map(
      (band) => `
        <div class="dist-row">
          <span class="dist-label">${escapeHtml(band.range)}</span>
          <div class="dist-track"><div class="dist-fill" style="width:${Math.round(
            (band.count / maxCount) * 100,
          )}%;--c:${bandColor(band.range)}"></div></div>
          <span class="dist-count">${band.count}</span>
        </div>`,
    )
    .join("");

  const ranks = stats.ranks
    .map(
      (row) => `
        <tr>
          <td><span class="rank-no${row.rank_no <= 3 ? " is-top" : ""}">${row.rank_no}</span></td>
          <td class="mono" style="font-size:10.5px;color:var(--muted)">${escapeHtml(
            row.student_no,
          )}</td>
          <td>${escapeHtml(row.student_name || row.name || "—")}</td>
          <td class="rank-score">${escapeHtml(formatScore(row.total_score))}</td>
        </tr>`,
    )
    .join("");

  target.innerHTML = `
    <div class="stat-grid mb-4">
      <div class="stat-card"><div class="stat-label">已选人数</div><div class="stat-value">${stats.selected_count}</div></div>
      <div class="stat-card"><div class="stat-label">已出总评</div><div class="stat-value">${stats.graded_count}</div></div>
      <div class="stat-card"><div class="stat-label">平均分</div><div class="stat-value">${escapeHtml(
        stats.average_score === null ? "—" : formatScore(stats.average_score),
      )}</div></div>
      <div class="stat-card"><div class="stat-label">及格率</div><div class="stat-value">${escapeHtml(
        formatPercent(stats.pass_rate),
      )}</div></div>
    </div>

    <div class="stats-layout">
      <div class="paper-card panel">
        <div class="detail-panel-head">
          <div><h2>分数段分布</h2><p>按总评统计，只计算已生成总评的学生。</p></div>
        </div>
        <div class="dist-list">${distribution}</div>
      </div>

      <div class="paper-card panel">
        <div class="detail-panel-head">
          <div><h2>班内排名</h2><p>按总评降序；同分按学号排序。</p></div>
          <span class="chip">${stats.ranks.length} 人</span>
        </div>
        <div class="table-wrap">
          <table class="table-app">
            <thead><tr><th>名次</th><th>学号</th><th>姓名</th><th class="num">总评</th></tr></thead>
            <tbody>${ranks || '<tr><td colspan="4" class="muted">暂无可排名成绩</td></tr>'}</tbody>
          </table>
        </div>
      </div>
    </div>`;
}

async function loadStudents(): Promise<void> {
  const data = await apiGet<TeacherStudentList>(`/teacher/classes/${classId}/students`);
  students = data.students;
  renderStudents();
}

async function loadGradeItems(): Promise<void> {
  const data = await apiGet<{ items: GradeItem[] }>(
    `/teacher/classes/${classId}/grade-items`,
  );
  gradeItems = data.items;
  if (!gradeItems.length && !editingItems) {
    editingItems = true;
    draftItems = [
      { name: "平时", weight: "30", sort_order: "1" },
      { name: "期末", weight: "70", sort_order: "2" },
    ];
  }
  renderItems();
  renderGrades();
  updateTabCounts();
}

async function loadGrades(): Promise<void> {
  matrix = await apiGet<GradeMatrix>(`/teacher/classes/${classId}/grades`);
  renderGrades();
  renderItems();
  updateTabCounts();
}

async function loadStats(): Promise<void> {
  stats = await apiGet<ClassStats>(`/teacher/classes/${classId}/stats`);
  renderStats();
}

async function loadDetail(): Promise<void> {
  classInfo = await apiGet<TeachingClass>(`/teacher/classes/${classId}`);
  renderHeader();
}

async function reloadAll(): Promise<void> {
  await Promise.allSettled([
    loadStudents(),
    loadGradeItems(),
    loadGrades(),
    loadStats(),
  ]);
}

function activateTab(name: TabName): void {
  document.querySelectorAll<HTMLButtonElement>(".tab-btn").forEach((button) => {
    const selected = button.dataset.tab === name;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-selected", selected ? "true" : "false");
  });
  (["students", "items", "grades", "stats"] as TabName[]).forEach((tab) => {
    const node = panel(tab);
    if (node) node.hidden = tab !== name;
  });
  history.replaceState(null, "", `#${name}`);
}

function startItemEdit(): void {
  draftItems = gradeItems.length
    ? gradeItems.map((item) => ({
        name: item.name,
        weight: String(item.weight),
        sort_order: String(item.sort_order ?? 1),
      }))
    : [
        { name: "平时", weight: "30", sort_order: "1" },
        { name: "期末", weight: "70", sort_order: "2" },
      ];
  editingItems = true;
  renderItems();
}

function cancelItemEdit(): void {
  editingItems = false;
  renderItems();
}

async function saveItems(button: HTMLButtonElement): Promise<void> {
  const items = draftItems.map((item, index) => ({
    name: item.name.trim(),
    weight: Number(item.weight),
    sort_order: Number(item.sort_order) || index + 1,
  }));

  if (items.some((item) => !item.name)) {
    showToast("成绩项名称不能为空", "error");
    return;
  }
  if (new Set(items.map((item) => item.name)).size !== items.length) {
    showToast("成绩项名称不能重复", "error");
    return;
  }
  if (items.some((item) => !Number.isFinite(item.weight) || item.weight <= 0 || item.weight > 100)) {
    showToast("权重必须大于 0 且不超过 100", "error");
    return;
  }
  const sum = items.reduce((total, item) => total + item.weight, 0);
  if (Math.abs(sum - 100) > 0.001) {
    showToast(`权重之和必须为 100（当前 ${sum.toFixed(2)}）`, "error");
    return;
  }

  setButtonLoading(button, true, "保存中…");
  try {
    await apiPut(`/teacher/classes/${classId}/grade-items`, { items });
    editingItems = false;
    showToast("成绩项已保存", "success");
    await Promise.allSettled([loadGradeItems(), loadGrades(), loadStats()]);
  } catch (error) {
    const message = error instanceof ApiError ? error.message : "成绩项保存失败。";
    showToast(message, "error", error instanceof ApiError ? error.detail : undefined);
  } finally {
    setButtonLoading(button, false);
  }
}

function collectGradeChanges(): { grades: { student_id: number; grade_item_id: number; score: number }[]; invalid: number } {
  const grades: { student_id: number; grade_item_id: number; score: number }[] = [];
  let invalid = 0;
  if (!matrix) return { grades, invalid };

  document.querySelectorAll<HTMLInputElement>(".matrix .score-input").forEach((input) => {
    input.classList.remove("is-invalid");
    const studentId = Number(input.dataset.studentId);
    const itemId = Number(input.dataset.gradeItemId);
    const value = input.value.trim();
    const student = matrix?.students.find((row) => row.student_id === studentId);
    const original = student?.scores[String(itemId)] ?? null;

    if (value === "") return;
    const score = Number(value);
    if (!Number.isFinite(score) || score < 0 || score > 100) {
      invalid += 1;
      input.classList.add("is-invalid");
      return;
    }
    if (original !== null && Number(original) === score) return;
    grades.push({ student_id: studentId, grade_item_id: itemId, score });
  });

  return { grades, invalid };
}

async function saveGrades(button: HTMLButtonElement): Promise<void> {
  const { grades, invalid } = collectGradeChanges();
  if (invalid) {
    showToast("有分数不在 0–100 之间，请修正标红的输入框", "error");
    return;
  }
  if (!grades.length) {
    showToast("没有需要保存的修改", "info");
    return;
  }

  setButtonLoading(button, true, "保存中…");
  try {
    const result = await apiPut<GradeSaveResponse>(`/teacher/classes/${classId}/grades`, {
      grades,
    });
    showToast(`已保存 ${result.updated} 条成绩`, "success");
    await Promise.allSettled([loadGrades(), loadStats()]);
  } catch (error) {
    const message = error instanceof ApiError ? error.message : "成绩保存失败。";
    showToast(message, "error", error instanceof ApiError ? error.detail : undefined);
  } finally {
    setButtonLoading(button, false);
  }
}

function bindEvents(): void {
  document.querySelectorAll<HTMLButtonElement>(".tab-btn").forEach((button) => {
    button.addEventListener("click", () => {
      const tab = button.dataset.tab as TabName | undefined;
      if (tab) activateTab(tab);
    });
  });

  root?.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;

    if (target.closest('[data-action="go-items"]')) {
      activateTab("items");
      return;
    }
    if (target.closest('[data-action="edit-items"]')) {
      startItemEdit();
      return;
    }
    if (target.closest('[data-action="cancel-items"]')) {
      cancelItemEdit();
      return;
    }
    if (target.closest('[data-action="add-item"]')) {
      draftItems.push({
        name: "",
        weight: "",
        sort_order: String(draftItems.length + 1),
      });
      renderItemEditor();
      return;
    }
    const removeButton = target.closest<HTMLButtonElement>('[data-action="remove-item"]');
    if (removeButton) {
      const index = Number(removeButton.dataset.index);
      if (Number.isFinite(index)) {
        draftItems.splice(index, 1);
        renderItemEditor();
      }
      return;
    }
    const saveItemsButton = target.closest<HTMLButtonElement>('[data-action="save-items"]');
    if (saveItemsButton) {
      void saveItems(saveItemsButton);
      return;
    }
    const saveGradesButton = target.closest<HTMLButtonElement>('[data-action="save-grades"]');
    if (saveGradesButton) {
      void saveGrades(saveGradesButton);
      return;
    }
    if (target.closest('[data-action="reset-grades"]')) {
      renderGrades();
      return;
    }
  });

  root?.addEventListener("input", (event) => {
    const target = event.target as HTMLInputElement;

    if (target.dataset.itemField) {
      const index = Number(target.dataset.index);
      const field = target.dataset.itemField as keyof DraftItem;
      if (Number.isFinite(index) && draftItems[index]) {
        draftItems[index][field] = target.value;
        updateWeightSum();
      }
      return;
    }

    if (target.classList.contains("score-input")) {
      target.classList.remove("is-invalid");
      const row = target.closest<HTMLTableRowElement>("[data-student-row]");
      if (row) rowTotal(row);
    }
  });
}

async function init(): Promise<void> {
  try {
    requireRole("teacher");
  } catch {
    return;
  }

  root = $("#class-detail");
  classId = Number(root?.dataset.classId || 0);
  classInfo = null;
  students = [];
  gradeItems = [];
  matrix = null;
  stats = null;
  editingItems = false;
  draftItems = [];

  if (!Number.isFinite(classId) || classId <= 0) {
    window.location.replace("/teacher/classes");
    return;
  }

  bindEvents();

  try {
    await loadDetail();
  } catch (error) {
    const message =
      error instanceof ApiError ? error.message : "课程加载失败，请稍后重试。";
    const hero = $("#class-hero");
    if (hero) {
      hero.innerHTML = `<div class="empty-state"><strong>课程加载失败</strong><p>${escapeHtml(
        message,
      )}</p><a class="btn-ghost" href="/teacher/classes">返回我的课程</a></div>`;
      hero.setAttribute("aria-busy", "false");
    }
    setStatus("加载失败");
    showToast("课程加载失败", "error", error instanceof ApiError ? error.code : undefined);
    return;
  }

  await reloadAll();

  const hash = window.location.hash.replace("#", "") as TabName;
  activateTab(["students", "items", "grades", "stats"].includes(hash) ? hash : "students");
  if (hashHandler) window.removeEventListener("hashchange", hashHandler);
  hashHandler = () => {
    const next = window.location.hash.replace("#", "") as TabName;
    if (["students", "items", "grades", "stats"].includes(next)) activateTab(next);
  };
  window.addEventListener("hashchange", hashHandler);
}

onPageInit("teacher-class-detail", "#class-detail", init);
