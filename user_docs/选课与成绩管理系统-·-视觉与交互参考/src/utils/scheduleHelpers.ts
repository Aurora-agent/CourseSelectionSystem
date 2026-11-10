import { CourseCategory, CourseSection, TimeSlotItem } from '../data/mockAcademicData';

export const DAY_NAMES: Record<number, { short: string; full: string; en: string }> = {
  1: { short: '周一', full: '星期一', en: 'MON' },
  2: { short: '周二', full: '星期二', en: 'TUE' },
  3: { short: '周三', full: '星期三', en: 'WED' },
  4: { short: '周四', full: '星期四', en: 'THU' },
  5: { short: '周五', full: '星期五', en: 'FRI' },
};

export interface CategoryVisualTheme {
  label: string;
  cardBg: string;
  cardBorder: string;
  cardHoverBorder: string;
  topAccentBar: string;
  codeText: string;
  titleText: string;
  metaText: string;
  swatchBg: string;
}

/**
 * High-craft academic color tokens per course category.
 * Uses all-around 1px hairline borders and subtle top rule accents (zero thick left borders).
 */
export const CATEGORY_THEMES: Record<CourseCategory, CategoryVisualTheme> = {
  core: {
    label: '专业核心课',
    cardBg: 'bg-[#FFF9F5] dark:bg-[#241712]',
    cardBorder: 'border-[#E7CFC2] dark:border-[#543225]',
    cardHoverBorder: 'hover:border-[#9A3412] dark:hover:border-[#EA580C]',
    topAccentBar: 'bg-[#9A3412] dark:bg-[#EA580C]',
    codeText: 'text-[#9A3412] dark:text-[#FB923C]',
    titleText: 'text-[#291811] dark:text-[#FDECE6]',
    metaText: 'text-[#6E5044] dark:text-[#C2A397]',
    swatchBg: 'bg-[#9A3412] dark:bg-[#EA580C]',
  },
  lab: {
    label: '专业实践/选修',
    cardBg: 'bg-[#F5F8FF] dark:bg-[#131C2E]',
    cardBorder: 'border-[#C7D7F4] dark:border-[#293D66]',
    cardHoverBorder: 'hover:border-[#1D4ED8] dark:hover:border-[#60A5FA]',
    topAccentBar: 'bg-[#1D4ED8] dark:bg-[#3B82F6]',
    codeText: 'text-[#1E40AF] dark:text-[#93C5FD]',
    titleText: 'text-[#14233C] dark:text-[#EBF2FF]',
    metaText: 'text-[#475D82] dark:text-[#9EB3D6]',
    swatchBg: 'bg-[#1D4ED8] dark:bg-[#3B82F6]',
  },
  math: {
    label: '数理基础课',
    cardBg: 'bg-[#F4FBF7] dark:bg-[#11221A]',
    cardBorder: 'border-[#BFE3CE] dark:border-[#244B37]',
    cardHoverBorder: 'hover:border-[#15803D] dark:hover:border-[#4ADE80]',
    topAccentBar: 'bg-[#15803D] dark:bg-[#22C55E]',
    codeText: 'text-[#166534] dark:text-[#86EFAC]',
    titleText: 'text-[#122B1D] dark:text-[#E6F9EE]',
    metaText: 'text-[#436852] dark:text-[#98C1A9]',
    swatchBg: 'bg-[#15803D] dark:bg-[#22C55E]',
  },
  general: {
    label: '通识人文选修',
    cardBg: 'bg-[#FAF6FF] dark:bg-[#1E162B]',
    cardBorder: 'border-[#D9CBEF] dark:border-[#433063]',
    cardHoverBorder: 'hover:border-[#6D28D9] dark:hover:border-[#A78BFA]',
    topAccentBar: 'bg-[#6D28D9] dark:bg-[#8B5CF6]',
    codeText: 'text-[#5B21B6] dark:text-[#C4B5FD]',
    titleText: 'text-[#24143B] dark:text-[#F2EBFF]',
    metaText: 'text-[#5F4B7C] dark:text-[#B4A3CF]',
    swatchBg: 'bg-[#6D28D9] dark:bg-[#8B5CF6]',
  },
};

export function isScheduleActiveInWeek(slot: TimeSlotItem, week: number): boolean {
  if (week < slot.startWeek || week > slot.endWeek) return false;
  if (slot.weekType === 'odd' && week % 2 === 0) return false;
  if (slot.weekType === 'even' && week % 2 !== 0) return false;
  return true;
}

export function formatScheduleSlotText(slot: TimeSlotItem): string {
  const day = DAY_NAMES[slot.dayOfWeek]?.short || `周${slot.dayOfWeek}`;
  const weekSuffix =
    slot.weekType === 'odd'
      ? '单周'
      : slot.weekType === 'even'
      ? '双周'
      : '周';
  return `${day} 第 ${slot.startPeriod}–${slot.endPeriod} 节 · ${slot.startWeek}–${slot.endWeek} ${weekSuffix}`;
}

export interface ConflictDetail {
  hasConflict: boolean;
  conflictingSection?: CourseSection;
  conflictingSlot?: TimeSlotItem;
  candidateSlot?: TimeSlotItem;
  reason?: string;
}

export function detectScheduleConflict(
  candidate: CourseSection,
  enrolledSections: CourseSection[]
): ConflictDetail {
  for (const enrolled of enrolledSections) {
    if (enrolled.id === candidate.id) continue;
    for (const cSlot of candidate.schedules) {
      for (const eSlot of enrolled.schedules) {
        if (cSlot.dayOfWeek !== eSlot.dayOfWeek) continue;
        const periodsOverlap =
          cSlot.startPeriod <= eSlot.endPeriod && cSlot.endPeriod >= eSlot.startPeriod;
        if (!periodsOverlap) continue;

        const weeksOverlap =
          cSlot.startWeek <= eSlot.endWeek && cSlot.endWeek >= eSlot.startWeek;
        if (!weeksOverlap) continue;

        if (
          (cSlot.weekType === 'odd' && eSlot.weekType === 'even') ||
          (cSlot.weekType === 'even' && eSlot.weekType === 'odd')
        ) {
          continue;
        }

        const dayLabel = DAY_NAMES[cSlot.dayOfWeek]?.short || '';
        return {
          hasConflict: true,
          conflictingSection: enrolled,
          conflictingSlot: eSlot,
          candidateSlot: cSlot,
          reason: `与已选《${enrolled.courseName}》(${enrolled.sectionCode}) 在 ${dayLabel} 第 ${Math.max(
            cSlot.startPeriod,
            eSlot.startPeriod
          )}–${Math.min(cSlot.endPeriod, eSlot.endPeriod)} 节时间冲突`,
        };
      }
    }
  }
  return { hasConflict: false };
}
