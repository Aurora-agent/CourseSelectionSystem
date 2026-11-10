import React, { useState, useMemo, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Printer,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Code2,
  SlidersHorizontal,
  ArrowUpRight,
  Calendar,
  Clock,
  MapPin,
  User,
  BookOpen,
} from 'lucide-react';
import {
  CourseSection,
  PERIOD_TIMES,
  STUDENT_PROFILE,
  TimeSlotItem,
} from '../data/mockAcademicData';
import {
  CATEGORY_THEMES,
  DAY_NAMES,
  detectScheduleConflict,
  formatScheduleSlotText,
  isScheduleActiveInWeek,
} from '../utils/scheduleHelpers';
import { SystemPulseMood } from './ContinuityAstrolabeCanvas';

interface TimetableViewProps {
  enrolledSections: CourseSection[];
  allSections: CourseSection[];
  onEnroll: (sectionId: string) => void;
  onDrop: (sectionId: string) => void;
  onNavigateToSearch: () => void;
  onApplyPreset: (preset: 'full' | 'single-cs101') => void;
  activePreset: 'full' | 'single-cs101' | 'custom';
  onOpenDesignGuide: () => void;
  onWeekChange?: (week: number) => void;
  onMoodChange?: (mood: SystemPulseMood) => void;
}

interface PlacedSlot {
  section: CourseSection;
  slot: TimeSlotItem;
  isActiveThisWeek: boolean;
}

export const TimetableView: React.FC<TimetableViewProps> = ({
  enrolledSections,
  allSections,
  onEnroll,
  onDrop,
  onNavigateToSearch,
  onApplyPreset,
  activePreset,
  onOpenDesignGuide,
  onWeekChange,
  onMoodChange,
}) => {
  const [currentWeek, setCurrentWeek] = useState<number>(1);
  const [showInactiveWeeks, setShowInactiveWeeks] = useState<boolean>(true);
  const [selectedSectionId, setSelectedSectionId] = useState<string>('sec-cs101-01');
  const [rightPanelTab, setRightPanelTab] = useState<'inspector' | 'quick-sim'>('inspector');
  const [previewSectionId, setPreviewSectionId] = useState<string | null>(null);

  const selectedSection = useMemo(() => {
    return (
      enrolledSections.find((s) => s.id === selectedSectionId) ||
      allSections.find((s) => s.id === selectedSectionId) ||
      enrolledSections[0] ||
      allSections[0]
    );
  }, [enrolledSections, allSections, selectedSectionId]);

  const previewSection = useMemo(() => {
    if (!previewSectionId) return null;
    return allSections.find((s) => s.id === previewSectionId) || null;
  }, [allSections, previewSectionId]);

  const previewConflict = useMemo(() => {
    if (!previewSection) return { hasConflict: false };
    return detectScheduleConflict(previewSection, enrolledSections);
  }, [previewSection, enrolledSections]);

  useEffect(() => {
    onWeekChange?.(currentWeek);
  }, [currentWeek, onWeekChange]);

  useEffect(() => {
    if (previewConflict.hasConflict) {
      onMoodChange?.('conflict');
    } else if (selectedSection) {
      onMoodChange?.(selectedSection.category);
    } else {
      onMoodChange?.('normal');
    }
  }, [previewConflict.hasConflict, selectedSection, onMoodChange]);

  // Calculate summary metrics
  const totalCredits = useMemo(
    () => enrolledSections.reduce((acc, s) => acc + s.credits, 0),
    [enrolledSections]
  );

  const activeSlotsCount = useMemo(() => {
    let count = 0;
    enrolledSections.forEach((sec) => {
      sec.schedules.forEach((slot) => {
        if (isScheduleActiveInWeek(slot, currentWeek)) count++;
      });
    });
    return count;
  }, [enrolledSections, currentWeek]);

  const weeklyHours = useMemo(() => {
    let hours = 0;
    enrolledSections.forEach((sec) => {
      sec.schedules.forEach((slot) => {
        if (isScheduleActiveInWeek(slot, currentWeek)) {
          hours += slot.endPeriod - slot.startPeriod + 1;
        }
      });
    });
    return hours;
  }, [enrolledSections, currentWeek]);

  // Organize slots by day (1..5) and starting period (1..10)
  const dayScheduleMap = useMemo(() => {
    const map: Record<number, PlacedSlot[]> = { 1: [], 2: [], 3: [], 4: [], 5: [] };
    enrolledSections.forEach((section) => {
      section.schedules.forEach((slot) => {
        const isActive = isScheduleActiveInWeek(slot, currentWeek);
        if (isActive || showInactiveWeeks) {
          if (map[slot.dayOfWeek]) {
            map[slot.dayOfWeek].push({
              section,
              slot,
              isActiveThisWeek: isActive,
            });
          }
        }
      });
    });
    return map;
  }, [enrolledSections, currentWeek, showInactiveWeeks]);

  // Candidate sections not yet enrolled for quick preview
  const candidateSections = useMemo(() => {
    const enrolledIds = new Set(enrolledSections.map((s) => s.id));
    return allSections.filter((s) => !enrolledIds.has(s.id));
  }, [allSections, enrolledSections]);

  // Helper to check if a period in a day is covered by a multi-period slot that started earlier
  const getSlotAtDayPeriod = (day: number, period: number) => {
    const slots = dayScheduleMap[day] || [];
    const startingHere = slots.find((item) => item.slot.startPeriod === period);
    const coveredByEarlier = slots.find(
      (item) => item.slot.startPeriod < period && item.slot.endPeriod >= period
    );
    return { startingHere, coveredByEarlier };
  };

  // Helper to check if previewSection starts at or covers (day, period)
  const getPreviewAtDayPeriod = (day: number, period: number) => {
    if (!previewSection) return null;
    const slot = previewSection.schedules.find(
      (s) => s.dayOfWeek === day && s.startPeriod === period
    );
    if (!slot) return null;
    return { section: previewSection, slot, conflict: previewConflict };
  };

  const renderPeriodBlock = (periods: typeof PERIOD_TIMES, blockTitle: string, blockSubtitle: string) => {
    return (
      <React.Fragment key={blockTitle}>
        {/* Time-of-day section divider bar */}
        <tr className="bg-[#EFECE6]/75 dark:bg-[#181B22] border-y border-[#E2DDD5] dark:border-[#262A34]">
          <td
            colSpan={6}
            className="px-4 py-1.5 text-[11px] font-medium tracking-wider text-[#6E6A63] dark:text-[#9CA3AF]"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono-tabular">{blockTitle}</span>
              <span className="text-[#8C867E] dark:text-[#6B7280]">{blockSubtitle}</span>
            </div>
          </td>
        </tr>

        {periods.map((p) => (
          <tr
            key={p.period}
            className="border-b border-[#EAE5DC] dark:border-[#1F242D] group/row transition-colors"
          >
            {/* Left Period Column */}
            <td className="w-24 py-3 px-3 bg-[#F5F2EC]/80 dark:bg-[#14171D] border-r border-[#E2DDD5] dark:border-[#262A34] align-top select-none">
              <div className="flex flex-col items-center justify-center text-center">
                <span className="font-mono-tabular text-sm font-semibold text-[#292524] dark:text-[#E5E7EB]">
                  {p.label}
                </span>
                <span className="font-mono-tabular text-[11px] text-[#78716C] dark:text-[#9CA3AF] mt-0.5">
                  {p.start}
                </span>
                <span className="font-mono-tabular text-[10px] text-[#A8A29E] dark:text-[#6B7280]">
                  {p.end}
                </span>
              </div>
            </td>

            {/* Monday - Friday Cells */}
            {[1, 2, 3, 4, 5].map((day) => {
              const { startingHere, coveredByEarlier } = getSlotAtDayPeriod(day, p.period);
              const previewHere = getPreviewAtDayPeriod(day, p.period);

              // If covered by an earlier multi-row enrolled course, skip rendering `<td>`
              if (coveredByEarlier) {
                return null;
              }

              if (startingHere) {
                const span =
                  startingHere.slot.endPeriod - startingHere.slot.startPeriod + 1;
                const theme = CATEGORY_THEMES[startingHere.section.category];
                const isSelected = selectedSection?.id === startingHere.section.id;

                // Check if previewSection conflicts right on top of this enrolled slot
                const hasPreviewConflictHere =
                  previewSection &&
                  previewSection.schedules.some(
                    (ps) =>
                      ps.dayOfWeek === day &&
                      ps.startPeriod <= startingHere.slot.endPeriod &&
                      ps.endPeriod >= startingHere.slot.startPeriod
                  );

                return (
                  <td
                    key={day}
                    rowSpan={span}
                    className="p-1.5 align-top border-r border-[#EAE5DC] dark:border-[#1F242D] last:border-r-0 relative w-[18.5%]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSectionId(startingHere.section.id);
                        setRightPanelTab('inspector');
                      }}
                      className={`w-full h-full min-h-[108px] text-left rounded-lg border transition-all duration-150 flex flex-col justify-between p-3 relative overflow-hidden cursor-pointer ${
                        theme.cardBg
                      } ${theme.cardBorder} ${theme.cardHoverBorder} ${
                        isSelected
                          ? 'ring-2 ring-[#9A3412]/70 dark:ring-[#EA580C]/80 shadow-sm'
                          : 'hover:shadow-sm'
                      } ${!startingHere.isActiveThisWeek ? 'opacity-50 saturate-50' : ''}`}
                    >
                      {/* Top hairline color rule (replaces cliché left border) */}
                      <div
                        className={`absolute top-0 left-0 right-0 h-1 ${theme.topAccentBar}`}
                      />

                      {/* Header row: Course Code + Credits / Status */}
                      <div>
                        <div className="flex items-center justify-between gap-1.5 pt-0.5">
                          <span
                            className={`font-mono-tabular text-[11px] font-semibold tracking-tight ${theme.codeText}`}
                          >
                            {startingHere.section.sectionCode}
                          </span>
                          <span
                            className={`font-mono-tabular text-[11px] ${theme.metaText}`}
                          >
                            {startingHere.section.credits.toFixed(1)} 学分
                          </span>
                        </div>

                        {/* Course Title */}
                        <div
                          className={`font-semibold text-sm leading-snug mt-1 ${theme.titleText}`}
                        >
                          {startingHere.section.courseName}
                        </div>

                        {/* Instructor & Room */}
                        <div className={`text-xs mt-1 ${theme.metaText}`}>
                          <span>{startingHere.section.instructor.name}</span>
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono-tabular font-medium">
                            {startingHere.slot.room}
                          </span>
                        </div>
                      </div>

                      {/* Footer Metadata */}
                      <div
                        className={`pt-2 mt-2 border-t border-black/5 dark:border-white/5 flex items-center justify-between text-[11px] ${theme.metaText}`}
                      >
                        <span className="font-mono-tabular">
                          {startingHere.slot.startPeriod}–{startingHere.slot.endPeriod}节 ·{' '}
                          {startingHere.slot.startWeek}–{startingHere.slot.endWeek}
                          {startingHere.slot.weekType === 'odd'
                            ? '单周'
                            : startingHere.slot.weekType === 'even'
                            ? '双周'
                            : '周'}
                        </span>
                        {!startingHere.isActiveThisWeek && (
                          <span className="text-[10px] font-medium text-[#9A3412] dark:text-[#FDBA74]">
                            非本周
                          </span>
                        )}
                      </div>

                      {/* Live Conflict Overlay when previewing a conflicting candidate course */}
                      {hasPreviewConflictHere && previewSection && (
                        <div className="absolute inset-0 bg-hatch-conflict bg-[#FEF2F2]/95 dark:bg-[#3B1219]/95 border-2 border-dashed border-[#DC2626] rounded-lg p-2.5 flex flex-col justify-between z-10">
                          <div className="flex items-center gap-1.5 text-[#DC2626] dark:text-[#F87171] text-xs font-semibold">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>时段冲突拦截</span>
                          </div>
                          <div className="text-[11px] text-[#7F1D1D] dark:text-[#FECACA] leading-tight">
                            候选《{previewSection.courseName}》与当前《
                            {startingHere.section.courseName}》在 {DAY_NAMES[day].short}{' '}
                            {startingHere.slot.startPeriod}–{startingHere.slot.endPeriod} 节重叠
                          </div>
                          <div className="font-mono-tabular text-[10px] text-[#991B1B] dark:text-[#FCA5A5]">
                            SQL STATE: 23P01 EXCLUSION
                          </div>
                        </div>
                      )}
                    </button>
                  </td>
                );
              }

              // If a non-conflicting preview starts here, render Ghost Preview Slot
              if (previewHere && !previewHere.conflict.hasConflict) {
                const span = previewHere.slot.endPeriod - previewHere.slot.startPeriod + 1;
                return (
                  <td
                    key={day}
                    rowSpan={span}
                    className="p-1.5 align-top border-r border-[#EAE5DC] dark:border-[#1F242D] last:border-r-0 w-[18.5%]"
                  >
                    <div className="w-full h-full min-h-[108px] rounded-lg border-2 border-dashed border-[#15803D] dark:border-[#4ADE80] bg-[#F0FDF4]/90 dark:bg-[#11261B]/90 p-3 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between text-[11px] font-semibold text-[#15803D] dark:text-[#4ADE80]">
                          <span className="font-mono-tabular">
                            预览 · {previewHere.section.sectionCode}
                          </span>
                          <span>可加入课表</span>
                        </div>
                        <div className="font-semibold text-sm text-[#14532D] dark:text-[#DCFCE7] mt-1">
                          {previewHere.section.courseName}
                        </div>
                        <div className="text-xs text-[#166534] dark:text-[#86EFAC] mt-0.5">
                          {previewHere.section.instructor.name} · {previewHere.slot.room}
                        </div>
                      </div>
                      <div className="text-[11px] font-mono-tabular text-[#15803D] dark:text-[#4ADE80]">
                        无冲突 · 点击右侧立即选课
                      </div>
                    </div>
                  </td>
                );
              }

              // Empty timetable cell with subtle hover cue
              return (
                <td
                  key={day}
                  className="p-1.5 h-[62px] align-top border-r border-[#EAE5DC] dark:border-[#1F242D] last:border-r-0 w-[18.5%] group/cell relative hover:bg-[#F3EFE8]/60 dark:hover:bg-[#191D26]/60 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setRightPanelTab('quick-sim');
                    }}
                    title={`查看 ${DAY_NAMES[day].short} 第 ${p.label} 节可选课程`}
                    className="w-full h-full rounded opacity-0 group-hover/cell:opacity-100 transition-opacity flex items-center justify-center text-[11px] text-[#A8A29E] dark:text-[#6B7280] hover:text-[#78716C] cursor-pointer"
                  >
                    <span className="font-mono-tabular">
                      {DAY_NAMES[day].short} {p.label}节 · 空闲
                    </span>
                  </button>
                </td>
              );
            })}
          </tr>
        ))}
      </React.Fragment>
    );
  };

  return (
    <div className="space-y-6">
      {/* Page Header & Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E2DDD5] dark:border-[#262A34]">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono-tabular tracking-wider text-[#78716C] dark:text-[#9CA3AF]">
            <span>STUDENT WORKSPACE</span>
            <span aria-hidden="true">/</span>
            <span>TIMETABLE MATRIX</span>
            <span aria-hidden="true">·</span>
            <span>{STUDENT_PROFILE.currentTerm}</span>
          </div>
          <div className="mt-2 flex flex-wrap items-baseline gap-4">
            <h1 className="text-3xl sm:text-4xl font-serif-editorial font-bold tracking-tight text-[#1C1917] dark:text-[#F5F5F4]">
              我的课表
            </h1>
            <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
              按教学周检视课程时段分布、教室坐标与实时选课冲突状态。
            </p>
          </div>
        </div>

        {/* Right Controls: Preset Switcher + Design Guide + Go to Course Selection */}
        <div className="flex flex-wrap items-center gap-2.5 no-print">
          {/* Interactive Demo Density Switcher */}
          <div
            role="group"
            aria-label="课表数据密度预设"
            className="flex items-center bg-[#EDE9E0] dark:bg-[#181B22] p-1 rounded-lg border border-[#DED8CD] dark:border-[#262A34]"
          >
            <button
              type="button"
              onClick={() => onApplyPreset('full')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePreset === 'full'
                  ? 'bg-[#FAF8F5] dark:bg-[#262B36] text-[#1C1917] dark:text-white shadow-xs'
                  : 'text-[#57534E] dark:text-[#9CA3AF] hover:text-[#1C1917] dark:hover:text-white'
              }`}
            >
              充实课表 (6门示范)
            </button>
            <button
              type="button"
              onClick={() => onApplyPreset('single-cs101')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePreset === 'single-cs101'
                  ? 'bg-[#FAF8F5] dark:bg-[#262B36] text-[#1C1917] dark:text-white shadow-xs'
                  : 'text-[#57534E] dark:text-[#9CA3AF] hover:text-[#1C1917] dark:hover:text-white'
              }`}
            >
              原图单课对比 (仅CS101)
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenDesignGuide}
            className="px-3.5 py-2 text-xs font-medium text-[#9A3412] dark:text-[#FDBA74] bg-[#FFF7ED] dark:bg-[#2A1810] border border-[#FED7AA] dark:border-[#5C2B16] rounded-lg hover:bg-[#FFEDD5] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>视觉改造说明 & Astro/Django 源码</span>
          </button>

          <button
            type="button"
            onClick={onNavigateToSearch}
            className="px-4 py-2 text-xs font-medium text-white bg-[#1C1917] dark:bg-[#EA580C] hover:bg-[#292524] dark:hover:bg-[#C2410C] rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>去选课检索</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 4-Column Academic Summary Ledger Strip (Solves the "too plain header" problem) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-[#FAF8F5]/85 dark:bg-[#14171D]/85 backdrop-blur-xs border border-[#DFD9CE] dark:border-[#262A34] rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[#E6E1D8] dark:divide-[#262A34]">
        {/* Metric 1: Enrolled Credits */}
        <div className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-[#78716C] dark:text-[#9CA3AF]">
            <span>本学期已选学分负荷</span>
            <span className="font-mono-tabular">上限 {STUDENT_PROFILE.maxTermCredits}</span>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <div className="font-mono-tabular text-2xl font-bold text-[#1C1917] dark:text-[#F5F5F4]">
              {totalCredits.toFixed(1)}
              <span className="text-xs font-normal text-[#78716C] dark:text-[#9CA3AF] ml-1.5">
                学分 · {enrolledSections.length} 门课程
              </span>
            </div>
          </div>
          <div className="mt-2.5 w-full h-1.5 bg-[#EAE5DC] dark:bg-[#262A34] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#9A3412] dark:bg-[#EA580C] transition-all duration-200"
              style={{
                width: `${Math.min(100, (totalCredits / STUDENT_PROFILE.maxTermCredits) * 100)}%`,
              }}
            />
          </div>
        </div>

        {/* Metric 2: Weekly Active Sessions */}
        <div className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-[#78716C] dark:text-[#9CA3AF]">
            <span>第 {currentWeek} 周排课密度</span>
            <span className="font-mono-tabular">
              {currentWeek % 2 === 1 ? '单周教学' : '双周教学'}
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono-tabular text-2xl font-bold text-[#1C1917] dark:text-[#F5F5F4]">
              {activeSlotsCount}
            </span>
            <span className="text-xs text-[#78716C] dark:text-[#9CA3AF]">
              个上课时段 · 共 <strong className="font-mono-tabular text-[#1C1917] dark:text-white">{weeklyHours}</strong> 标准学时
            </span>
          </div>
          <div className="mt-2 text-[11px] text-[#57534E] dark:text-[#9CA3AF]">
            含核心课 {enrolledSections.filter((s) => s.category === 'core').length} 门 · 实验与数理{' '}
            {enrolledSections.filter((s) => s.category !== 'core').length} 门
          </div>
        </div>

        {/* Metric 3: Next Upcoming Class Spotlight */}
        <div className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-[#78716C] dark:text-[#9CA3AF]">
            <span>首节核心导览</span>
            <span className="font-mono-tabular text-[#9A3412] dark:text-[#FB923C]">
              周一 08:00
            </span>
          </div>
          <div className="mt-1.5">
            <div className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F5F4] truncate">
              CS101 数据库原理 (李明)
            </div>
            <div className="text-xs text-[#57534E] dark:text-[#9CA3AF] mt-0.5 font-mono-tabular">
              第五教学楼 · 教五-302 · 第 1–2 节
            </div>
          </div>
          <div className="mt-2 text-[11px] text-[#78716C] dark:text-[#9CA3AF]">
            教材：《Database System Concepts 7th》
          </div>
        </div>

        {/* Metric 4: Conflict Integrity Check */}
        <div className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-[#78716C] dark:text-[#9CA3AF]">
            <span>数据库事务与冲突校验</span>
            <span className="font-mono-tabular">PostgreSQL 16</span>
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            {previewConflict.hasConflict ? (
              <>
                <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0" />
                <span className="text-sm font-semibold text-[#DC2626] dark:text-[#F87171]">
                  检测到候选课程时段冲突
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80] shrink-0" />
                <span className="text-sm font-semibold text-[#15803D] dark:text-[#4ADE80]">
                  0 冲突 · 时间矩阵约束正常
                </span>
              </>
            )}
          </div>
          <div className="mt-2 text-[11px] font-mono-tabular text-[#78716C] dark:text-[#9CA3AF] truncate">
            {previewConflict.hasConflict
              ? previewConflict.reason
              : '支持右侧悬停模拟选课与冲突高亮'}
          </div>
        </div>
      </div>

      {/* Main Split Workspace: Left 9-col Timetable Grid + Right 3-col Contextual Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left/Center: Timetable Container */}
        <div className="xl:col-span-8 2xl:col-span-9 bg-[#FAF8F5]/82 dark:bg-[#14171D]/82 backdrop-blur-xs border border-[#DFD9CE] dark:border-[#262A34] rounded-xl overflow-hidden">
          {/* Timetable Toolbar */}
          <div className="p-4 border-b border-[#E6E1D8] dark:border-[#262A34] flex flex-wrap items-center justify-between gap-4 bg-[#F5F2EC]/60 dark:bg-[#181B22]">
            {/* Week Selector & Stepper */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentWeek((w) => Math.max(1, w - 1))}
                disabled={currentWeek <= 1}
                aria-label="上一周"
                className="w-8 h-8 rounded-lg border border-[#D6D0C4] dark:border-[#2E3440] bg-[#FAF8F5] dark:bg-[#1F242D] flex items-center justify-center text-[#44403C] dark:text-[#D1D5DB] hover:bg-[#EDE9E0] disabled:opacity-40 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="relative">
                <select
                  aria-label="选择教学周"
                  value={currentWeek}
                  onChange={(e) => setCurrentWeek(Number(e.target.value))}
                  className="appearance-none bg-[#FAF8F5] dark:bg-[#1F242D] border border-[#D6D0C4] dark:border-[#2E3440] rounded-lg px-3.5 py-1.5 pr-8 text-xs font-semibold font-mono-tabular text-[#1C1917] dark:text-[#F5F5F4] focus:outline-none focus:border-[#9A3412] cursor-pointer"
                >
                  {Array.from({ length: 16 }, (_, idx) => idx + 1).map((w) => (
                    <option key={w} value={w}>
                      第 {w} 周 ({w % 2 === 1 ? '单周' : '双周'})
                    </option>
                  ))}
                </select>
                <ChevronRight className="w-3.5 h-3.5 rotate-90 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-[#78716C]" />
              </div>

              <button
                type="button"
                onClick={() => setCurrentWeek((w) => Math.min(16, w + 1))}
                disabled={currentWeek >= 16}
                aria-label="下一周"
                className="w-8 h-8 rounded-lg border border-[#D6D0C4] dark:border-[#2E3440] bg-[#FAF8F5] dark:bg-[#1F242D] flex items-center justify-center text-[#44403C] dark:text-[#D1D5DB] hover:bg-[#EDE9E0] disabled:opacity-40 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <span className="hidden sm:inline-block text-xs text-[#78716C] dark:text-[#9CA3AF] ml-2 font-mono-tabular">
                2026-2027 秋季 · 第 {currentWeek} 周 · {activeSlotsCount} 个时段
              </span>
            </div>

            {/* Category Color Legend (Clean unboxed text + 8px square architectural swatches) */}
            <div className="hidden 2xl:flex items-center gap-4 text-xs text-[#57534E] dark:text-[#9CA3AF]">
              {(Object.keys(CATEGORY_THEMES) as Array<keyof typeof CATEGORY_THEMES>).map(
                (key) => {
                  const item = CATEGORY_THEMES[key];
                  return (
                    <div key={key} className="flex items-center gap-1.5">
                      <span className={`w-2.5 h-2.5 rounded-xs ${item.swatchBg}`} />
                      <span>{item.label}</span>
                    </div>
                  );
                }
              )}
            </div>

            {/* Right Controls: Inactive Week Toggle + Print */}
            <div className="flex items-center gap-2.5 no-print">
              <button
                type="button"
                onClick={() => setShowInactiveWeeks((prev) => !prev)}
                className={`px-3 py-1.5 text-xs rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  showInactiveWeeks
                    ? 'bg-[#EDE9E0] dark:bg-[#262B36] border-[#D6D0C4] dark:border-[#374151] text-[#1C1917] dark:text-[#F3F4F6]'
                    : 'bg-transparent border-[#E2DDD5] dark:border-[#262A34] text-[#78716C] dark:text-[#9CA3AF]'
                }`}
              >
                {showInactiveWeeks ? '显示非本周课程 (半透明)' : '仅显示本周生效课程'}
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#D6D0C4] dark:border-[#2E3440] bg-[#FAF8F5] dark:bg-[#1F242D] text-[#1C1917] dark:text-[#E5E7EB] hover:bg-[#EDE9E0] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>打印 / 导出 PDF</span>
              </button>
            </div>
          </div>

          {/* Timetable Matrix Table */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[760px] table-fixed">
              <thead>
                <tr className="bg-[#F2EFE9] dark:bg-[#181B22] border-b border-[#E2DDD5] dark:border-[#262A34]">
                  <th className="w-24 py-3 px-3 text-center text-xs font-medium text-[#78716C] dark:text-[#9CA3AF] border-r border-[#E2DDD5] dark:border-[#262A34]">
                    节次 / 时间
                  </th>
                  {[1, 2, 3, 4, 5].map((day) => {
                    const daySlotsCount = (dayScheduleMap[day] || []).filter(
                      (s) => s.isActiveThisWeek
                    ).length;
                    return (
                      <th
                        key={day}
                        className="py-3 px-3.5 text-left border-r border-[#E2DDD5] dark:border-[#262A34] last:border-r-0"
                      >
                        <div className="flex items-baseline justify-between">
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F5F4]">
                              {DAY_NAMES[day].short}
                            </span>
                            <span className="font-mono-tabular text-[10px] text-[#8C867E] dark:text-[#6B7280]">
                              {DAY_NAMES[day].en}
                            </span>
                          </div>
                          <span className="font-mono-tabular text-[11px] text-[#78716C] dark:text-[#9CA3AF]">
                            {daySlotsCount > 0 ? `${daySlotsCount} 时段` : '无课'}
                          </span>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {/* Morning Periods 01 - 04 */}
                {renderPeriodBlock(
                  PERIOD_TIMES.slice(0, 4),
                  'MORNING SESSION · 上午时段 (01–04 节)',
                  '08:00 – 11:40'
                )}

                {/* Afternoon Periods 05 - 08 */}
                {renderPeriodBlock(
                  PERIOD_TIMES.slice(4, 8),
                  'AFTERNOON SESSION · 下午时段 (05–08 节) · 11:40–14:00 午间休整',
                  '14:00 – 17:40'
                )}

                {/* Evening Periods 09 - 10 */}
                {renderPeriodBlock(
                  PERIOD_TIMES.slice(8, 10),
                  'EVENING SEMINAR & LAB · 晚间研修时段 (09–10 节)',
                  '19:00 – 20:40'
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Contextual Inspector & Live Simulator Panel (3-4 cols on xl) */}
        <div className="xl:col-span-4 2xl:col-span-3 bg-[#FAF8F5]/82 dark:bg-[#14171D]/82 backdrop-blur-xs border border-[#DFD9CE] dark:border-[#262A34] rounded-xl overflow-hidden sticky top-6 no-print">
          {/* Inspector Mode Switch Tabs */}
          <div className="grid grid-cols-2 p-1.5 bg-[#EFECE6] dark:bg-[#181B22] border-b border-[#E2DDD5] dark:border-[#262A34]">
            <button
              type="button"
              onClick={() => {
                setRightPanelTab('inspector');
                setPreviewSectionId(null);
              }}
              className={`py-2 px-3 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                rightPanelTab === 'inspector'
                  ? 'bg-[#FAF8F5] dark:bg-[#242936] text-[#1C1917] dark:text-white shadow-xs'
                  : 'text-[#57534E] dark:text-[#9CA3AF] hover:text-[#1C1917]'
              }`}
            >
              课程详情与库表映射
            </button>
            <button
              type="button"
              onClick={() => setRightPanelTab('quick-sim')}
              className={`py-2 px-3 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                rightPanelTab === 'quick-sim'
                  ? 'bg-[#FAF8F5] dark:bg-[#242936] text-[#1C1917] dark:text-white shadow-xs'
                  : 'text-[#57534E] dark:text-[#9CA3AF] hover:text-[#1C1917]'
              }`}
            >
              模拟排课与冲突测试 ({candidateSections.length})
            </button>
          </div>

          {rightPanelTab === 'inspector' && selectedSection ? (
            <div className="p-5 space-y-5">
              {/* Selected Course Header */}
              <div>
                <div className="flex items-center justify-between text-xs font-mono-tabular text-[#9A3412] dark:text-[#FB923C]">
                  <span>{selectedSection.sectionCode}</span>
                  <span>{selectedSection.categoryLabel}</span>
                </div>
                <h2 className="text-lg font-serif-editorial font-bold text-[#1C1917] dark:text-[#F5F5F4] mt-1">
                  {selectedSection.courseName}
                </h2>
                <p className="text-xs text-[#78716C] dark:text-[#9CA3AF] font-mono-tabular">
                  {selectedSection.englishName}
                </p>
              </div>

              {/* Key Attributes List */}
              <div className="space-y-2.5 pt-3 border-t border-[#E6E1D8] dark:border-[#262A34] text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#78716C] dark:text-[#9CA3AF] flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" />
                    <span>授课教师</span>
                  </span>
                  <span className="font-medium text-[#1C1917] dark:text-[#E5E7EB]">
                    {selectedSection.instructor.name} {selectedSection.instructor.title} ·{' '}
                    {selectedSection.instructor.office}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[#78716C] dark:text-[#9CA3AF] flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>学分 / 周学时</span>
                  </span>
                  <span className="font-mono-tabular font-medium text-[#1C1917] dark:text-[#E5E7EB]">
                    {selectedSection.credits.toFixed(1)} 学分 · {selectedSection.hoursPerWeek} 学时/周
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[#78716C] dark:text-[#9CA3AF] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>期末考核安排</span>
                  </span>
                  <span className="font-mono-tabular text-[#1C1917] dark:text-[#E5E7EB]">
                    {selectedSection.examMode}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[#78716C] dark:text-[#9CA3AF] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    <span>考核时间</span>
                  </span>
                  <span className="font-mono-tabular text-[#57534E] dark:text-[#9CA3AF]">
                    {selectedSection.examTime}
                  </span>
                </div>
              </div>

              {/* Schedule Slots Breakdown */}
              <div className="pt-3 border-t border-[#E6E1D8] dark:border-[#262A34]">
                <div className="text-xs font-medium text-[#57534E] dark:text-[#9CA3AF] mb-2">
                  上课时间与教室坐标
                </div>
                <div className="space-y-1.5">
                  {selectedSection.schedules.map((slot, i) => (
                    <div
                      key={i}
                      className="p-2.5 rounded-lg bg-[#F3EFE8] dark:bg-[#1B1F28] border border-[#E2DDD5] dark:border-[#2A303C] flex items-center justify-between text-xs"
                    >
                      <span className="font-mono-tabular text-[#1C1917] dark:text-[#E5E7EB]">
                        {formatScheduleSlotText(slot)}
                      </span>
                      <span className="font-mono-tabular text-[#9A3412] dark:text-[#FB923C] flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {slot.room}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Grading Weight Distribution Bar */}
              <div className="pt-3 border-t border-[#E6E1D8] dark:border-[#262A34]">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-[#57534E] dark:text-[#9CA3AF]">
                    成绩评定权重构成
                  </span>
                  <span className="font-mono-tabular text-[11px] text-[#78716C]">
                    总评 100%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full overflow-hidden flex bg-[#E6E1D8] dark:bg-[#262A34]">
                  <div
                    style={{ width: `${selectedSection.gradingWeights.attendanceAndHomework}%` }}
                    className="bg-[#D97706]"
                    title="平时与作业"
                  />
                  <div
                    style={{ width: `${selectedSection.gradingWeights.labProject}%` }}
                    className="bg-[#1D4ED8]"
                    title="实验与大作业"
                  />
                  <div
                    style={{ width: `${selectedSection.gradingWeights.finalExam}%` }}
                    className="bg-[#9A3412]"
                    title="期末考核"
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#78716C] dark:text-[#9CA3AF] mt-1.5 font-mono-tabular">
                  <span>平时 {selectedSection.gradingWeights.attendanceAndHomework}%</span>
                  <span>·</span>
                  <span>实验 {selectedSection.gradingWeights.labProject}%</span>
                  <span>·</span>
                  <span>期末 {selectedSection.gradingWeights.finalExam}%</span>
                </div>
              </div>

              {/* Course Syllabus Summary */}
              <div className="pt-3 border-t border-[#E6E1D8] dark:border-[#262A34]">
                <div className="text-xs font-medium text-[#57534E] dark:text-[#9CA3AF] mb-1">
                  课程简介与先修关系
                </div>
                <p className="text-xs text-[#44403C] dark:text-[#D1D5DB] leading-relaxed">
                  {selectedSection.description}
                </p>
              </div>

              {/* Django ORM / SQL Reference Box */}
              <div className="p-3 rounded-lg bg-[#1C1917] text-[#E7E5E4] font-mono-tabular text-[11px] space-y-1">
                <div className="text-[#A8A29E] flex items-center justify-between">
                  <span>Django ORM 关联查询对应</span>
                  <span>models.py</span>
                </div>
                <div className="text-[#FDBA74] break-all leading-relaxed">
                  {selectedSection.djangoModelHint}
                </div>
              </div>

              {/* Action Footer: Drop or Enroll */}
              <div className="pt-2">
                {enrolledSections.some((s) => s.id === selectedSection.id) ? (
                  <button
                    type="button"
                    onClick={() => onDrop(selectedSection.id)}
                    className="w-full py-2 px-4 rounded-lg border border-[#FECACA] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#2C1215] text-[#DC2626] dark:text-[#FCA5A5] hover:bg-[#FEE2E2] text-xs font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>退选该教学班 ({selectedSection.sectionCode})</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onEnroll(selectedSection.id)}
                    className="w-full py-2 px-4 rounded-lg bg-[#1C1917] dark:bg-[#EA580C] text-white text-xs font-medium hover:bg-[#292524] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>加入我的课表</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Quick Enrollment & Conflict Simulator Tab */
            <div className="p-4 space-y-4">
              <div className="p-3 rounded-lg bg-[#F3EFE8] dark:bg-[#1B1F28] border border-[#E2DDD5] dark:border-[#262A34] text-xs text-[#57534E] dark:text-[#9CA3AF] leading-relaxed">
                <div className="font-semibold text-[#1C1917] dark:text-[#F5F5F4] flex items-center gap-1.5 mb-1">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#9A3412]" />
                  <span>实时排课沙盒 (Hover / 点击预览)</span>
                </div>
                将鼠标悬停或点击下方待选教学班，左侧课表将实时渲染<strong>虚线候选框</strong>或<strong>红色斜纹冲突拦截框</strong>。
              </div>

              <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
                {candidateSections.map((sec) => {
                  const conflict = detectScheduleConflict(sec, enrolledSections);
                  const isPreviewing = previewSectionId === sec.id;

                  return (
                    <div
                      key={sec.id}
                      onMouseEnter={() => setPreviewSectionId(sec.id)}
                      onMouseLeave={() => setPreviewSectionId(null)}
                      className={`p-3.5 rounded-lg border transition-all ${
                        isPreviewing
                          ? 'bg-[#FFF7ED] dark:bg-[#261B14] border-[#9A3412] dark:border-[#EA580C]'
                          : 'bg-[#FAF8F5] dark:bg-[#181B22] border-[#E2DDD5] dark:border-[#262A34]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono-tabular font-semibold text-[#9A3412] dark:text-[#FB923C]">
                          {sec.sectionCode}
                        </span>
                        <span className="font-mono-tabular text-[#78716C] dark:text-[#9CA3AF]">
                          {sec.credits.toFixed(1)} 学分 · 余量 {sec.capacity - sec.enrolledCount}
                        </span>
                      </div>

                      <div className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F5F4] mt-1">
                        {sec.courseName}
                      </div>

                      <div className="text-xs text-[#57534E] dark:text-[#9CA3AF] mt-1">
                        {sec.instructor.name} ·{' '}
                        {sec.schedules.map((s) => formatScheduleSlotText(s)).join(' / ')}
                      </div>

                      {/* Conflict or Available State */}
                      <div className="mt-3 pt-2.5 border-t border-[#EAE5DC] dark:border-[#262A34] flex items-center justify-between gap-2">
                        {conflict.hasConflict ? (
                          <span className="text-[11px] text-[#DC2626] dark:text-[#F87171] flex items-center gap-1 font-medium">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{conflict.reason}</span>
                          </span>
                        ) : (
                          <span className="text-[11px] text-[#15803D] dark:text-[#4ADE80] flex items-center gap-1 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>时段无冲突 · 可选</span>
                          </span>
                        )}

                        <button
                          type="button"
                          disabled={conflict.hasConflict}
                          onClick={() => {
                            onEnroll(sec.id);
                            setPreviewSectionId(null);
                          }}
                          className={`px-3 py-1 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                            conflict.hasConflict
                              ? 'bg-[#EAE5DC] dark:bg-[#262A34] text-[#A8A29E] dark:text-[#6B7280] cursor-not-allowed'
                              : 'bg-[#1C1917] dark:bg-[#EA580C] text-white hover:bg-[#292524]'
                          }`}
                        >
                          {conflict.hasConflict ? '冲突禁选' : '选入课表'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
