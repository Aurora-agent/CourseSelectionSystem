import { ApiError, apiGet, getStoredUser } from "../lib/api";
import { requireRole } from "../lib/auth";
import { $, escapeHtml, showToast } from "../lib/dom";
import { initials } from "../lib/format";
import { onPageInit } from "../lib/page-lifecycle";
import type { TeacherProfile } from "../lib/types";

let card: HTMLElement | null = null;

function render(profile: TeacherProfile): void {
  if (!card) return;
  const user = getStoredUser();
  const name = profile.name || user?.display_name || "教师";

  card.innerHTML = `
    <div class="flex flex-wrap items-center gap-[18px]">
      <div class="user-avatar h-16 w-16 text-[26px]" aria-hidden="true">${escapeHtml(
        initials(name),
      )}</div>
      <div class="min-w-0">
        <div class="kicker">Teacher profile</div>
        <h2 class="mb-1 mt-[3px] text-[30px]">${escapeHtml(name)}</h2>
        <div class="mono text-[12px] text-muted">${escapeHtml(
          profile.teacher_no,
        )} · ${escapeHtml(profile.title || "教师")} · ${escapeHtml(profile.department_name)}</div>
      </div>
    </div>

    <hr class="divider" />

    <div class="detail-grid">
      <dl class="detail-item"><dt>工号</dt><dd class="mono">${escapeHtml(profile.teacher_no)}</dd></dl>
      <dl class="detail-item"><dt>姓名</dt><dd>${escapeHtml(profile.name)}</dd></dl>
      <dl class="detail-item"><dt>职称</dt><dd>${escapeHtml(profile.title || "—")}</dd></dl>
      <dl class="detail-item"><dt>院系</dt><dd>${escapeHtml(profile.department_name)}</dd></dl>
      <dl class="detail-item"><dt>登录账号</dt><dd class="mono">${escapeHtml(
        user?.username || profile.teacher_no,
      )}</dd></dl>
      <dl class="detail-item"><dt>角色</dt><dd>主讲教师</dd></dl>
    </div>

    <p class="form-hint mt-4">
      教师只能维护自己主讲课程的成绩项与成绩；档案信息由教务管理员维护。
    </p>`;
}

async function init(): Promise<void> {
  try {
    requireRole("teacher");
  } catch {
    return;
  }

  card = $("#profile-card");

  try {
    const profile = await apiGet<TeacherProfile>("/teacher/profile");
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

onPageInit("teacher-profile", "#profile-card", init);
