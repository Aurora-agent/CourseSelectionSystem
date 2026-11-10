import React, { useState, useMemo } from 'react';
import {
  Search,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Trash2,
  RotateCcw,
  Database,
} from 'lucide-react';
import {
  CourseCategory,
  CourseSection,
  PERIOD_TIMES,
  STUDENT_PROFILE,
} from '../data/mockAcademicData';
import {
  CATEGORY_THEMES,
  DAY_NAMES,
  detectScheduleConflict,
  formatScheduleSlotText,
} from '../utils/scheduleHelpers';

interface CourseSearchViewProps {
  allSections: CourseSection[];
  enrolledSections: CourseSection[];
  onEnroll: (sectionId: string) => void;
  onDrop: (sectionId: string) => void;
  onNavigateToTimetable: () => void;
}

export const CourseSearchView: React.FC<CourseSearchViewProps> = ({
  allSections,
  enrolledSections,
  onEnroll,
  onDrop,
  onNavigateToTimetable,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | CourseCategory>('all');
  const [selectedDay, setSelectedDay] = useState<number | 'all'>('all');
  const [hideConflicts, setHideConflicts] = useState<boolean>(false);
  const [hoveredSectionId, setHoveredSectionId] = useState<string | null>(null);

  const enrolledIdSet = useMemo(
    () => new Set(enrolledSections.map((s) => s.id)),
    [enrolledSections]
  );

  const totalCredits = useMemo(
    () => enrolledSections.reduce((sum, s) => sum + s.credits, 0),
    [enrolledSections]
  );

  const filteredSections = useMemo(() => {
    return allSections.filter((sec) => {
      if (selectedCategory !== 'all' && sec.category !== selectedCategory) return false;
      if (
        selectedDay !== 'all' &&
        !sec.schedules.some((slot) => slot.dayOfWeek === selectedDay)
      ) {
        return false;
      }
      if (hideConflicts && !enrolledIdSet.has(sec.id)) {
        const conflict = detectScheduleConflict(sec, enrolledSections);
        if (conflict.hasConflict) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchCode = sec.sectionCode.toLowerCase().includes(q);
        const matchName = sec.courseName.toLowerCase().includes(q);
        const matchInstructor = sec.instructor.name.toLowerCase().includes(q);
        const matchDept = sec.department.toLowerCase().includes(q);
        if (!matchCode && !matchName && !matchInstructor && !matchDept) return false;
      }
      return true;
    });
  }, [
    allSections,
    selectedCategory,
    selectedDay,
    hideConflicts,
    searchQuery,
    enrolledSections,
    enrolledIdSet,
  ]);

  const hoveredSection = useMemo(
    () => allSections.find((s) => s.id === hoveredSectionId) || null,
    [allSections, hoveredSectionId]
  );

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedDay('all');
    setHideConflicts(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E2DDD5] dark:border-[#262A34]">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono-tabular tracking-wider text-[#78716C] dark:text-[#9CA3AF]">
            <span>STUDENT WORKSPACE</span>
            <span aria-hidden="true">/</span>
            <span>COURSE ENROLLMENT & CONFLICT ENGINE</span>
          </div>
          <div className="mt-2 flex flex-wrap items-baseline gap-4">
            <h1 className="text-3xl sm:text-4xl font-serif-editorial font-bold tracking-tight text-[#1C1917] dark:text-[#F5F5F4]">
              教学班检索与选课
            </h1>
            <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
              实时校验学分上限、课容量余量与时间矩阵冲突（支持悬停右侧微缩课表预览）。
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-xs font-mono-tabular text-[#57534E] dark:text-[#9CA3AF]">
            已选 <strong className="text-[#1C1917] dark:text-white">{enrolledSections.length}</strong> 门 ·{' '}
            <strong className="text-[#9A3412] dark:text-[#FB923C]">{totalCredits.toFixed(1)}</strong> /{' '}
            {STUDENT_PROFILE.maxTermCredits} 学分
          </div>
          <button
            type="button"
            onClick={onNavigateToTimetable}
            className="px-4 py-2 text-xs font-medium text-white bg-[#1C1917] dark:bg-[#EA580C] rounded-lg hover:bg-[#292524] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            返回我的课表
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-[#FAF8F5] dark:bg-[#14171D] border border-[#DFD9CE] dark:border-[#262A34] rounded-xl p-4 space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索课程代码 (如 CS101)、课程名称、授课教师或开课院系..."
              className="w-full pl-10 pr-4 py-2 text-xs bg-[#F3EFE8] dark:bg-[#1B1F28] border border-[#DED8CD] dark:border-[#2A303C] rounded-lg text-[#1C1917] dark:text-[#F5F5F4] placeholder:text-[#8C867E] focus:outline-none focus:border-[#9A3412]"
            />
          </div>

          {/* Conflict Filter Toggle */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHideConflicts((prev) => !prev)}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                hideConflicts
                  ? 'bg-[#1C1917] dark:bg-[#EA580C] text-white border-transparent'
                  : 'bg-[#F3EFE8] dark:bg-[#1B1F28] text-[#44403C] dark:text-[#D1D5DB] border-[#DED8CD] dark:border-[#2A303C]'
              }`}
            >
              {hideConflicts ? '已过滤冲突课程' : '仅看无时间冲突教学班'}
            </button>

            <button
              type="button"
              onClick={resetFilters}
              className="px-3 py-2 text-xs text-[#78716C] hover:text-[#1C1917] dark:hover:text-white flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>重置筛选</span>
            </button>
          </div>
        </div>

        {/* Segmented Filter Row: Category + Day of Week */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#EAE5DC] dark:border-[#262A34]">
          {/* Category Segmented Controls */}
          <div className="flex flex-wrap items-center gap-1 bg-[#EDE9E0] dark:bg-[#181B22] p-1 rounded-lg">
            {[
              { id: 'all', label: '全部类别' },
              { id: 'core', label: '专业核心课' },
              { id: 'lab', label: '专业实践/选修' },
              { id: 'math', label: '数理基础课' },
              { id: 'general', label: '通识人文选修' },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id as 'all' | CourseCategory)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedCategory === cat.id
                    ? 'bg-[#FAF8F5] dark:bg-[#262B36] text-[#1C1917] dark:text-white shadow-xs'
                    : 'text-[#57534E] dark:text-[#9CA3AF] hover:text-[#1C1917]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Day of Week Filter */}
          <div className="flex items-center gap-1 bg-[#EDE9E0] dark:bg-[#181B22] p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setSelectedDay('all')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedDay === 'all'
                  ? 'bg-[#FAF8F5] dark:bg-[#262B36] text-[#1C1917] dark:text-white shadow-xs'
                  : 'text-[#57534E] dark:text-[#9CA3AF]'
              }`}
            >
              不限星期
            </button>
            {[1, 2, 3, 4, 5].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setSelectedDay(d)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedDay === d
                    ? 'bg-[#FAF8F5] dark:bg-[#262B36] text-[#1C1917] dark:text-white shadow-xs'
                    : 'text-[#57534E] dark:text-[#9CA3AF]'
                }`}
              >
                {DAY_NAMES[d].short}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Split: Left High-Density Course Table + Right Mini Timetable Occupancy Radar */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Course Catalog List (8-9 cols) */}
        <div className="xl:col-span-8 2xl:col-span-9 bg-[#FAF8F5] dark:bg-[#14171D] border border-[#DFD9CE] dark:border-[#262A34] rounded-xl overflow-hidden">
          {filteredSections.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <div className="text-base font-semibold text-[#1C1917] dark:text-[#F5F5F4]">
                未检索到符合筛选条件的教学班
              </div>
              <p className="text-xs text-[#78716C] dark:text-[#9CA3AF] max-w-md mx-auto">
                尝试放宽类别或冲突过滤条件，或清空搜索关键词查看本学期全部开设课程。
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 text-xs font-medium bg-[#1C1917] text-white rounded-lg cursor-pointer"
              >
                重置全部筛选条件
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#E6E1D8] dark:divide-[#262A34]">
              {filteredSections.map((sec) => {
                const isEnrolled = enrolledIdSet.has(sec.id);
                const conflict = detectScheduleConflict(sec, enrolledSections);
                const theme = CATEGORY_THEMES[sec.category];
                const remaining = sec.capacity - sec.enrolledCount;
                const fillPercent = Math.min(100, Math.round((sec.enrolledCount / sec.capacity) * 100));

                return (
                  <div
                    key={sec.id}
                    onMouseEnter={() => setHoveredSectionId(sec.id)}
                    onMouseLeave={() => setHoveredSectionId(null)}
                    className={`p-5 transition-colors hover:bg-[#F4F0E8]/70 dark:hover:bg-[#191D26] flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                      isEnrolled ? 'bg-[#FCFBF9] dark:bg-[#161B22]' : ''
                    }`}
                  >
                    {/* Left: Course Info & Metadata */}
                    <div className="space-y-1.5 flex-1 min-w-0">
                      {/* Unboxed clean metadata kicker */}
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className={`font-mono-tabular font-semibold ${theme.codeText}`}>
                          {sec.sectionCode}
                        </span>
                        <span aria-hidden="true" className="text-[#A8A29E]">
                          ·
                        </span>
                        <span className="text-[#57534E] dark:text-[#9CA3AF]">
                          {sec.categoryLabel}
                        </span>
                        <span aria-hidden="true" className="text-[#A8A29E]">
                          ·
                        </span>
                        <span className="text-[#78716C] dark:text-[#9CA3AF]">{sec.department}</span>
                        <span aria-hidden="true" className="text-[#A8A29E]">
                          ·
                        </span>
                        <span className="font-mono-tabular font-medium text-[#1C1917] dark:text-[#E5E7EB]">
                          {sec.credits.toFixed(1)} 学分 ({sec.hoursPerWeek} 学时/周)
                        </span>
                      </div>

                      {/* Title & English Name */}
                      <div className="flex flex-wrap items-baseline gap-2.5">
                        <h3 className="text-base font-bold text-[#1C1917] dark:text-[#F5F5F4]">
                          {sec.courseName}
                        </h3>
                        <span className="text-xs font-mono-tabular text-[#8C867E] dark:text-[#6B7280]">
                          {sec.englishName}
                        </span>
                      </div>

                      {/* Schedule & Instructor Line */}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#44403C] dark:text-[#D1D5DB] pt-0.5">
                        <span>
                          授课：<strong>{sec.instructor.name}</strong> ({sec.instructor.title})
                        </span>
                        <span aria-hidden="true" className="text-[#A8A29E]">
                          /
                        </span>
                        <span className="font-mono-tabular">
                          {sec.schedules
                            .map((s) => `${formatScheduleSlotText(s)} @ ${s.room}`)
                            .join(' ； ')}
                        </span>
                      </div>

                      {/* Conflict or SQL Hint Line */}
                      {!isEnrolled && conflict.hasConflict && (
                        <div className="pt-1 flex items-center gap-1.5 text-xs text-[#DC2626] dark:text-[#F87171] font-medium">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>{conflict.reason}</span>
                        </div>
                      )}
                    </div>

                    {/* Right: Capacity Meter & Action Button */}
                    <div className="flex sm:items-center justify-between lg:justify-end gap-5 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-[#EAE5DC] dark:border-[#262A34]">
                      {/* Capacity Column */}
                      <div className="w-32">
                        <div className="flex items-center justify-between text-xs font-mono-tabular">
                          <span className="text-[#78716C] dark:text-[#9CA3AF]">课容量</span>
                          <span
                            className={
                              remaining <= 5
                                ? 'text-[#D97706] font-semibold'
                                : 'text-[#1C1917] dark:text-[#E5E7EB]'
                            }
                          >
                            {sec.enrolledCount} / {sec.capacity}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full bg-[#E6E1D8] dark:bg-[#262A34] rounded-full overflow-hidden">
                          <div
                            className={`h-full ${
                              remaining <= 5 ? 'bg-[#D97706]' : 'bg-[#1C1917] dark:bg-[#9CA3AF]'
                            }`}
                            style={{ width: `${fillPercent}%` }}
                          />
                        </div>
                        <div className="mt-1 text-[11px] font-mono-tabular text-[#78716C] dark:text-[#9CA3AF] text-right">
                          余量 {remaining} 名额
                        </div>
                      </div>

                      {/* Action CTA */}
                      <div className="w-28 flex justify-end">
                        {isEnrolled ? (
                          <button
                            type="button"
                            onClick={() => onDrop(sec.id)}
                            className="w-full py-2 px-3 rounded-lg border border-[#FECACA] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#2C1215] text-[#DC2626] dark:text-[#FCA5A5] hover:bg-[#FEE2E2] text-xs font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>已选 · 退课</span>
                          </button>
                        ) : conflict.hasConflict ? (
                          <button
                            type="button"
                            disabled
                            className="w-full py-2 px-3 rounded-lg bg-[#EAE5DC] dark:bg-[#262A34] text-[#8C867E] dark:text-[#6B7280] text-xs font-medium cursor-not-allowed whitespace-nowrap"
                          >
                            时段冲突
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onEnroll(sec.id)}
                            className="w-full py-2 px-3 rounded-lg bg-[#1C1917] dark:bg-[#EA580C] text-white hover:bg-[#292524] text-xs font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>选入课表</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Sticky Mini Timetable Radar (3-4 cols) */}
        <div className="xl:col-span-4 2xl:col-span-3 bg-[#FAF8F5] dark:bg-[#14171D] border border-[#DFD9CE] dark:border-[#262A34] rounded-xl p-4 sticky top-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E6E1D8] dark:border-[#262A34] pb-3">
            <div>
              <h3 className="text-sm font-bold text-[#1C1917] dark:text-[#F5F5F4]">
                课表时段雷达预览
              </h3>
              <p className="text-[11px] text-[#78716C] dark:text-[#9CA3AF]">
                悬停左侧任意教学班实时定位时段位置
              </p>
            </div>
            <span className="font-mono-tabular text-xs font-semibold text-[#9A3412] dark:text-[#FB923C]">
              {totalCredits.toFixed(1)} cr
            </span>
          </div>

          {/* 5x10 Compact Radar Grid */}
          <div className="border border-[#E2DDD5] dark:border-[#262A34] rounded-lg overflow-hidden">
            <div className="grid grid-cols-6 bg-[#F2EFE9] dark:bg-[#181B22] border-b border-[#E2DDD5] dark:border-[#262A34] text-[10px] font-mono-tabular text-center py-1.5 text-[#78716C]">
              <div>节次</div>
              {[1, 2, 3, 4, 5].map((d) => (
                <div key={d}>{DAY_NAMES[d].short}</div>
              ))}
            </div>

            {PERIOD_TIMES.map((p) => (
              <div
                key={p.period}
                className={`grid grid-cols-6 border-b last:border-b-0 border-[#EAE5DC] dark:border-[#1F242D] h-6 items-center text-[10px] font-mono-tabular ${
                  p.period === 4 || p.period === 8
                    ? 'border-b-2 border-b-[#D6D0C4] dark:border-b-[#374151]'
                    : ''
                }`}
              >
                <div className="text-center text-[#8C867E] bg-[#F5F2EC] dark:bg-[#181B22] h-full flex items-center justify-center border-r border-[#EAE5DC] dark:border-[#1F242D]">
                  {p.label}
                </div>
                {[1, 2, 3, 4, 5].map((day) => {
                  const enrolledHere = enrolledSections.find((sec) =>
                    sec.schedules.some(
                      (s) =>
                        s.dayOfWeek === day &&
                        p.period >= s.startPeriod &&
                        p.period <= s.endPeriod
                    )
                  );
                  const hoveredHere =
                    hoveredSection &&
                    hoveredSection.schedules.some(
                      (s) =>
                        s.dayOfWeek === day &&
                        p.period >= s.startPeriod &&
                        p.period <= s.endPeriod
                    );

                  const isConflictCell = Boolean(
                    enrolledHere && hoveredHere && enrolledHere.id !== hoveredSection?.id
                  );

                  return (
                    <div
                      key={day}
                      className={`h-full border-r last:border-r-0 border-[#EAE5DC] dark:border-[#1F242D] px-1 flex items-center justify-center truncate transition-colors ${
                        isConflictCell
                          ? 'bg-[#DC2626] text-white font-bold'
                          : hoveredHere
                          ? 'bg-[#15803D] text-white font-semibold'
                          : enrolledHere
                          ? 'bg-[#E7CFC2] dark:bg-[#3A261E] text-[#291811] dark:text-[#FDECE6]'
                          : ''
                      }`}
                      title={
                        enrolledHere
                          ? `${enrolledHere.courseCode} ${enrolledHere.courseName}`
                          : undefined
                      }
                    >
                      {isConflictCell
                        ? '冲突'
                        : hoveredHere
                        ? hoveredSection?.courseCode
                        : enrolledHere
                        ? enrolledHere.courseCode
                        : ''}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Database Transaction Note */}
          <div className="p-3 rounded-lg bg-[#F3EFE8] dark:bg-[#181B22] border border-[#E2DDD5] dark:border-[#262A34] text-[11px] text-[#57534E] dark:text-[#9CA3AF] space-y-1">
            <div className="font-semibold text-[#1C1917] dark:text-[#E5E7EB] flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-[#9A3412]" />
              <span>并发选课事务隔离机制</span>
            </div>
            <p className="leading-relaxed">
              选课提交在 Django 后端通过 <code className="font-mono-tabular">transaction.atomic()</code> 与{' '}
              <code className="font-mono-tabular">SELECT ... FOR UPDATE</code> 行级排他锁校验余量与时间重叠。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
