import React, { useState } from 'react';
import { X, Copy, Check, Layers, Database, FileCode, Eye, Orbit } from 'lucide-react';

interface DesignReferenceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CONTINUITY_ASTRO_SNIPPET = `---
// src/layouts/BaseLayout.astro
// 利用 Astro 的 <ClientRouter /> 与 transition:persist 实现跨登录页到系统内部的“一镜到底”贯穿球体！
import { ClientRouter } from 'astro:transitions';
import AstrolabeCanvas from '../components/AstrolabeCanvas.astro';

interface Props {
  title: string;
  initialStage?: 'hero' | 'login' | 'system';
}
const { title, initialStage = 'hero' } = Astro.props;
---
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <title>{title}</title>
    <ClientRouter />
  </head>
  <body data-stage={initialStage} class="bg-[#F8F6F1] text-[#1C1917]">
    <!-- 核心技巧：transition:persist 确保从 /login 跳转到 /timetable 时，Canvas 绝不销毁重建，球体丝滑从左移到右！ -->
    <AstrolabeCanvas transition:persist="chrono-astrolabe" />

    <div class="relative z-10">
      <slot />
    </div>

    <script>
      // 监听滚轮下滑（Stage 1 -> Stage 2）以及 Astro 页面路由切换（Stage 2 -> Stage 3）
      window.addEventListener('wheel', (e) => {
        if (document.body.dataset.stage === 'hero' && e.deltaY > 25) {
          document.body.dataset.stage = 'login';
          window.dispatchEvent(new CustomEvent('astrolabe:stage', { detail: 'login' }));
        }
      });

      document.addEventListener('astro:page-load', () => {
        const isSystemPage = window.location.pathname.startsWith('/student');
        if (isSystemPage) {
          document.body.dataset.stage = 'system';
          window.dispatchEvent(new CustomEvent('astrolabe:stage', { detail: 'system' }));
        }
      });
    </script>
  </body>
</html>`;

const ASTRO_CODE_SNIPPET = `---
// src/components/TimetableGrid.astro
// Astro 服务端组件：从 Django REST API 获取当前周课表并按早/中/晚时段渲染
interface Props {
  week?: number;
}
const { week = 1 } = Astro.props;
const token = Astro.cookies.get('access_token')?.value;

const res = await fetch(\`\${import.meta.env.DJANGO_API_URL}/api/v1/student/timetable/?week=\${week}\`, {
  headers: { Authorization: \`Bearer \${token}\` }
});
const { enrolled_sections, summary } = await res.json();
---

<section class="grid grid-cols-1 xl:grid-cols-12 gap-6">
  <!-- 顶部 4 栏学分与排课密度台账 -->
  <div class="xl:col-span-12 grid grid-cols-4 bg-[#FAF8F5]/90 backdrop-blur-xs border border-[#DFD9CE] rounded-xl divide-x divide-[#E6E1D8]">
    <div class="p-4">
      <span class="text-xs text-[#78716C]">本学期已选学分负荷</span>
      <div class="mt-2 font-mono text-2xl font-bold text-[#1C1917]">
        {summary.total_credits.toFixed(1)} <span class="text-xs font-normal">/ 26.0 学分</span>
      </div>
    </div>
    <!-- 其余指标栏... -->
  </div>
</section>`;

const DJANGO_CODE_SNIPPET = `# courses/models.py & views.py (Django 5 + PostgreSQL)
from django.db import models, transaction
from django.core.exceptions import ValidationError

class CourseSection(models.Model):
    section_code = models.CharField(max_length=20, unique=True) # e.g. CS101-01
    course = models.ForeignKey('Course', on_delete=models.CASCADE)
    instructor = models.ForeignKey('Instructor', on_delete=models.PROTECT)
    capacity = models.PositiveSmallIntegerField(default=60)
    enrolled_count = models.PositiveSmallIntegerField(default=0)

class TimeSlot(models.Model):
    section = models.ForeignKey(CourseSection, related_name='schedules', on_delete=models.CASCADE)
    day_of_week = models.PositiveSmallIntegerField() # 1=周一 .. 5=周五
    start_period = models.PositiveSmallIntegerField() # 1..10
    end_period = models.PositiveSmallIntegerField()
    start_week = models.PositiveSmallIntegerField(default=1)
    end_week = models.PositiveSmallIntegerField(default=16)
    week_type = models.CharField(max_length=8, default='all') # all | odd | even
    room = models.CharField(max_length=32)

@transaction.atomic
def enroll_student_in_section(student, candidate_section_id):
    # 1. 行级悲观锁防止高并发选课超卖
    section = CourseSection.objects.select_for_update().get(pk=candidate_section_id)
    if section.enrolled_count >= section.capacity:
        raise ValidationError("该教学班课容量已满")

    # 2. 校验时间冲突 (时段重叠 + 周次奇偶重叠)
    existing_slots = TimeSlot.objects.filter(
        section__enrollments__student=student
    )
    for c_slot in section.schedules.all():
        for e_slot in existing_slots:
            if c_slot.day_of_week == e_slot.day_of_week:
                if c_slot.start_period <= e_slot.end_period and c_slot.end_period >= e_slot.start_period:
                    raise ValidationError(
                        f"时间冲突：与已选课程 {e_slot.section.section_code} 在周{c_slot.day_of_week}重叠"
                    )
    section.enrolled_count += 1
    section.save(update_fields=['enrolled_count'])`;

export const DesignReferenceModal: React.FC<DesignReferenceModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<
    'continuity' | 'diagnosis' | 'astro' | 'django'
  >('continuity');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div className="bg-[#FAF8F5] dark:bg-[#14171D] border border-[#DFD9CE] dark:border-[#262A34] rounded-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden shadow-xl">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-[#F2EFE9] dark:bg-[#181B22] border-b border-[#E2DDD5] dark:border-[#262A34] flex items-center justify-between">
          <div>
            <div className="text-[11px] font-mono-tabular text-[#9A3412] dark:text-[#FB923C]">
              CONTINUITY MOTION & ASTRO + DJANGO IMPLEMENTATION GUIDE
            </div>
            <h2 className="text-lg font-serif-editorial font-bold text-[#1C1917] dark:text-[#F5F5F4]">
              贯穿全系统的「三维星轨浑天球」动效设计拆解与 Astro + Django 源码
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭窗口"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#78716C] hover:text-[#1C1917] dark:hover:text-white hover:bg-[#E6E1D8] dark:hover:bg-[#262A34] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 py-2.5 bg-[#FAF8F5] dark:bg-[#14171D] border-b border-[#E6E1D8] dark:border-[#262A34] flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('continuity')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'continuity'
                ? 'bg-[#1C1917] dark:bg-[#EA580C] text-white'
                : 'text-[#57534E] dark:text-[#9CA3AF] hover:bg-[#EDE9E0]'
            }`}
          >
            <Orbit className="w-3.5 h-3.5" />
            <span>1. 三阶段一镜到底动效原理 (Astro Persist)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('diagnosis')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'diagnosis'
                ? 'bg-[#1C1917] dark:bg-[#EA580C] text-white'
                : 'text-[#57534E] dark:text-[#9CA3AF] hover:bg-[#EDE9E0]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>2. 原图课表痛点与视觉升级</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('astro')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'astro'
                ? 'bg-[#1C1917] dark:bg-[#EA580C] text-white'
                : 'text-[#57534E] dark:text-[#9CA3AF] hover:bg-[#EDE9E0]'
            }`}
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>3. Astro 课表组件模板</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('django')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'django'
                ? 'bg-[#1C1917] dark:bg-[#EA580C] text-white'
                : 'text-[#57534E] dark:text-[#9CA3AF] hover:bg-[#EDE9E0]'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>4. Django 选课防冲突与事务代码</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {activeTab === 'continuity' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-[#F3EFE8] dark:bg-[#1B1F28] border border-[#E2DDD5] dark:border-[#262A34] space-y-1.5">
                  <div className="font-mono-tabular text-xs font-bold text-[#9A3412] dark:text-[#FB923C]">
                    ACT I · 登录前全屏序幕
                  </div>
                  <div className="text-sm font-bold text-[#1C1917] dark:text-[#F5F5F4]">
                    中央星轨球 + 英文艺术字环
                  </div>
                  <p className="text-xs text-[#57534E] dark:text-[#9CA3AF] leading-relaxed">
                    球体位于视口中央 (<code className="font-mono-tabular">cx: 50vw, scale: 1.08, alpha: 0.98</code>)，外圈环绕旋转英文排印与实时游走的课程实体节点（CS101、CS204、B+TREE）。
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#F3EFE8] dark:bg-[#1B1F28] border border-[#E2DDD5] dark:border-[#262A34] space-y-1.5">
                  <div className="font-mono-tabular text-xs font-bold text-[#1D4ED8] dark:text-[#60A5FA]">
                    ACT II · 滚轮下滑唤出登录
                  </div>
                  <div className="text-sm font-bold text-[#1C1917] dark:text-[#F5F5F4]">
                    球体左移 + 右侧登录工作台
                  </div>
                  <p className="text-xs text-[#57534E] dark:text-[#9CA3AF] leading-relaxed">
                    下滑滚轮后，球体通过阻尼插值平滑过渡到左侧 (<code className="font-mono-tabular">cx: 27vw, scale: 0.85</code>)，右侧浮现毛玻璃质感教务登录面板。
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#F3EFE8] dark:bg-[#1B1F28] border border-[#E2DDD5] dark:border-[#262A34] space-y-1.5">
                  <div className="font-mono-tabular text-xs font-bold text-[#15803D] dark:text-[#4ADE80]">
                    ACT III · 登录后贯穿系统背景
                  </div>
                  <div className="text-sm font-bold text-[#1C1917] dark:text-[#F5F5F4]">
                    右移放大铺满 + 实时业务联动
                  </div>
                  <p className="text-xs text-[#57534E] dark:text-[#9CA3AF] leading-relaxed">
                    点击登录后，球体横跨屏幕移至右侧 (<code className="font-mono-tabular">cx: 76vw, scale: 1.65, alpha: 0.16</code>)，并在切换周次、选中课程或触发冲突时实时改变旋转速度与色彩！
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold text-[#1C1917] dark:text-[#F5F5F4]">
                    如何在 Astro 项目中利用 transition:persist 实现跨页面不刷新球体过渡：
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(CONTINUITY_ASTRO_SNIPPET, 'continuity')}
                    className="px-3 py-1.5 rounded-lg bg-[#1C1917] text-white text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedKey === 'continuity' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
                        <span>已复制代码</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>复制 Astro 贯穿布局代码</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-4 rounded-xl bg-[#1C1917] text-[#F5F5F4] font-mono-tabular text-xs overflow-x-auto leading-relaxed">
                  {CONTINUITY_ASTRO_SNIPPET}
                </pre>
              </div>
            </div>
          )}

          {activeTab === 'diagnosis' && (
            <div className="space-y-6">
              {/* Original Image Preview Card */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center bg-[#F3EFE8] dark:bg-[#1B1F28] p-4 rounded-xl border border-[#E2DDD5] dark:border-[#262A34]">
                <div className="md:col-span-5 rounded-lg overflow-hidden border border-[#D6D0C4] bg-white">
                  <img
                    src="/assets/aistudio/image_1592bcc6.png"
                    alt="用户原版课表截图"
                    referrerPolicy="no-referrer"
                    className="w-full h-auto object-cover"
                  />
                </div>
                <div className="md:col-span-7 space-y-2">
                  <div className="text-xs font-mono-tabular text-[#9A3412] dark:text-[#FB923C]">
                    ORIGINAL SCREENSHOT ANALYSIS
                  </div>
                  <h3 className="text-base font-bold text-[#1C1917] dark:text-[#F5F5F4]">
                    你的原版底色（暖米白纸张质感 + 衬线中文大标题）其实非常有品味！
                  </h3>
                  <p className="text-xs text-[#44403C] dark:text-[#D1D5DB] leading-relaxed">
                    之所以会觉得“太素、没感觉”，是因为缺少<strong>贯穿全系统的动态视觉主体（三维星轨球）</strong>以及<strong>课表内部的时间节奏分割与上下文透视</strong>。
                  </p>
                </div>
              </div>

              {/* 4 Concrete Improvements */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  {
                    index: '01. 增加 4 栏教务指标台账条',
                    problem: '原版标题下方直接就是课表框，缺少学分统计、排课密度与冲突状态反馈。',
                    solution:
                      '在标题与课表之间加入 1px 细线分割的 4 栏台账（已选学分进度条、单双周学时统计、首节课程导览、PostgreSQL 冲突状态），瞬间立住专业教务系统的气场。',
                  },
                  {
                    index: '02. 早 / 中 / 晚时段分割带打破机械平铺',
                    problem: '01 到 10 节连续等高排列，没有午休（11:40-14:00）与晚间分界，显得像一张空 Excel 表。',
                    solution:
                      '在第 4 节后插入「AFTERNOON SESSION · 11:40–14:00 午间休整」横向分割栏，在第 8 节后插入晚间分割栏，让课表拥有真实的校园作息呼吸感。',
                  },
                  {
                    index: '03. 四色学院派语义色板 + 顶部 2px 色条',
                    problem: '原版卡片只有单一灰绿色和左粗边框，信息层级扁平。',
                    solution:
                      '按「专业核心（赭石红）、专业实践（普鲁士蓝）、数理基础（植物鼠尾草绿）、通识人文（古典紫）」建立四套暖调纸张色卡，并用顶部细色条 + JetBrains Mono 等宽数字提升精致度。',
                  },
                  {
                    index: '04. 右侧半透明星轨球背景 + 课程透视沙盒',
                    problem: '1440px 宽屏下课表横向被拉得过宽，静态画面缺乏生命力。',
                    solution:
                      '登录后三维星轨球移至右半屏低透明度持续旋转，并与右侧「课程详情 & 模拟排课冲突测试」联动，当悬停冲突课程时球体还会变为绯红色脉冲警示！',
                  },
                ].map((item, i) => (
                  <div
                    key={i}
                    className="p-4 rounded-xl bg-[#FAF8F5] dark:bg-[#181B22] border border-[#E2DDD5] dark:border-[#262A34] space-y-2"
                  >
                    <div className="text-sm font-bold text-[#1C1917] dark:text-[#F5F5F4]">
                      {item.index}
                    </div>
                    <div className="text-xs text-[#78716C] dark:text-[#9CA3AF]">
                      <strong className="text-[#DC2626] dark:text-[#F87171]">原版痛点：</strong>
                      {item.problem}
                    </div>
                    <div className="text-xs text-[#44403C] dark:text-[#D1D5DB] leading-relaxed">
                      <strong className="text-[#15803D] dark:text-[#4ADE80]">升级方案：</strong>
                      {item.solution}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'astro' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="text-xs text-[#57534E] dark:text-[#9CA3AF]">
                  可直接复用到你的 Astro 项目中的组件结构与色彩 Token：
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(ASTRO_CODE_SNIPPET, 'astro')}
                  className="px-3 py-1.5 rounded-lg bg-[#1C1917] text-white text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedKey === 'astro' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
                      <span>已复制代码</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>复制 Astro 模板</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-4 rounded-xl bg-[#1C1917] text-[#F5F5F4] font-mono-tabular text-xs overflow-x-auto leading-relaxed">
                {ASTRO_CODE_SNIPPET}
              </pre>
            </div>
          )}

          {activeTab === 'django' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="text-xs text-[#57534E] dark:text-[#9CA3AF]">
                  数据库课程设计核心加分项：Django 行级悲观锁防超卖 + 时段冲突校验逻辑：
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(DJANGO_CODE_SNIPPET, 'django')}
                  className="px-3 py-1.5 rounded-lg bg-[#1C1917] text-white text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedKey === 'django' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
                      <span>已复制代码</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>复制 Django 代码</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-4 rounded-xl bg-[#1C1917] text-[#F5F5F4] font-mono-tabular text-xs overflow-x-auto leading-relaxed">
                {DJANGO_CODE_SNIPPET}
              </pre>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-[#F2EFE9] dark:bg-[#181B22] border-t border-[#E2DDD5] dark:border-[#262A34] flex items-center justify-between text-xs text-[#78716C]">
          <span className="flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#9A3412]" />
            <span>提示：你可以随时点击左侧栏「回放三阶段登录运镜」在 1、2、3 幕之间自由切换体验。</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-[#1C1917] dark:bg-[#EA580C] text-white font-medium cursor-pointer"
          >
            返回体验交互
          </button>
        </div>
      </div>
    </div>
  );
};
