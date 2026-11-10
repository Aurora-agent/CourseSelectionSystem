import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  ArrowRight,
  Lock,
  UserCheck,
  Database,
  Sparkles,
  Sun,
  Moon,
  Code2,
  Orbit,
} from 'lucide-react';
import {
  AstrolabeMotif,
  ContinuityStage,
} from './ContinuityAstrolabeCanvas';
import { STUDENT_PROFILE } from '../data/mockAcademicData';

interface HeroAndLoginStageProps {
  stage: ContinuityStage;
  onChangeStage: (next: ContinuityStage) => void;
  motif: AstrolabeMotif;
  onChangeMotif: (next: AstrolabeMotif) => void;
  isDark: boolean;
  onToggleDark: () => void;
  onOpenDesignGuide: () => void;
}

export const HeroAndLoginStage: React.FC<HeroAndLoginStageProps> = ({
  stage,
  onChangeStage,
  motif,
  onChangeMotif,
  isDark,
  onToggleDark,
  onOpenDesignGuide,
}) => {
  const [studentId, setStudentId] = useState(STUDENT_PROFILE.studentId);
  const [password, setPassword] = useState('••••••••••••');
  const [authProtocol, setAuthProtocol] = useState<'jwt' | 'session'>('jwt');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const wheelCooldownRef = useRef<number>(0);
  const touchStartYRef = useRef<number | null>(null);

  // Listen to wheel scroll & keyboard to transition seamlessly between Stage 1 (Hero) and Stage 2 (Login)
  useEffect(() => {
    if (stage === 'system') return;

    const handleWheel = (e: WheelEvent) => {
      const now = Date.now();
      if (now - wheelCooldownRef.current < 650) return;

      if (stage === 'hero' && e.deltaY > 28) {
        wheelCooldownRef.current = now;
        onChangeStage('login');
      } else if (stage === 'login' && e.deltaY < -35) {
        wheelCooldownRef.current = now;
        onChangeStage('hero');
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (stage === 'hero' && (e.key === 'ArrowDown' || e.key === 'PageDown')) {
        e.preventDefault();
        onChangeStage('login');
      } else if (stage === 'login' && e.key === 'PageUp') {
        e.preventDefault();
        onChangeStage('hero');
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [stage, onChangeStage]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartYRef.current === null) return;
    const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
    const deltaY = touchStartYRef.current - endY;
    if (stage === 'hero' && deltaY > 40) {
      onChangeStage('login');
    } else if (stage === 'login' && deltaY < -45) {
      onChangeStage('hero');
    }
    touchStartYRef.current = null;
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setTimeout(() => {
      setIsLoggingIn(false);
      onChangeStage('system');
    }, 420);
  };

  if (stage === 'system') return null;

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative z-10 min-h-screen w-full flex flex-col justify-between overflow-hidden select-none"
    >
      {/* Top Bar Contract: 3 clean zones */}
      <header className="w-full px-6 sm:px-10 py-5 flex items-center justify-between gap-8 border-b border-[#E2DDD5]/70 dark:border-[#262A34]/70 backdrop-blur-xs">
        {/* Zone 1: Single wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onChangeStage('hero');
          }}
          className="text-base font-serif-editorial font-bold tracking-tight text-[#1C1917] dark:text-[#F5F5F4] whitespace-nowrap shrink-0"
        >
          选课与成绩 · CHRONO ARCHIVE
        </a>

        {/* Zone 2: Stage & Motif Switcher Controls */}
        <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-[#57534E] dark:text-[#9CA3AF]">
          <button
            type="button"
            onClick={() => onChangeStage('hero')}
            className={`hover:text-[#1C1917] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              stage === 'hero' ? 'text-[#9A3412] dark:text-[#FB923C] font-semibold' : ''
            }`}
          >
            01. 序幕：全屏球体动效
          </button>
          <button
            type="button"
            onClick={() => onChangeStage('login')}
            className={`hover:text-[#1C1917] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              stage === 'login' ? 'text-[#9A3412] dark:text-[#FB923C] font-semibold' : ''
            }`}
          >
            02. 下滑：左球右登
          </button>
          <button
            type="button"
            onClick={() => onChangeStage('system')}
            className="hover:text-[#1C1917] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            03. 登录后：右侧背景联动
          </button>
          <button
            type="button"
            onClick={onOpenDesignGuide}
            className="hover:text-[#9A3412] dark:hover:text-[#FB923C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Astro 贯穿动效源码
          </button>
        </nav>

        {/* Zone 3: Theme + Primary Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleDark}
            aria-label="切换深浅色主题"
            className="w-8 h-8 rounded-lg border border-[#D6D0C4] dark:border-[#2A303C] bg-[#FAF8F5]/80 dark:bg-[#181B22]/80 flex items-center justify-center text-[#57534E] dark:text-[#9CA3AF] hover:text-[#1C1917] dark:hover:text-white transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() =>
              stage === 'hero' ? onChangeStage('login') : onChangeStage('system')
            }
            className="px-4 py-2 text-xs font-medium text-white bg-[#1C1917] dark:bg-[#EA580C] rounded-lg hover:bg-[#292524] dark:hover:bg-[#C2410C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {stage === 'hero' ? '下滑至登录区' : '直接进入系统'}
          </button>
        </div>
      </header>

      {/* Main Viewport Content: Morphs between Stage 1 (Hero Display) and Stage 2 (Left Sphere + Right Login) */}
      <div className="flex-1 flex items-center justify-center px-6 sm:px-12 relative">
        <AnimatePresence mode="wait">
          {stage === 'hero' ? (
            /* STAGE 1: Full-Viewport Kinetic Typography & Astrolabe Exhibition (Before Scroll) */
            <motion.div
              key="hero-stage"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -24 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-[1380px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-center gap-8 py-8 pointer-events-none"
            >
              {/* Left Architectural Editorial Typography Column */}
              <div className="lg:col-span-5 space-y-5 pointer-events-auto">
                <div className="text-xs font-mono-tabular tracking-widest text-[#9A3412] dark:text-[#FB923C]">
                  ASTRO 5 · DJANGO REST · POSTGRESQL 16
                </div>

                <h1
                  style={{ textWrap: 'balance' }}
                  className="text-4xl sm:text-5xl xl:text-6xl font-serif-editorial font-bold tracking-tight text-[#1C1917] dark:text-[#F5F5F4] leading-[1.08]"
                >
                  Chrono-Relational
                  <span className="block text-[#9A3412] dark:text-[#FB923C] mt-1">
                    课程星轨与选课矩阵
                  </span>
                </h1>

                <p className="text-sm sm:text-base text-[#57534E] dark:text-[#A8A29E] leading-relaxed max-w-md">
                  将高校关系型数据库的<strong>课程实体（Course）</strong>、
                  <strong>时段拓扑（TimeSlot）</strong>与<strong>并发事务锁（ACID）</strong>
                  凝练为一颗贯穿全系统的三维星轨浑天球。
                </p>

                {/* Interactive Motif Switcher so the user can preview 3 kinetic styles */}
                <div className="pt-2 space-y-2">
                  <div className="text-[11px] font-mono-tabular text-[#78716C] dark:text-[#9CA3AF] flex items-center gap-1.5">
                    <Orbit className="w-3.5 h-3.5 text-[#9A3412]" />
                    <span>切换贯穿式核心物件视觉形态 (实时渲染)：</span>
                  </div>
                  <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EDE9E0]/90 dark:bg-[#181B22]/90 border border-[#DED8CD] dark:border-[#262A34] backdrop-blur-xs">
                    {[
                      { id: 'astrolabe', label: '星轨浑天球 (推荐)' },
                      { id: 'typographic', label: '双环英文艺术字' },
                      { id: 'lattice', label: '拓扑呼吸晶格' },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onChangeMotif(m.id as AstrolabeMotif)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                          motif === m.id
                            ? 'bg-[#FAF8F5] dark:bg-[#262B36] text-[#1C1917] dark:text-white shadow-xs'
                            : 'text-[#57534E] dark:text-[#9CA3AF] hover:text-[#1C1917]'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Center Open Space for the 3D Astrolabe Sphere */}
              <div className="hidden lg:block lg:col-span-3 h-[380px]" />

              {/* Right Kinetic English Typography & Telemetry Spec Column */}
              <div className="lg:col-span-4 flex flex-col lg:items-end lg:text-right space-y-6 pointer-events-auto">
                <div className="space-y-1">
                  <div className="font-mono-tabular text-[11px] tracking-widest text-[#78716C] dark:text-[#9CA3AF]">
                    SPATIAL CONTINUITY CHOREOGRAPHY
                  </div>
                  <div className="font-serif-editorial italic text-2xl sm:text-3xl text-[#1C1917] dark:text-[#F5F5F4]">
                    “One Living Object,
                    <br />
                    Three Spatial Acts.”
                  </div>
                </div>

                <div className="space-y-3 text-xs text-[#57534E] dark:text-[#9CA3AF] max-w-xs border-t border-[#DFD9CE] dark:border-[#262A34] pt-4">
                  <div className="flex lg:justify-end items-center gap-2">
                    <span className="font-mono-tabular text-[#9A3412] dark:text-[#FB923C] font-semibold">
                      ACT I
                    </span>
                    <span>·</span>
                    <span>全屏中央展示 3D 关系星轨球与英文艺术字环</span>
                  </div>
                  <div className="flex lg:justify-end items-center gap-2">
                    <span className="font-mono-tabular text-[#1C1917] dark:text-[#E5E7EB] font-semibold">
                      ACT II
                    </span>
                    <span>·</span>
                    <span>滚轮下滑，球体平滑左移，右侧展开登录台</span>
                  </div>
                  <div className="flex lg:justify-end items-center gap-2">
                    <span className="font-mono-tabular text-[#1C1917] dark:text-[#E5E7EB] font-semibold">
                      ACT III
                    </span>
                    <span>·</span>
                    <span>点击登录，球体右移放大铺满背景并联动课表</span>
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => onChangeStage('login')}
                    className="px-5 py-2.5 rounded-xl bg-[#1C1917] dark:bg-[#EA580C] text-[#FAF8F5] text-xs font-medium hover:bg-[#292524] transition-all inline-flex items-center gap-2 shadow-sm cursor-pointer"
                  >
                    <span>下滑或点击唤出登录页</span>
                    <ArrowDown className="w-3.5 h-3.5 animate-bounce" />
                  </button>
                </div>
              </div>
            </motion.div>
          ) : (
            /* STAGE 2: Sphere Glides Left, Login Workbench Appears on Right */
            <motion.div
              key="login-stage"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              className="w-full max-w-[1360px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-center gap-8 py-6"
            >
              {/* Left 6 Cols: Framed around the Left-Shifted 3D Astrolabe Sphere */}
              <div className="hidden lg:flex lg:col-span-7 flex-col justify-between h-[540px] pr-8 pointer-events-none">
                <div className="space-y-2 pointer-events-auto">
                  <button
                    type="button"
                    onClick={() => onChangeStage('hero')}
                    className="inline-flex items-center gap-1.5 text-xs font-mono-tabular text-[#78716C] hover:text-[#1C1917] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                    <span>向上滚动返回全屏动效序幕 (ACT I)</span>
                  </button>
                  <div className="text-2xl font-serif-editorial font-bold text-[#1C1917] dark:text-[#F5F5F4]">
                    CHRONO-RELATIONAL ENGINE
                  </div>
                </div>

                {/* Bottom Left Caption under the Sphere */}
                <div className="space-y-2 max-w-md pointer-events-auto bg-[#FAF8F5]/75 dark:bg-[#14171D]/75 backdrop-blur-xs p-4 rounded-xl border border-[#DFD9CE] dark:border-[#262A34]">
                  <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#9A3412] dark:text-[#FB923C]">
                    <span>ACT II · SPHERE SHIFTED LEFT (27VW)</span>
                    <span>READY FOR AUTH</span>
                  </div>
                  <p className="text-xs text-[#44403C] dark:text-[#D1D5DB] leading-relaxed">
                    当前球体已随下滑手势平滑迁移至左侧视口。右侧点击<strong>「登录并进入选课工作台」</strong>后，这颗球将横跨屏幕移至右侧背景并降低透明度，作为贯穿整个系统的活体视觉核心。
                  </p>
                </div>
              </div>

              {/* Right 5 Cols: Tactile Academic Login Workbench */}
              <motion.div
                initial={{ opacity: 0, x: 36 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 24 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-5 w-full max-w-md mx-auto lg:ml-auto"
              >
                <div className="bg-[#FAF8F5]/95 dark:bg-[#14171D]/95 backdrop-blur-md border border-[#DFD9CE] dark:border-[#262A34] rounded-2xl p-7 sm:p-8 shadow-lg space-y-6">
                  {/* Card Header */}
                  <div className="space-y-2 border-b border-[#E6E1D8] dark:border-[#262A34] pb-5">
                    <div className="flex items-center justify-between text-xs font-mono-tabular text-[#9A3412] dark:text-[#FB923C]">
                      <span>STUDENT AUTHENTICATION</span>
                      <span>2026–2027 FALL</span>
                    </div>
                    <h2 className="text-2xl font-serif-editorial font-bold text-[#1C1917] dark:text-[#F5F5F4]">
                      教务选课与成绩管理登录
                    </h2>
                    <p className="text-xs text-[#78716C] dark:text-[#9CA3AF]">
                      已为你预填示范学号，直接点击下方登录即可体验第三阶段「球体右移铺满背景」过渡动画。
                    </p>
                  </div>

                  {/* Auth Protocol Selector (Astro + Django Architecture Detail) */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-medium text-[#57534E] dark:text-[#9CA3AF]">
                      Astro + Django 认证会话模式
                    </label>
                    <div className="grid grid-cols-2 p-1 bg-[#EDE9E0] dark:bg-[#1B1F28] rounded-lg border border-[#DED8CD] dark:border-[#2A303C]">
                      <button
                        type="button"
                        onClick={() => setAuthProtocol('jwt')}
                        className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                          authProtocol === 'jwt'
                            ? 'bg-[#FAF8F5] dark:bg-[#262B36] text-[#1C1917] dark:text-white shadow-2xs'
                            : 'text-[#78716C]'
                        }`}
                      >
                        SimpleJWT 令牌认证
                      </button>
                      <button
                        type="button"
                        onClick={() => setAuthProtocol('session')}
                        className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                          authProtocol === 'session'
                            ? 'bg-[#FAF8F5] dark:bg-[#262B36] text-[#1C1917] dark:text-white shadow-2xs'
                            : 'text-[#78716C]'
                        }`}
                      >
                        Django Session Cookie
                      </button>
                    </div>
                  </div>

                  {/* Login Form */}
                  <form onSubmit={handleLoginSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="login-student-id"
                        className="block text-xs font-medium text-[#44403C] dark:text-[#D1D5DB]"
                      >
                        学号 / 教工号 (Student ID)
                      </label>
                      <div className="relative">
                        <UserCheck className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="login-student-id"
                          type="text"
                          value={studentId}
                          onChange={(e) => setStudentId(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 text-xs font-mono-tabular bg-[#F3EFE8] dark:bg-[#1B1F28] border border-[#D6D0C4] dark:border-[#2A303C] rounded-xl text-[#1C1917] dark:text-[#F5F5F4] focus:outline-none focus:border-[#9A3412]"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <label
                          htmlFor="login-password"
                          className="font-medium text-[#44403C] dark:text-[#D1D5DB]"
                        >
                          统一身份认证密码
                        </label>
                        <span className="font-mono-tabular text-[11px] text-[#78716C]">
                          PBKDF2_SHA256
                        </span>
                      </div>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="login-password"
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 text-xs font-mono-tabular bg-[#F3EFE8] dark:bg-[#1B1F28] border border-[#D6D0C4] dark:border-[#2A303C] rounded-xl text-[#1C1917] dark:text-[#F5F5F4] focus:outline-none focus:border-[#9A3412]"
                        />
                      </div>
                    </div>

                    {/* Pre-loaded Student Info Preview */}
                    <div className="p-3 rounded-xl bg-[#F3EFE8]/80 dark:bg-[#1B1F28] border border-[#E2DDD5] dark:border-[#2A303C] flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-[#1C1917] dark:bg-[#EA580C] text-white flex items-center justify-center font-serif-editorial font-bold text-xs">
                          张
                        </div>
                        <div>
                          <div className="font-semibold text-[#1C1917] dark:text-[#F5F5F4]">
                            {STUDENT_PROFILE.name} · {STUDENT_PROFILE.classCode}
                          </div>
                          <div className="text-[11px] text-[#78716C] dark:text-[#9CA3AF]">
                            {STUDENT_PROFILE.college}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono-tabular text-[11px] text-[#15803D] dark:text-[#4ADE80]">
                        正选开放
                      </span>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoggingIn}
                      className="w-full py-3 px-5 rounded-xl bg-[#1C1917] dark:bg-[#EA580C] hover:bg-[#292524] dark:hover:bg-[#C2410C] text-white text-xs font-semibold transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                    >
                      <span>
                        {isLoggingIn
                          ? '正在校验事务令牌并迁移球体至右侧背景...'
                          : '登录并进入选课工作台 (触发第 3 幕运镜)'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>

                  {/* Footer DB Status */}
                  <div className="pt-3 border-t border-[#E6E1D8] dark:border-[#262A34] flex items-center justify-between text-[11px] font-mono-tabular text-[#78716C]">
                    <span className="flex items-center gap-1.5">
                      <Database className="w-3.5 h-3.5 text-[#9A3412]" />
                      <span>POST /api/v1/auth/token/</span>
                    </span>
                    <button
                      type="button"
                      onClick={onOpenDesignGuide}
                      className="text-[#9A3412] dark:text-[#FB923C] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Code2 className="w-3 h-3" />
                      <span>查看实现原理</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Interactive Scroll / Stage Bar */}
      <footer className="w-full px-6 sm:px-10 py-4 border-t border-[#E2DDD5]/60 dark:border-[#262A34]/60 flex flex-wrap items-center justify-between gap-4 text-xs text-[#78716C] dark:text-[#9CA3AF] backdrop-blur-xs">
        <div className="flex items-center gap-3 font-mono-tabular text-[11px]">
          <span>STAGE: {stage === 'hero' ? '01 / HERO EXHIBITION' : '02 / SPLIT AUTHENTICATION'}</span>
          <span>·</span>
          <span>MOTIF: {motif.toUpperCase()}</span>
        </div>

        {stage === 'hero' ? (
          <button
            type="button"
            onClick={() => onChangeStage('login')}
            className="flex items-center gap-2 text-xs font-medium text-[#1C1917] dark:text-[#F5F5F4] hover:text-[#9A3412] dark:hover:text-[#FB923C] transition-colors cursor-pointer"
          >
            <span>向下滚动鼠标滚轮 或 点击此处使球体左移并唤出登录面板</span>
            <ArrowDown className="w-3.5 h-3.5 animate-bounce text-[#9A3412]" />
          </button>
        ) : (
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onChangeStage('hero')}
              className="hover:text-[#1C1917] dark:hover:text-white transition-colors cursor-pointer"
            >
              ↑ 返回第一幕（全屏中央）
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={() => onChangeStage('system')}
              className="text-[#9A3412] dark:text-[#FB923C] font-medium hover:underline cursor-pointer flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>立即体验第三幕（右侧背景贯穿联动）→</span>
            </button>
          </div>
        )}
      </footer>
    </div>
  );
};
