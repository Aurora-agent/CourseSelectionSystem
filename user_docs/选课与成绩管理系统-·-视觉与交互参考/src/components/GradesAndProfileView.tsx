import React, { useState, useMemo } from 'react';
import {
  Download,
  Award,
  BookCheck,
  GraduationCap,
  ShieldCheck,
  Mail,
  Building2,
} from 'lucide-react';
import {
  CourseSection,
  HISTORICAL_GRADES,
  STUDENT_PROFILE,
} from '../data/mockAcademicData';
import { CATEGORY_THEMES } from '../utils/scheduleHelpers';

interface GradesViewProps {
  enrolledSections: CourseSection[];
}

export const GradesView: React.FC<GradesViewProps> = ({ enrolledSections }) => {
  const [selectedSemester, setSelectedSemester] = useState<string>('all');

  const semesters = useMemo(() => {
    const set = new Set(HISTORICAL_GRADES.map((g) => g.semester));
    return ['all', ...Array.from(set)];
  }, []);

  const filteredGrades = useMemo(() => {
    if (selectedSemester === 'all') return HISTORICAL_GRADES;
    return HISTORICAL_GRADES.filter((g) => g.semester === selectedSemester);
  }, [selectedSemester]);

  const stats = useMemo(() => {
    const totalCreds = filteredGrades.reduce((s, g) => s + g.credits, 0);
    const weightedGpa =
      totalCreds > 0
        ? filteredGrades.reduce((s, g) => s + g.gpaPoint * g.credits, 0) / totalCreds
        : 0;
    const weightedScore =
      totalCreds > 0
        ? filteredGrades.reduce((s, g) => s + g.totalScore * g.credits, 0) / totalCreds
        : 0;
    return { totalCreds, weightedGpa, weightedScore };
  }, [filteredGrades]);

  const handleExportCSV = () => {
    const headers = [
      '学期',
      '课程代码',
      '教学班',
      '课程名称',
      '类别',
      '学分',
      '平时成绩',
      '实验成绩',
      '期末成绩',
      '总评成绩',
      '绩点',
      '等级',
    ];
    const rows = filteredGrades.map((g) => [
      g.semester,
      g.courseCode,
      g.sectionCode,
      g.courseName,
      g.categoryLabel,
      g.credits,
      g.regularScore,
      g.labScore,
      g.finalScore,
      g.totalScore,
      g.gpaPoint,
      g.letterGrade,
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `成绩单_${STUDENT_PROFILE.studentId}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E2DDD5] dark:border-[#262A34]">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono-tabular tracking-wider text-[#78716C] dark:text-[#9CA3AF]">
            <span>STUDENT WORKSPACE</span>
            <span aria-hidden="true">/</span>
            <span>TRANSCRIPT & GPA LEDGER</span>
          </div>
          <div className="mt-2 flex flex-wrap items-baseline gap-4">
            <h1 className="text-3xl sm:text-4xl font-serif-editorial font-bold tracking-tight text-[#1C1917] dark:text-[#F5F5F4]">
              我的成绩与学业审计
            </h1>
            <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
              查看分项成绩构成（平时 / 实验 / 期末）、加权学分绩点及专业培养方案完成度。
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center bg-[#EDE9E0] dark:bg-[#181B22] p-1 rounded-lg border border-[#DED8CD] dark:border-[#262A34]">
            {semesters.map((sem) => (
              <button
                key={sem}
                type="button"
                onClick={() => setSelectedSemester(sem)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedSemester === sem
                    ? 'bg-[#FAF8F5] dark:bg-[#262B36] text-[#1C1917] dark:text-white shadow-xs'
                    : 'text-[#57534E] dark:text-[#9CA3AF]'
                }`}
              >
                {sem === 'all' ? '全部修读学期' : sem}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCSV}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[#D6D0C4] dark:border-[#2E3440] bg-[#FAF8F5] dark:bg-[#1F242D] text-[#1C1917] dark:text-[#E5E7EB] hover:bg-[#EDE9E0] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>导出 CSV 成绩单</span>
          </button>
        </div>
      </div>

      {/* 4-Column Academic GPA Ledger */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-[#FAF8F5] dark:bg-[#14171D] border border-[#DFD9CE] dark:border-[#262A34] rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[#E6E1D8] dark:divide-[#262A34]">
        <div className="p-4">
          <div className="text-xs text-[#78716C] dark:text-[#9CA3AF]">平均学分绩点 (GPA 4.0)</div>
          <div className="mt-2 font-mono-tabular text-2xl font-bold text-[#9A3412] dark:text-[#FB923C]">
            {stats.weightedGpa.toFixed(2)}
            <span className="text-xs font-normal text-[#78716C] dark:text-[#9CA3AF] ml-2">
              / 4.00 标准算法
            </span>
          </div>
          <div className="mt-1.5 text-[11px] text-[#57534E] dark:text-[#9CA3AF]">
            专业年级排名前 8% · 具备推免资格基线
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs text-[#78716C] dark:text-[#9CA3AF]">加权百分制均分</div>
          <div className="mt-2 font-mono-tabular text-2xl font-bold text-[#1C1917] dark:text-[#F5F5F4]">
            {stats.weightedScore.toFixed(1)}
            <span className="text-xs font-normal text-[#78716C] dark:text-[#9CA3AF] ml-2">
              分
            </span>
          </div>
          <div className="mt-1.5 text-[11px] text-[#57534E] dark:text-[#9CA3AF]">
            基于 {filteredGrades.length} 门已结课课程加权计算
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs text-[#78716C] dark:text-[#9CA3AF]">毕业学分审计进度</div>
          <div className="mt-2 font-mono-tabular text-2xl font-bold text-[#1C1917] dark:text-[#F5F5F4]">
            {STUDENT_PROFILE.completedCredits}
            <span className="text-xs font-normal text-[#78716C] dark:text-[#9CA3AF] ml-1.5">
              / {STUDENT_PROFILE.requiredTotalCredits} 学分
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full bg-[#E6E1D8] dark:bg-[#262A34] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#15803D] dark:bg-[#4ADE80]"
              style={{
                width: `${(STUDENT_PROFILE.completedCredits / STUDENT_PROFILE.requiredTotalCredits) * 100}%`,
              }}
            />
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs text-[#78716C] dark:text-[#9CA3AF]">本学期在修课程</div>
          <div className="mt-2 font-mono-tabular text-2xl font-bold text-[#1C1917] dark:text-[#F5F5F4]">
            {enrolledSections.length}
            <span className="text-xs font-normal text-[#78716C] dark:text-[#9CA3AF] ml-1.5">
              门 · 共 {enrolledSections.reduce((s, c) => s + c.credits, 0).toFixed(1)} 学分
            </span>
          </div>
          <div className="mt-1.5 text-[11px] text-[#57534E] dark:text-[#9CA3AF]">
            成绩将于期末考试结束后由任课教师录入
          </div>
        </div>
      </div>

      {/* High-Density Transcript Table */}
      <div className="bg-[#FAF8F5] dark:bg-[#14171D] border border-[#DFD9CE] dark:border-[#262A34] rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 bg-[#F2EFE9] dark:bg-[#181B22] border-b border-[#E2DDD5] dark:border-[#262A34] flex items-center justify-between">
          <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F5F5F4]">
            历史修读课程成绩明细表 (Django 视图：v_student_transcript)
          </span>
          <span className="text-xs font-mono-tabular text-[#78716C]">
            显示 {filteredGrades.length} 条记录
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E2DDD5] dark:border-[#262A34] text-[11px] font-medium text-[#78716C] dark:text-[#9CA3AF] bg-[#FAF8F5] dark:bg-[#14171D]">
                <th className="py-3 px-4">修读学期</th>
                <th className="py-3 px-4">课程代码</th>
                <th className="py-3 px-4">课程名称与类别</th>
                <th className="py-3 px-4">授课教师</th>
                <th className="py-3 px-4 text-right">学分</th>
                <th className="py-3 px-4 text-right">平时</th>
                <th className="py-3 px-4 text-right">实验</th>
                <th className="py-3 px-4 text-right">期末</th>
                <th className="py-3 px-4 text-right">总评</th>
                <th className="py-3 px-4 text-right">等级 / 绩点</th>
                <th className="py-3 px-4 text-right">教学班排名</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE5DC] dark:divide-[#1F242D] text-xs">
              {filteredGrades.map((g) => {
                const theme = CATEGORY_THEMES[g.category];
                return (
                  <tr
                    key={g.id}
                    className="hover:bg-[#F3EFE8]/60 dark:hover:bg-[#191D26] transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono-tabular text-[#57534E] dark:text-[#9CA3AF]">
                      {g.semester}
                    </td>
                    <td className={`py-3.5 px-4 font-mono-tabular font-semibold ${theme.codeText}`}>
                      {g.sectionCode}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-[#1C1917] dark:text-[#F5F5F4]">
                        {g.courseName}
                      </span>
                      <span className="text-[#8C867E] mx-1.5">·</span>
                      <span className="text-[#78716C] dark:text-[#9CA3AF]">{g.categoryLabel}</span>
                    </td>
                    <td className="py-3.5 px-4 text-[#44403C] dark:text-[#D1D5DB]">
                      {g.instructorName}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-tabular">
                      {g.credits.toFixed(1)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-tabular text-[#78716C]">
                      {g.regularScore}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-tabular text-[#78716C]">
                      {g.labScore}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-tabular text-[#78716C]">
                      {g.finalScore}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-tabular font-bold text-[#1C1917] dark:text-[#F5F5F4]">
                      {g.totalScore}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-tabular font-semibold text-[#9A3412] dark:text-[#FB923C]">
                      {g.letterGrade} ({g.gpaPoint.toFixed(1)})
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-tabular text-[#57534E] dark:text-[#9CA3AF]">
                      {g.rankInSection}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const ProfileView: React.FC<{ enrolledSections: CourseSection[] }> = ({
  enrolledSections,
}) => {
  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#E2DDD5] dark:border-[#262A34]">
        <div className="flex items-center gap-2 text-xs font-mono-tabular tracking-wider text-[#78716C] dark:text-[#9CA3AF]">
          <span>STUDENT WORKSPACE</span>
          <span aria-hidden="true">/</span>
          <span>ACADEMIC DOSSIER & DEGREE AUDIT</span>
        </div>
        <div className="mt-2 flex flex-wrap items-baseline gap-4">
          <h1 className="text-3xl sm:text-4xl font-serif-editorial font-bold tracking-tight text-[#1C1917] dark:text-[#F5F5F4]">
            个人学籍档案与培养方案
          </h1>
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
            关联数据库表 <code className="font-mono-tabular">student_profile</code>、
            <code className="font-mono-tabular">department</code> 与培养方案学分审计规则。
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Dossier Card */}
        <div className="lg:col-span-5 bg-[#FAF8F5] dark:bg-[#14171D] border border-[#DFD9CE] dark:border-[#262A34] rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-4 pb-5 border-b border-[#E6E1D8] dark:border-[#262A34]">
            <div className="w-14 h-14 rounded-xl bg-[#1C1917] dark:bg-[#EA580C] text-[#FAF8F5] flex items-center justify-center text-xl font-serif-editorial font-bold shrink-0">
              张
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <h2 className="text-xl font-bold text-[#1C1917] dark:text-[#F5F5F4]">
                  {STUDENT_PROFILE.name}
                </h2>
                <span className="font-mono-tabular text-xs text-[#78716C]">
                  {STUDENT_PROFILE.pinyin}
                </span>
              </div>
              <div className="text-xs font-mono-tabular text-[#9A3412] dark:text-[#FB923C] mt-0.5">
                学号：{STUDENT_PROFILE.studentId} · {STUDENT_PROFILE.role}
              </div>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between py-1.5 border-b border-[#EAE5DC] dark:border-[#1F242D]">
              <span className="text-[#78716C] flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" />
                <span>所属院系</span>
              </span>
              <span className="font-medium text-[#1C1917] dark:text-[#E5E7EB]">
                {STUDENT_PROFILE.college}
              </span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#EAE5DC] dark:border-[#1F242D]">
              <span className="text-[#78716C] flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5" />
                <span>主修专业方向</span>
              </span>
              <span className="font-medium text-[#1C1917] dark:text-[#E5E7EB]">
                {STUDENT_PROFILE.major}
              </span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#EAE5DC] dark:border-[#1F242D]">
              <span className="text-[#78716C] flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5" />
                <span>行政班级 / 学术导师</span>
              </span>
              <span className="font-medium text-[#1C1917] dark:text-[#E5E7EB]">
                {STUDENT_PROFILE.classCode} · {STUDENT_PROFILE.advisor}
              </span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#EAE5DC] dark:border-[#1F242D]">
              <span className="text-[#78716C] flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" />
                <span>教务通知邮箱</span>
              </span>
              <span className="font-mono-tabular text-[#1C1917] dark:text-[#E5E7EB]">
                zhangsan2024@stu.edu.cn
              </span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-[#78716C] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>选课权限状态</span>
              </span>
              <span className="font-medium text-[#15803D] dark:text-[#4ADE80]">
                正常在籍 · 第一轮正选开放中
              </span>
            </div>
          </div>
        </div>

        {/* Right Degree Credit Requirement Breakdown */}
        <div className="lg:col-span-7 bg-[#FAF8F5] dark:bg-[#14171D] border border-[#DFD9CE] dark:border-[#262A34] rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#E6E1D8] dark:border-[#262A34] pb-4">
            <div>
              <h3 className="text-base font-bold text-[#1C1917] dark:text-[#F5F5F4] flex items-center gap-2">
                <BookCheck className="w-4 h-4 text-[#9A3412]" />
                <span>培养方案分类学分完成度</span>
              </h3>
              <p className="text-xs text-[#78716C] mt-0.5">
                实时聚合已修读学分与本学期在修课程（{enrolledSections.length} 门）
              </p>
            </div>
            <span className="font-mono-tabular text-xs text-[#78716C]">
              2024 级本科培养方案
            </span>
          </div>

          <div className="space-y-4">
            {[
              {
                label: '专业核心必修课 (Core Major)',
                done: 42.0,
                current: enrolledSections
                  .filter((s) => s.category === 'core')
                  .reduce((a, b) => a + b.credits, 0),
                target: 60.0,
                barColor: 'bg-[#9A3412]',
              },
              {
                label: '专业选修与综合实践课 (Lab & Elective)',
                done: 18.5,
                current: enrolledSections
                  .filter((s) => s.category === 'lab')
                  .reduce((a, b) => a + b.credits, 0),
                target: 35.0,
                barColor: 'bg-[#1D4ED8]',
              },
              {
                label: '数理与自然科学基础课 (Mathematics & Science)',
                done: 18.0,
                current: enrolledSections
                  .filter((s) => s.category === 'math')
                  .reduce((a, b) => a + b.credits, 0),
                target: 25.0,
                barColor: 'bg-[#15803D]',
              },
              {
                label: '通识人文与美育模块 (General Education)',
                done: 8.0,
                current: enrolledSections
                  .filter((s) => s.category === 'general')
                  .reduce((a, b) => a + b.credits, 0),
                target: 14.0,
                barColor: 'bg-[#6D28D9]',
              },
            ].map((item, idx) => {
              const donePct = Math.min(100, (item.done / item.target) * 100);
              const currPct = Math.min(
                100 - donePct,
                (item.current / item.target) * 100
              );
              return (
                <div key={idx} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#1C1917] dark:text-[#E5E7EB]">
                      {item.label}
                    </span>
                    <span className="font-mono-tabular text-[#57534E] dark:text-[#9CA3AF]">
                      已获 <strong>{item.done.toFixed(1)}</strong> + 在修{' '}
                      <strong className="text-[#9A3412] dark:text-[#FB923C]">
                        {item.current.toFixed(1)}
                      </strong>{' '}
                      / 要求 {item.target.toFixed(1)} 学分
                    </span>
                  </div>
                  <div className="h-2 w-full bg-[#E6E1D8] dark:bg-[#262A34] rounded-full overflow-hidden flex">
                    <div
                      className={`${item.barColor} h-full`}
                      style={{ width: `${donePct}%` }}
                    />
                    <div
                      className={`${item.barColor} opacity-40 h-full`}
                      style={{ width: `${currPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
