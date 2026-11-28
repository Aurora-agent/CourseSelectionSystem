import { apiGet } from "./api";
import type { Meta, MetaPeriod, MetaSemester } from "./types";

const META_CACHE_KEY = "css.meta.v2";
const CACHE_TTL_MS = 30 * 60 * 1000;

let memoryCache: Meta | null = null;
let memoryCacheAt = 0;

const EMPTY_META: Meta = { departments: [], semesters: [], periods: [] };

function readSessionCache(): { data: Meta; at: number } | null {
  try {
    const raw = sessionStorage.getItem(META_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { data: Meta; at: number };
    if (!parsed?.data || typeof parsed.at !== "number") return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function loadMeta(force = false): Promise<Meta> {
  const now = Date.now();
  if (!force && memoryCache && now - memoryCacheAt < CACHE_TTL_MS) {
    return memoryCache;
  }

  if (!force) {
    const cached = readSessionCache();
    if (cached && now - cached.at < CACHE_TTL_MS) {
      memoryCache = cached.data;
      memoryCacheAt = cached.at;
      return cached.data;
    }
  }

  try {
    const data = await apiGet<Meta>("/meta");
    memoryCache = data;
    memoryCacheAt = now;
    try {
      sessionStorage.setItem(META_CACHE_KEY, JSON.stringify({ data, at: now }));
    } catch {
      // 隐私模式下 sessionStorage 可能不可用，忽略即可。
    }
    return data;
  } catch {
    return memoryCache || EMPTY_META;
  }
}

export function currentSemester(meta: Meta): MetaSemester | null {
  return meta.semesters.find((semester) => semester.is_current) || meta.semesters[0] || null;
}

export function periodMap(meta: Meta): Map<number, MetaPeriod> {
  return new Map(meta.periods.map((period) => [period.period_no, period]));
}

export function semesterText(semester: MetaSemester | null | undefined): string {
  if (!semester) return "未指定学期";
  return `${semester.academic_year} ${semester.term_name}`;
}
