/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  BookOpen,
  Calendar,
  BarChart3,
  User,
  Sun,
  Moon,
  Sparkles,
  CheckCircle2,
  Menu,
  X,
  Database,
  LogOut,
  Orbit,
} from 'lucide-react';
import {
  ALL_COURSE_SECTIONS,
  INITIAL_ENROLLED_IDS,
  STUDENT_PROFILE,
} from './data/mockAcademicData';
import { TimetableView } from './components/TimetableView';
import { CourseSearchView } from './components/CourseSearchView';
import { GradesView, ProfileView } from './components/GradesAndProfileView';
import { DesignReferenceModal } from './components/DesignReferenceModal';
import {
  AstrolabeMotif,
  ContinuityAstrolabeCanvas,
  ContinuityStage,
  SystemPulseMood,
} from './components/ContinuityAstrolabeCanvas';
import { HeroAndLoginStage } from './components/HeroAndLoginStage';

type NavTab = 'search' | 'timetable' | 'grades' | 'profile';

export default function App() {
  // Start in 'hero' stage so the user immediately experiences the full-screen 3D sphere -> scroll -> left sphere + login -> right background continuity!
  const [stage, setStage] = useState<ContinuityStage>('hero');
  const [motif, setMotif] = useState<AstrolabeMotif>('astrolabe');
  const [systemMood, setSystemMood] = useState<SystemPulseMood>('normal');
  const [currentWeek, setCurrentWeek] = useState<number>(1);

  const [activeTab, setActiveTab] = useState<NavTab>('timetable');
  const [enrolledIds, setEnrolledIds] = useState<string[]>(INITIAL_ENROLLED_IDS);
  const [activePreset, setActivePreset] = useState<'full' | 'single-cs101' | 'custom'>('full');
  const [isDark, setIsDark] = useState<boolean>(false);
  const [isDesignModalOpen, setIsDesignModalOpen] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const enrolledSections = useMemo(() => {
    return ALL_COURSE_SECTIONS.filter((sec) => enrolledIds.includes(sec.id));
  }, [enrolledIds]);

  const totalCredits = useMemo(
    () => enrolledSections.reduce((sum, s) => sum + s.credits, 0),
    [enrolledSections]
  );

  const handleEnroll = (sectionId: string) => {
    if (enrolledIds.includes(sectionId)) return;
    const target = ALL_COURSE_SECTIONS.find((s) => s.id === sectionId);
    setEnrolledIds((prev) => [...prev, sectionId]);
    setActivePreset('custom');
    if (target) {
      showToast(
        `已选入《${target.courseName}》(${target.sectionCode}) · 新增 ${target.credits.toFixed(1)} 学分`
      );
    }
  };

  const handleDrop = (sectionId: string) => {
    const target = ALL_COURSE_SECTIONS.find((s) => s.id === sectionId);
    setEnrolledIds((prev) => prev.filter((id) => id !== sectionId));
    setActivePreset('custom');
    if (target) {
      showToast(`已退选《${target.courseName}》(${target.sectionCode}) · 课表已实时更新`);
    }
  };

  const handleApplyPreset = (preset: 'full' | 'single-cs101') => {
    setActivePreset(preset);
    if (preset === 'full') {
      setEnrolledIds(INITIAL_ENROLLED_IDS);
      showToast('已切换至「充实课表 (6门课程 · 19.0学分)」示范视图');
    } else {
      setEnrolledIds(['sec-cs101-01']);
      showToast('已切换至「原图单课对比 (仅 CS101 数据库原理)」视图');
    }
  };

  const navItems: Array<{
    id: NavTab;
    label: string;
    enLabel: string;
    icon: React.FC<{ className?: string }>;
    countBadge?: string;
  }> = [
    {
      id: 'search',
      label: '教学班检索',
      enLabel: 'COURSE CATALOG',
      icon: BookOpen,
      countBadge: `${ALL_COURSE_SECTIONS.length}`,
    },
    {
      id: 'timetable',
      label: '我的课表',
      enLabel: 'MY TIMETABLE',
      icon: Calendar,
      countBadge: `${enrolledSections.length}门`,
    },
    {
      id: 'grades',
      label: '我的成绩',
      enLabel: 'TRANSCRIPT',
      icon: BarChart3,
      countBadge: '3.84',
    },
    {
      id: 'profile',
      label: '个人信息',
      enLabel: 'DOSSIER',
      icon: User,
    },
  ];

  return (
    <div className="min-h-screen relative flex flex-col bg-[#F8F6F1] dark:bg-[#0F1115] text-[#1C1917] dark:text-[#F5F5F4] bg-academic-grid overflow-x-hidden">
      {/* Persistent 3D Continuity Object Canvas (Never unmounts across Hero -> Login -> System) */}
      <ContinuityAstrolabeCanvas
        stage={stage}
        motif={motif}
        isDark={isDark}
        mood={stage === 'system' ? systemMood : 'normal'}
        weekNumber={currentWeek}
      />

      {/* STAGE 1 & STAGE 2: Hero Exhibition & Split Login Workbench */}
      {stage !== 'system' && (
        <HeroAndLoginStage
          stage={stage}
          onChangeStage={(next) => {
            setStage(next);
            if (next === 'system') {
              showToast('登录成功 · 星轨球已平滑迁移至右侧背景并与课表建立实时联动');
            }
          }}
          motif={motif}
          onChangeMotif={setMotif}
          isDark={isDark}
          onToggleDark={() => setIsDark((d) => !d)}
          onOpenDesignGuide={() => setIsDesignModalOpen(true)}
        />
      )}

      {/* STAGE 3: Authenticated Course & Grade System with Right-Side Full-Bleed Animated Background */}
      <AnimatePresence>
        {stage === 'system' && (
          <motion.div
            key="system-workspace"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 min-h-screen flex flex-1"
          >
            {/* Left Architectural Sidebar (Desktop) */}
            <aside className="hidden lg:flex w-64 shrink-0 flex-col justify-between bg-[#F3EFE8]/92 dark:bg-[#14171D]/92 backdrop-blur-md border-r border-[#DFD9CE] dark:border-[#242933] select-none no-print sticky top-0 h-screen">
              {/* Top Brand & Navigation */}
              <div className="p-5 space-y-5 overflow-y-auto">
                {/* Brand Identity Lockup */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#1C1917] dark:bg-[#EA580C] text-[#FAF8F5] flex items-center justify-center font-serif-editorial font-bold text-lg shadow-xs">
                      选
                    </div>
                    <div>
                      <div className="font-serif-editorial font-bold text-base tracking-tight text-[#1C1917] dark:text-[#F5F5F4] leading-tight">
                        选课与成绩
                      </div>
                      <div className="font-mono-tabular text-[10px] tracking-widest text-[#78716C] dark:text-[#9CA3AF] mt-0.5">
                        COURSE SYSTEM
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsDark((d) => !d)}
                    title={isDark ? '切换至浅色纸张模式' : '切换至深色夜读模式'}
                    className="w-8 h-8 rounded-lg border border-[#D6D0C4] dark:border-[#2A303C] bg-[#FAF8F5] dark:bg-[#1B1F28] flex items-center justify-center text-[#57534E] dark:text-[#9CA3AF] hover:text-[#1C1917] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {/* Navigation Group */}
                <div className="space-y-1.5">
                  <div className="px-3 text-[11px] font-mono-tabular tracking-wider text-[#8C867E] dark:text-[#6B7280] mb-2">
                    学生工作台 · WORKSPACE
                  </div>

                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveTab(item.id)}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                          isActive
                            ? 'bg-[#E6DFD3] dark:bg-[#232834] text-[#9A3412] dark:text-[#FB923C] font-semibold shadow-2xs'
                            : 'text-[#44403C] dark:text-[#9CA3AF] hover:bg-[#EAE4D9]/70 dark:hover:bg-[#1B1F28] hover:text-[#1C1917] dark:hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Icon
                            className={`w-4 h-4 ${
                              isActive
                                ? 'text-[#9A3412] dark:text-[#FB923C]'
                                : 'text-[#78716C] dark:text-[#6B7280]'
                            }`}
                          />
                          <span>{item.label}</span>
                        </div>
                        {item.countBadge && (
                          <span
                            className={`font-mono-tabular text-[11px] ${
                              isActive
                                ? 'text-[#9A3412] dark:text-[#FB923C]'
                                : 'text-[#8C867E] dark:text-[#6B7280]'
                            }`}
                          >
                            {item.countBadge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Continuity Stage & Background Motif Controller inside Sidebar */}
                <div className="p-3.5 rounded-xl bg-[#FAF8F5]/90 dark:bg-[#1B1F28]/90 border border-[#DFD9CE] dark:border-[#262A34] space-y-3">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#1C1917] dark:text-[#F5F5F4] flex items-center gap-1.5">
                      <Orbit className="w-3.5 h-3.5 text-[#9A3412]" />
                      <span>贯穿动效舞台控制</span>
                    </span>
                    <span className="font-mono-tabular text-[10px] text-[#9A3412] dark:text-[#FB923C]">
                      ACT III
                    </span>
                  </div>

                  {/* Quick Stage Replay Buttons */}
                  <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setStage('hero')}
                      className="py-1.5 px-2 rounded-lg border border-[#D6D0C4] dark:border-[#2E3440] bg-[#F3EFE8] dark:bg-[#232834] text-[#44403C] dark:text-[#D1D5DB] hover:border-[#9A3412] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      1. 全屏球体序幕
                    </button>
                    <button
                      type="button"
                      onClick={() => setStage('login')}
                      className="py-1.5 px-2 rounded-lg border border-[#D6D0C4] dark:border-[#2E3440] bg-[#F3EFE8] dark:bg-[#232834] text-[#44403C] dark:text-[#D1D5DB] hover:border-[#9A3412] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      2. 左球右登视图
                    </button>
                  </div>

                  {/* Background Motif Selector */}
                  <div className="pt-2 border-t border-[#EAE5DC] dark:border-[#262A34] space-y-1.5">
                    <div className="text-[10px] text-[#78716C] dark:text-[#9CA3AF]">
                      右侧背景球体形态切换：
                    </div>
                    <div className="grid grid-cols-3 gap-1 bg-[#EDE9E0] dark:bg-[#14171D] p-1 rounded-lg text-[10px]">
                      {[
                        { id: 'astrolabe', label: '星轨球' },
                        { id: 'typographic', label: '艺术字' },
                        { id: 'lattice', label: '晶格球' },
                      ].map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setMotif(m.id as AstrolabeMotif)}
                          className={`py-1 rounded font-medium transition-colors cursor-pointer ${
                            motif === m.id
                              ? 'bg-[#FAF8F5] dark:bg-[#262B36] text-[#9A3412] dark:text-[#FB923C] shadow-2xs'
                              : 'text-[#57534E] dark:text-[#9CA3AF]'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Sidebar Academic Credit Mini-Card */}
                <div className="p-3.5 rounded-xl bg-[#FAF8F5]/90 dark:bg-[#1B1F28]/90 border border-[#DFD9CE] dark:border-[#262A34] space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#78716C] dark:text-[#9CA3AF]">本学期选课学分</span>
                    <span className="font-mono-tabular font-semibold text-[#1C1917] dark:text-[#E5E7EB]">
                      {totalCredits.toFixed(1)} / {STUDENT_PROFILE.maxTermCredits}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[#E6E1D8] dark:bg-[#262A34] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#9A3412] dark:bg-[#EA580C] transition-all duration-200"
                      style={{
                        width: `${Math.min(100, (totalCredits / STUDENT_PROFILE.maxTermCredits) * 100)}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Reference Guide Trigger Card */}
                <button
                  type="button"
                  onClick={() => setIsDesignModalOpen(true)}
                  className="w-full p-3 rounded-xl bg-[#FFF7ED] dark:bg-[#241712] border border-[#FED7AA] dark:border-[#543225] text-left hover:border-[#9A3412] transition-colors space-y-1 cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-[#9A3412] dark:text-[#FB923C]">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Astro 一镜到底源码</span>
                    </span>
                    <span className="font-mono-tabular text-[10px]">PERSIST</span>
                  </div>
                  <p className="text-[11px] text-[#6E5044] dark:text-[#C2A397] leading-relaxed">
                    查看如何用 Astro transition:persist 实现跨登录页不刷新球体动画。
                  </p>
                </button>
              </div>

              {/* Bottom Student Profile & Logout (Returns smoothly to Login Stage) */}
              <div className="p-4 border-t border-[#DFD9CE] dark:border-[#242933] space-y-2.5 bg-[#EFECE5]/75 dark:bg-[#111318]/75">
                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  className="w-full flex items-center gap-3 p-1.5 rounded-xl hover:bg-[#E6DFD3]/60 dark:hover:bg-[#1B1F28] transition-colors text-left cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-full bg-[#E2DCD0] dark:bg-[#262B36] text-[#1C1917] dark:text-[#F5F5F4] flex items-center justify-center font-serif-editorial font-bold text-sm shrink-0">
                    张
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#1C1917] dark:text-[#F5F5F4] truncate">
                        {STUDENT_PROFILE.name}
                      </span>
                      <span className="font-mono-tabular text-[10px] text-[#78716C] dark:text-[#9CA3AF]">
                        学生
                      </span>
                    </div>
                    <div className="font-mono-tabular text-[11px] text-[#78716C] dark:text-[#9CA3AF] truncate">
                      {STUDENT_PROFILE.studentId}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStage('login');
                    showToast('已退出工作台 · 球体已从右侧背景平滑回迁至左侧登录区');
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs text-[#57534E] dark:text-[#9CA3AF] hover:text-[#9A3412] dark:hover:text-[#FB923C] hover:bg-[#E6DFD3]/50 dark:hover:bg-[#1B1F28] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <LogOut className="w-3.5 h-3.5" />
                    <span>退出登录 (回放左移运镜)</span>
                  </span>
                  <span className="font-mono-tabular text-[10px]">ACT II</span>
                </button>
              </div>
            </aside>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0">
              {/* Mobile Header Bar */}
              <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-[#F3EFE8]/90 dark:bg-[#14171D]/90 backdrop-blur-md border-b border-[#DFD9CE] dark:border-[#242933] no-print">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#1C1917] dark:bg-[#EA580C] text-white flex items-center justify-center font-serif-editorial font-bold text-sm">
                    选
                  </div>
                  <span className="font-serif-editorial font-bold text-sm">
                    选课与成绩管理系统
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStage('hero')}
                    className="px-2.5 py-1.5 text-xs rounded-lg border border-[#D6D0C4] dark:border-[#2A303C]"
                  >
                    回放序幕
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsDark((d) => !d)}
                    className="p-2 rounded-lg border border-[#D6D0C4] dark:border-[#2A303C]"
                  >
                    {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen((o) => !o)}
                    className="p-2 rounded-lg border border-[#D6D0C4] dark:border-[#2A303C]"
                  >
                    {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
                  </button>
                </div>
              </header>

              {/* Mobile Navigation Drawer */}
              {mobileMenuOpen && (
                <div className="lg:hidden bg-[#F3EFE8] dark:bg-[#14171D] border-b border-[#DFD9CE] dark:border-[#242933] p-4 space-y-2 no-print">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium ${
                          activeTab === item.id
                            ? 'bg-[#E6DFD3] dark:bg-[#232834] text-[#9A3412] dark:text-[#FB923C]'
                            : 'text-[#44403C] dark:text-[#9CA3AF]'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <Icon className="w-4 h-4" />
                          {item.label}
                        </span>
                        <span className="font-mono-tabular">{item.countBadge}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Viewport Container */}
              <main className="flex-1 p-5 sm:p-8 max-w-[1600px] w-full mx-auto">
                {activeTab === 'timetable' && (
                  <TimetableView
                    enrolledSections={enrolledSections}
                    allSections={ALL_COURSE_SECTIONS}
                    onEnroll={handleEnroll}
                    onDrop={handleDrop}
                    onNavigateToSearch={() => setActiveTab('search')}
                    onApplyPreset={handleApplyPreset}
                    activePreset={activePreset}
                    onOpenDesignGuide={() => setIsDesignModalOpen(true)}
                    onWeekChange={setCurrentWeek}
                    onMoodChange={setSystemMood}
                  />
                )}

                {activeTab === 'search' && (
                  <CourseSearchView
                    allSections={ALL_COURSE_SECTIONS}
                    enrolledSections={enrolledSections}
                    onEnroll={handleEnroll}
                    onDrop={handleDrop}
                    onNavigateToTimetable={() => setActiveTab('timetable')}
                  />
                )}

                {activeTab === 'grades' && <GradesView enrolledSections={enrolledSections} />}

                {activeTab === 'profile' && <ProfileView enrolledSections={enrolledSections} />}
              </main>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#1C1917] dark:bg-[#262B36] text-[#FAF8F5] px-4 py-3 rounded-xl shadow-lg border border-[#3F3A34] flex items-center gap-2.5 text-xs font-medium no-print">
          <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Design Critique & Astro + Django Code Reference Modal */}
      <DesignReferenceModal
        isOpen={isDesignModalOpen}
        onClose={() => setIsDesignModalOpen(false)}
      />
    </div>
  );
}
