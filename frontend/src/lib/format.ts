import type { MetaSemester, ScheduleSlot, Semester } from "./types";

const WEEKDAYS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

export function weekdayName(weekday: number): string {
  return WEEKDAYS[weekday - 1] || `星期${weekday}`;
}

export function periodRange(start: number, end: number): string {
  return start === end ? `第 ${start} 节` : `第 ${start}–${end} 节`;
}

export function weeksRange(start: number, end: number): string {
  return start === end ? `第 ${start} 周` : `${start}–${end} 周`;
}

export function scheduleText(schedule: ScheduleSlot): string {
  return `${weekdayName(schedule.weekday)} ${periodRange(
    schedule.period_start,
    schedule.period_end,
  )} · ${weeksRange(schedule.week_start, schedule.week_end)} · ${schedule.classroom}`;
}

export function scheduleShort(schedule: ScheduleSlot): string {
  return `${weekdayName(schedule.weekday)} ${periodRange(
    schedule.period_start,
    schedule.period_end,
  )}`;
}

export function semesterName(semester: Semester | null | undefined): string {
  if (!semester) return "未指定学期";
  const term = semester.term_name || (semester.term === 1 ? "秋季" : "春季");
  return `${semester.academic_year} ${term}`;
}

export function semesterShort(semester: Semester | null | undefined): string {
  if (!semester) return "—";
  const term = semester.term_name || (semester.term === 1 ? "秋季" : "春季");
  return `${semester.academic_year} ${term}`;
}

export function formatScore(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "未录入";
  const number = Number(value);
  if (!Number.isFinite(number)) return "未录入";
  return number.toFixed(2);
}

export function formatPlainNumber(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return Number.isInteger(number) ? String(number) : number.toFixed(2);
}

export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return `${(number * 100).toFixed(1)}%`;
}

export function formatCredits(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return Number.isInteger(number) ? number.toFixed(1) : String(number);
}

export function statusLabel(status: string): string {
  const labels: Record<string, string> = {
    draft: "草稿",
    open: "可选",
    closed: "已停止选课",
    cancelled: "已取消",
    selected: "已选",
    dropped: "已退课",
  };
  return labels[status] || status;
}

export function statusTone(status: string): "success" | "warning" | "danger" | "info" | "neutral" {
  if (status === "open" || status === "selected") return "success";
  if (status === "closed" || status === "draft") return "warning";
  if (status === "cancelled" || status === "dropped") return "danger";
  return "neutral";
}

export function enrollmentTypeLabel(type: string): string {
  return type === "retake" ? "重修" : "正常修读";
}

export function genderLabel(gender: string | null | undefined): string {
  if (!gender) return "—";
  if (gender === "M" || gender === "male") return "男";
  if (gender === "F" || gender === "female") return "女";
  return gender;
}

export function initials(name: string | null | undefined): string {
  const text = (name || "").trim();
  if (!text) return "?";
  return text.slice(0, 1);
}

export function sectionNo(
  classCode: string | null | undefined,
  explicit?: string | null,
): string {
  if (explicit) return explicit;
  if (!classCode) return "—";
  const parts = classCode.split("-");
  return parts.length > 1 ? parts[parts.length - 1] : classCode;
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Shanghai",
  }).format(date);
}

export function selectionWindow(semester: MetaSemester | null | undefined): string {
  if (!semester?.select_start || !semester?.select_end) return "";
  return `${formatDateTime(semester.select_start)} 至 ${formatDateTime(semester.select_end)}`;
}

export function selectionStatus(semester: MetaSemester | null | undefined): {
  label: string;
  tone: "success" | "warning" | "danger" | "neutral";
} {
  if (!semester?.select_start || !semester?.select_end) {
    return { label: "以通知为准", tone: "neutral" };
  }
  const now = Date.now();
  const start = new Date(semester.select_start).getTime();
  const end = new Date(semester.select_end).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) {
    return { label: "以通知为准", tone: "neutral" };
  }
  if (now < start) return { label: "选课未开始", tone: "warning" };
  if (now > end) return { label: "选课已结束", tone: "danger" };
  return { label: "选课进行中", tone: "success" };
}
