const COURSE_COLORS = [
  "var(--course-1)",
  "var(--course-2)",
  "var(--course-3)",
  "var(--course-4)",
  "var(--course-5)",
  "var(--course-6)",
];

const COURSE_HEX = ["#a9583e", "#6a9bcc", "#788c5d", "#c46686", "#b07a1e", "#8a6a9e"];

export function courseColorIndex(code: string): number {
  let hash = 0;
  const text = code || "COURSE";
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 31 + text.charCodeAt(index)) >>> 0;
  }
  return hash % COURSE_COLORS.length;
}

export function courseColor(code: string): string {
  return COURSE_COLORS[courseColorIndex(code)];
}

export function courseColorHex(code: string): string {
  return COURSE_HEX[courseColorIndex(code)];
}

export function courseStyle(code: string): string {
  return `--c:${courseColor(code)}`;
}
