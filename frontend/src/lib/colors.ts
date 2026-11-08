export type CourseCategory = "core" | "practice" | "math" | "general";

const CATEGORY_BY_CODE: Record<string, CourseCategory> = {
  "301038010": "core", // 数据库原理
  "301038020": "core", // 数据结构
  "301038030": "core", // 操作系统
  "301038040": "core", // 计算机网络
  "301038060": "core", // 计算机组成原理
  "301038100": "core", // 编译原理
  "301038050": "practice", // 软件工程
  "301038090": "practice", // Web 应用开发
  "401038030": "practice", // 网络攻防基础
  "301038070": "math", // 算法设计与分析
  "301038080": "math", // 人工智能导论
  "301038110": "math", // 机器学习基础
  "401038010": "general", // 信息安全导论
  "401038020": "general", // 密码学基础
};

const CATEGORY_LABEL: Record<CourseCategory, string> = {
  core: "专业核心",
  practice: "专业实践",
  math: "数理基础",
  general: "通识/安全",
};

const CATEGORY_HEX: Record<CourseCategory, string> = {
  core: "#9a3412",
  practice: "#1d4ed8",
  math: "#15803d",
  general: "#6d28d9",
};

export function courseCategory(code: string): CourseCategory {
  return CATEGORY_BY_CODE[code] || "general";
}

export function courseCategoryLabel(code: string): string {
  return CATEGORY_LABEL[courseCategory(code)];
}

export function courseColor(code: string): string {
  return `var(--course-${courseCategory(code)})`;
}

export function courseColorHex(code: string): string {
  return CATEGORY_HEX[courseCategory(code)];
}

export function courseStyle(code: string): string {
  return `--c:${courseColor(code)}`;
}
