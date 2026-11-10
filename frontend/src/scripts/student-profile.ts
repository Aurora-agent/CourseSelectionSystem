import { ApiError, apiGet, getStoredUser } from "../lib/api";
import { requireRole } from "../lib/auth";
import { $, escapeHtml, showToast } from "../lib/dom";
import { genderLabel, initials } from "../lib/format";
import { onPageInit } from "../lib/page-lifecycle";
import type { StudentProfile } from "../lib/types";

let card: HTMLElement | null = null;

function render(profile: StudentProfile): void {
  if (!card) return;
  const user = getStoredUser();
  const name = profile.name || user?.display_name || "学生";

  card.innerHTML = `
    <div class="flex flex-wrap items-center gap-[18px]">
      <div class="user-avatar h-16 w-16 text-[26px]" aria-hidden="true">${escapeHtml(
        initials(name),
      )}</div>
      <div class="min-w-0">
        <div class="kicker">Student profile</div>
        <h2 class="mb-1 mt-[3px] text-[30px]">${escapeHtml(name)}</h2>
        <div class="mono text-[12px] text-muted">${escapeHtml(
          profile.student_no,
        )} · ${escapeHtml(profile.major_name)}</div>
      </div>
    </div>

    <hr class="divider" />

    <div class="detail-grid">
      <dl class="detail-item"><dt>学号</dt><dd class="mono">${escapeHtml(profile.student_no)}</dd></dl>
      <dl class="detail-item"><dt>姓名</dt><dd>${escapeHtml(profile.name)}</dd></dl>
      <dl class="detail-item"><dt>性别</dt><dd>${escapeHtml(genderLabel(profile.gender))}</dd></dl>
      <dl class="detail-item"><dt>入学年份</dt><dd class="mono">${escapeHtml(
        String(profile.enrollment_year),
      )}</dd></dl>
      <dl class="detail-item"><dt>专业</dt><dd>${escapeHtml(profile.major_name)}</dd></dl>
      <dl class="detail-item"><dt>院系</dt><dd>${escapeHtml(profile.department_name)}</dd></dl>
      <dl class="detail-item"><dt>行政班</dt><dd>${escapeHtml(profile.admin_class)}</dd></dl>
      <dl class="detail-item"><dt>登录账号</dt><dd class="mono">${escapeHtml(
        user?.username || profile.student_no,
      )}</dd></dl>
    </div>

    <p class="form-hint mt-4">
      如需修改学籍信息，请联系教务管理员；前端不提供学生自行修改入口。
    </p>`;
}

async function init(): Promise<void> {
  try {
    requireRole("student");
  } catch {
    return;
  }

  card = $("#profile-card");

  try {
    const profile = await apiGet<StudentProfile>("/student/profile");
    render(profile);
    card?.setAttribute("aria-busy", "false");
  } catch (error) {
    const message = error instanceof ApiError ? error.message : "个人信息加载失败。";
    if (card) {
      card.innerHTML = `<div class="empty-state"><strong>个人信息加载失败</strong><p>${escapeHtml(
        message,
      )}</p></div>`;
      card.setAttribute("aria-busy", "false");
    }
    showToast("个人信息加载失败", "error", error instanceof ApiError ? error.code : undefined);
  }
}

onPageInit("student-profile", "#profile-card", init);
