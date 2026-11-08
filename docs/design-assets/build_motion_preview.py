"""生成五套视觉方向的真实动效预览页。

设计板 scheme-*.html 是静态的；本脚本把文档里的动效参数落成可交互预览：
课程卡片入场、悬停/按压、周次切换、重播按钮。

运行：
    python docs/design-assets/build_motion_preview.py
输出：
    docs/design-assets/motion-preview.html
"""

from pathlib import Path
import sys
from string import Template

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_boards import SCHEMES  # noqa: E402

OUT = Path(__file__).resolve().parent

TIMES = ["08:00", "09:00", "10:00", "11:00", "14:00", "15:00"]

# (weekday 1-5, period_start, period_span, code, name, meta, time_text, course_color_index)
WEEKS = [
    {
        "week": 1,
        "cards": [
            (1, 1, 2, "CS101", "数据库原理", "李明 · 教五-302", "周一 1–2 节", 0),
            (2, 1, 2, "ENG201", "大学英语", "刘敏 · 教二-201", "周二 1–2 节", 1),
            (3, 5, 2, "CS103", "操作系统", "李明 · 教五-302", "周三 5–6 节", 2),
        ],
    },
    {
        "week": 3,
        "cards": [
            (1, 1, 2, "CS101", "数据库原理", "李明 · 教五-302", "周一 1–2 节", 0),
            (2, 3, 2, "CS102", "数据结构", "王芳 · 教五-401", "周二 3–4 节", 1),
            (3, 5, 2, "CS103", "操作系统", "李明 · 教五-302", "周三 5–6 节", 2),
            (4, 3, 2, "MATH101", "高等数学", "陈强 · 教三-105", "周四 3–4 节", 3),
            (5, 1, 2, "MATH102", "线性代数", "陈强 · 教三-106", "周五 1–2 节", 4),
        ],
    },
    {
        "week": 5,
        "cards": [
            (2, 3, 2, "CS102", "数据结构", "王芳 · 教五-401", "周二 3–4 节", 1),
            (3, 5, 2, "CS103", "操作系统", "李明 · 教五-302", "周三 5–6 节", 2),
            (4, 3, 2, "MATH101", "高等数学", "陈强 · 教三-105", "周四 3–4 节", 3),
            (5, 1, 2, "MATH102", "线性代数", "陈强 · 教三-106", "周五 1–2 节", 4),
            (5, 5, 2, "PE101", "体育", "赵磊 · 东操场", "周五 5–6 节", 0),
        ],
    },
]

SCHEME_META = {
    "paper": {
        "cls": "s-paper",
        "specs": ["260ms 入场", "35ms 错峰", "420ms 周切换", "cubic(.22,1,.36,1)"],
        "hover": "悬停上移 2px；周切换交叉淡入。",
    },
    "glass": {
        "cls": "s-glass",
        "specs": ["420ms 入场", "40ms 错峰", "680ms 周切换", "cubic(.34,1.56,.64,1)"],
        "hover": "悬停 scale 1.02；周切换左右滑入并轻微模糊。",
    },
    "swiss": {
        "cls": "s-swiss",
        "specs": ["180ms 入场", "15ms 错峰", "260ms 周切换", "cubic(.2,0,0,1)"],
        "hover": "硬切、不位移；悬停只提高明度。",
    },
    "planner": {
        "cls": "s-planner",
        "specs": ["340ms 入场", "45ms 错峰", "480ms 周切换", "cubic(.34,1.4,.64,1)"],
        "hover": "贴纸落位；悬停上移 2px 并轻转 0.5°。",
    },
    "night": {
        "cls": "s-night",
        "specs": ["300ms 入场", "40ms 错峰", "520ms 周切换", "cubic(.22,1,.36,1)"],
        "hover": "悬停课程色微光扩散，不缩放。",
    },
}

COMMON_CSS = """
*{box-sizing:border-box;}
html,body{margin:0;padding:0;}
body{background:#ECEAE4;color:#1A1917;font-family:"Segoe UI","Microsoft YaHei","PingFang SC",sans-serif;padding:32px 40px 54px;}
.page-head{max-width:1500px;margin:0 auto 22px;display:flex;justify-content:space-between;align-items:flex-end;gap:24px;}
.page-head h1{font-size:34px;letter-spacing:-.045em;margin:0;font-weight:650;}
.page-head p{margin:8px 0 0;font-size:13px;line-height:1.7;color:#625F58;max-width:760px;}
.page-head .note{font-size:11px;line-height:1.7;color:#7A766C;text-align:right;max-width:330px;}
.panel{max-width:1500px;margin:0 auto 18px;display:grid;grid-template-columns:240px minmax(0,1fr) 250px;gap:24px;padding:24px 26px;border-radius:20px;border:1px solid var(--panel-line);background:var(--panel-bg);color:var(--ink);font-family:var(--font-body);position:relative;overflow:hidden;}
.panel-info{display:flex;flex-direction:column;min-width:0;}
.kicker{font-family:var(--font-mono);font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);}
.panel-info h2{font-family:var(--font-display);font-size:28px;line-height:1.05;margin:8px 0 0;font-weight:650;letter-spacing:-.03em;}
.tagline{font-size:12.5px;line-height:1.65;color:var(--muted);margin-top:9px;}
.specs{display:flex;flex-wrap:wrap;gap:5px;margin-top:14px;}
.specs span{font-family:var(--font-mono);font-size:9.5px;padding:4px 7px;border:1px solid var(--panel-line);border-radius:var(--tab-radius);color:var(--muted);white-space:nowrap;}
.palette-dots{display:flex;gap:6px;margin-top:auto;padding-top:16px;}
.palette-dots i{width:16px;height:16px;border-radius:50%;border:1px solid rgba(0,0,0,.1);}
.tt-wrap{background:var(--tt-bg);border:1px solid var(--tt-line);border-radius:var(--tt-radius);padding:10px;min-width:0;}
.tt{display:grid;grid-template-columns:50px repeat(5,minmax(0,1fr));grid-template-rows:28px repeat(6,48px);border-radius:calc(var(--tt-radius) - 4px);overflow:hidden;position:relative;}
.corner{grid-column:1;grid-row:1;}
.day-head{display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:600;color:var(--muted);border-bottom:1px solid var(--tt-line);}
.period-label{display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:var(--font-mono);font-size:8px;color:var(--muted);border-right:1px solid var(--tt-line);}
.period-label b{font-size:12px;line-height:1;font-weight:600;margin-bottom:2px;}
.cell{border-right:1px solid var(--cell-line);border-bottom:1px solid var(--cell-line);}
.week-layer{display:none;}
.week-layer.is-active{display:contents;}
.card{position:relative;z-index:2;margin:4px;padding:6px 8px;overflow:hidden;display:flex;flex-direction:column;gap:1px;cursor:pointer;border-radius:var(--card-radius);transition:transform var(--hover-ms) var(--ease),box-shadow var(--hover-ms) var(--ease),filter var(--hover-ms) var(--ease),background-color var(--hover-ms) var(--ease);}
.card .code{font-family:var(--font-mono);font-size:8.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--c);}
.card .name{font-family:var(--font-display);font-size:13.5px;line-height:1.12;font-weight:650;}
.card .meta{font-size:9px;line-height:1.25;color:var(--muted);}
.card .time{font-family:var(--font-mono);font-size:8.5px;color:var(--muted);margin-top:auto;}
.week-layer.is-entering .card{animation:var(--enter-name) var(--enter-ms) var(--ease) backwards;animation-delay:calc(var(--i) * var(--stagger));}
.week-layer.is-leaving .card{animation:card-out var(--leave-ms) var(--ease) forwards;}
@keyframes card-out{to{opacity:0;transform:var(--out-transform);}}
@keyframes card-in-paper{from{opacity:0;transform:translateY(8px);}}
@keyframes card-in-glass{from{opacity:0;transform:translateY(24px) scale(.98);filter:blur(4px);}}
@keyframes card-in-swiss{from{opacity:0;}}
@keyframes card-in-planner{from{opacity:0;transform:scale(.96) rotate(1deg);}}
@keyframes card-in-night{from{opacity:0;transform:translateY(12px);}}
.controls{display:flex;flex-direction:column;gap:10px;min-width:0;}
.control-label{font-family:var(--font-mono);font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);}
.week-tabs{display:flex;gap:5px;flex-wrap:wrap;}
.week-tab,.replay{font:inherit;font-size:11px;padding:7px 10px;border:1px solid var(--panel-line);border-radius:var(--tab-radius);background:var(--tab-bg);color:var(--tab-ink);cursor:pointer;transition:background var(--hover-ms) var(--ease),color var(--hover-ms) var(--ease),border-color var(--hover-ms) var(--ease);}
.week-tab.is-active{background:var(--tab-active-bg);color:var(--tab-active-ink);border-color:var(--tab-active-bg);}
.replay{background:var(--accent);color:var(--accent-ink);border-color:var(--accent);margin-top:2px;}
.hint{font-size:10.5px;line-height:1.7;color:var(--muted);margin-top:auto;}
.foot{max-width:1500px;margin:14px auto 0;font-size:11px;line-height:1.7;color:#77736B;display:flex;justify-content:space-between;gap:20px;}
@media (max-width:1180px){body{padding:22px 18px 40px;}.page-head{flex-direction:column;align-items:flex-start;}.page-head .note{text-align:left;}.panel{grid-template-columns:1fr;}.tt-wrap{order:2;}.controls{order:3;}.hint{margin-top:8px;}.palette-dots{padding-top:10px;}}
@media (prefers-reduced-motion: reduce){.week-layer.is-entering .card,.week-layer.is-leaving .card{animation:none !important;opacity:1 !important;transform:none !important;filter:none !important;}}
"""

SCHEME_CSS = {
    "paper": """
.s-paper{
  --panel-bg:#FAF9F5;--panel-line:#E3DACC;--ink:#141413;--muted:#6F6D66;--accent:#A9583E;--accent-ink:#FFF9F2;
  --font-display:Georgia,"Times New Roman","SimSun","Noto Serif SC",serif;
  --font-body:"Segoe UI","Microsoft YaHei","PingFang SC",sans-serif;
  --font-mono:Consolas,"Cascadia Code",monospace;
  --tt-bg:#F3EFE6;--tt-line:#E2DCCF;--tt-radius:14px;--cell-line:#EEE9DE;
  --card-radius:9px;--tab-radius:8px;--tab-bg:#F4F0E7;--tab-ink:#5F5C55;--tab-active-bg:#A9583E;--tab-active-ink:#FFF9F2;
  --enter-name:card-in-paper;--enter-ms:260ms;--stagger:35ms;--leave-ms:200ms;--hover-ms:180ms;--ease:cubic-bezier(.22,1,.36,1);--out-transform:translateY(-4px);
  background-image:radial-gradient(rgba(20,20,19,.045) .6px,transparent .8px);background-size:7px 7px;
}
.s-paper .card{background:color-mix(in srgb,var(--c) 8%,#FFFFFF);border:1px solid #E3DACC;border-left:4px solid var(--c);box-shadow:0 10px 22px -18px rgba(20,20,19,.55);}
.s-paper .card:hover{transform:translateY(-2px);box-shadow:0 14px 26px -18px rgba(20,20,19,.65);}
.s-paper .day-head{font-family:var(--font-mono);font-size:10px;}
.s-paper .palette-dots i{border-color:rgba(20,20,19,.12);}
""",
    "glass": """
.s-glass{
  --panel-bg:radial-gradient(700px 420px at 8% 0%,rgba(255,217,199,.55),transparent 60%),radial-gradient(700px 500px at 95% 8%,rgba(207,227,255,.6),transparent 62%),radial-gradient(600px 480px at 70% 100%,rgba(230,217,255,.55),transparent 62%),#F5F5F7;
  --panel-line:rgba(255,255,255,.82);--ink:#1D1D1F;--muted:#6E6E73;--accent:#0071E3;--accent-ink:#FFFFFF;
  --font-display:"Segoe UI","Microsoft YaHei","PingFang SC",sans-serif;
  --font-body:"Segoe UI","Microsoft YaHei","PingFang SC",sans-serif;
  --font-mono:Consolas,"Cascadia Code",monospace;
  --tt-bg:rgba(255,255,255,.38);--tt-line:rgba(255,255,255,.75);--tt-radius:18px;--cell-line:rgba(29,29,31,.07);
  --card-radius:14px;--tab-radius:999px;--tab-bg:rgba(255,255,255,.55);--tab-ink:#1D1D1F;--tab-active-bg:#0071E3;--tab-active-ink:#FFFFFF;
  --enter-name:card-in-glass;--enter-ms:420ms;--stagger:40ms;--leave-ms:300ms;--hover-ms:220ms;--ease:cubic-bezier(.34,1.56,.64,1);--out-transform:translateX(-12px);
  box-shadow:0 30px 70px -50px rgba(31,41,55,.55);
}
.s-glass .card{background:linear-gradient(135deg,color-mix(in srgb,var(--c) 20%,rgba(255,255,255,.74)),rgba(255,255,255,.54));border:1px solid color-mix(in srgb,var(--c) 30%,#FFFFFF);border-left:4px solid var(--c);backdrop-filter:blur(18px) saturate(150%);box-shadow:0 18px 36px -24px color-mix(in srgb,var(--c) 70%,transparent);}
.s-glass .card:hover{transform:scale(1.02);box-shadow:0 22px 40px -24px color-mix(in srgb,var(--c) 78%,transparent);}
.s-glass .card:active{transform:scale(.98);}
.s-glass .day-head{font-family:var(--font-mono);font-size:10px;}
.s-glass .palette-dots i{border-color:rgba(29,29,31,.1);}
""",
    "swiss": """
.s-swiss{
  --panel-bg:#F7F7F5;--panel-line:#111111;--ink:#111111;--muted:#6B6B66;--accent:#C63A00;--accent-ink:#FFFFFF;
  --font-display:Arial,"Helvetica Neue","Microsoft YaHei",sans-serif;
  --font-body:Arial,"Helvetica Neue","Microsoft YaHei",sans-serif;
  --font-mono:Consolas,"Cascadia Code",monospace;
  --tt-bg:#F7F7F5;--tt-line:#111111;--tt-radius:0;--cell-line:#D9D9D4;
  --card-radius:3px;--tab-radius:0;--tab-bg:transparent;--tab-ink:#111111;--tab-active-bg:#111111;--tab-active-ink:#FFFFFF;
  --enter-name:card-in-swiss;--enter-ms:180ms;--stagger:15ms;--leave-ms:120ms;--hover-ms:120ms;--ease:cubic-bezier(.2,0,0,1);--out-transform:translateY(-2px);
  background-image:linear-gradient(rgba(17,17,17,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(17,17,17,.035) 1px,transparent 1px);background-size:46px 46px;
}
.s-swiss .card{background:var(--c);border:0;color:#FFFFFF;}
.s-swiss .card .code{color:rgba(255,255,255,.72);}
.s-swiss .card .name{font-weight:800;letter-spacing:-.02em;}
.s-swiss .card .meta{color:rgba(255,255,255,.82);}
.s-swiss .card .time{color:rgba(255,255,255,.72);}
.s-swiss .card:hover{filter:brightness(1.1);}
.s-swiss .day-head{font-weight:700;text-transform:uppercase;color:#111111;}
.s-swiss .period-label{font-weight:700;color:#111111;}
.s-swiss .palette-dots i{border-color:#111111;}
""",
    "planner": """
.s-planner{
  --panel-bg:#FFF9F0;--panel-line:#EADFD0;--ink:#2B2A28;--muted:#7A756B;--accent:#5F7F63;--accent-ink:#FFFFFF;
  --font-display:"Trebuchet MS","Microsoft YaHei","PingFang SC",sans-serif;
  --font-body:"Trebuchet MS","Microsoft YaHei","PingFang SC",sans-serif;
  --font-mono:Consolas,"Cascadia Code",monospace;
  --tt-bg:#FFFDF8;--tt-line:#EADFD0;--tt-radius:20px;--cell-line:#E7DCCB;
  --card-radius:16px;--tab-radius:999px;--tab-bg:#FFFDF8;--tab-ink:#5F5348;--tab-active-bg:#5F7F63;--tab-active-ink:#FFFFFF;
  --enter-name:card-in-planner;--enter-ms:340ms;--stagger:45ms;--leave-ms:200ms;--hover-ms:240ms;--ease:cubic-bezier(.34,1.4,.64,1);--out-transform:translateY(8px);
}
.s-planner .card{background:color-mix(in srgb,var(--c) 22%,#FFF9F0);border:1px solid color-mix(in srgb,var(--c) 48%,#FFF9F0);box-shadow:0 12px 24px -20px rgba(80,60,40,.55);overflow:visible;}
.s-planner .card::before{content:"";position:absolute;top:-5px;left:14px;width:32px;height:9px;border-radius:2px;background:color-mix(in srgb,var(--c) 44%,#FFF9F0);transform:rotate(-3deg);}
.s-planner .card .code{color:color-mix(in srgb,var(--c) 78%,#2B2A28);}
.s-planner .card .name{font-weight:800;}
.s-planner .card:hover{transform:translateY(-2px) rotate(.5deg);box-shadow:0 16px 28px -20px rgba(80,60,40,.6);}
.s-planner .palette-dots i{border-color:rgba(80,60,40,.18);}
""",
    "night": """
.s-night{
  --panel-bg:radial-gradient(600px 380px at 16% -8%,rgba(94,106,210,.3),transparent 65%),radial-gradient(520px 360px at 88% 0%,rgba(93,184,166,.14),transparent 65%),#0F1115;
  --panel-line:#23252A;--ink:#F7F8F8;--muted:#8A8F98;--accent:#5E6AD2;--accent-ink:#FFFFFF;
  --font-display:"Segoe UI","Microsoft YaHei","PingFang SC",sans-serif;
  --font-body:"Segoe UI","Microsoft YaHei","PingFang SC",sans-serif;
  --font-mono:Consolas,"Cascadia Code",monospace;
  --tt-bg:#0B0D11;--tt-line:#1D2026;--tt-radius:14px;--cell-line:rgba(255,255,255,.055);
  --card-radius:12px;--tab-radius:8px;--tab-bg:#151A21;--tab-ink:#D7DBE3;--tab-active-bg:#5E6AD2;--tab-active-ink:#FFFFFF;
  --enter-name:card-in-night;--enter-ms:300ms;--stagger:40ms;--leave-ms:260ms;--hover-ms:180ms;--ease:cubic-bezier(.22,1,.36,1);--out-transform:translateY(8px);
  box-shadow:0 30px 70px -55px #000000;
}
.s-night .card{background:#151A21;border:1px solid rgba(255,255,255,.08);border-top:2px solid var(--c);box-shadow:0 0 0 1px color-mix(in srgb,var(--c) 8%,transparent),0 12px 30px -24px color-mix(in srgb,var(--c) 70%,transparent);}
.s-night .card .code{color:var(--c);}
.s-night .card .meta{color:#9AA1AC;}
.s-night .card .time{color:#737985;}
.s-night .card:hover{box-shadow:0 0 22px -4px color-mix(in srgb,var(--c) 55%,transparent),0 12px 30px -24px color-mix(in srgb,var(--c) 70%,transparent);}
.s-night .period-label{color:#62666D;}
.s-night .palette-dots i{border-color:rgba(255,255,255,.22);}
""",
}

JS = """
(function () {
  function leaveMs(panel) {
    var raw = getComputedStyle(panel).getPropertyValue('--leave-ms').trim();
    var n = parseFloat(raw);
    if (isNaN(n)) return 200;
    return raw.indexOf('ms') > -1 ? n : n * 1000;
  }

  function replay(panel) {
    var active = panel.querySelector('.week-layer.is-active');
    if (!active) return;
    active.classList.remove('is-entering');
    void active.offsetWidth;
    active.classList.add('is-entering');
    window.clearTimeout(active._enterTimer);
    active._enterTimer = window.setTimeout(function () {
      active.classList.remove('is-entering');
    }, 1600);
  }

  function switchWeek(panel, week) {
    var current = panel.querySelector('.week-layer.is-active');
    var next = panel.querySelector('.week-layer[data-week="' + week + '"]');
    if (!next || next === current) return;

    panel.querySelectorAll('.week-tab').forEach(function (b) {
      var on = b.getAttribute('data-week') === week;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !current) {
      if (current) current.classList.remove('is-active');
      next.classList.add('is-active');
      return;
    }

    current.classList.remove('is-entering');
    current.classList.add('is-leaving');
    window.setTimeout(function () {
      current.classList.remove('is-active', 'is-leaving');
      next.classList.add('is-active');
      replay(panel);
    }, leaveMs(panel));
  }

  document.querySelectorAll('.panel').forEach(function (panel) {
    panel.querySelectorAll('.week-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchWeek(panel, btn.getAttribute('data-week'));
      });
    });
    var replayBtn = panel.querySelector('.replay');
    if (replayBtn) {
      replayBtn.addEventListener('click', function () { replay(panel); });
    }
    window.setTimeout(function () { replay(panel); }, 140);
  });
})();
"""

PAGE = Template(
    """<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>五套方向 · 真实动效预览</title>
<style>
$common_css
$scheme_css
</style>
</head>
<body>
<header class="page-head">
  <div>
    <h1>五套方向的真实动效预览</h1>
    <p>之前的 5 张设计板是静态截图，只有动效参数。这个页面把参数做成可交互预览：每个方案都能切换周次、悬停课程卡片、重播入场。先看动效气质，再定方向。</p>
  </div>
  <div class="note">每个面板中间是 5 天 × 6 节的课表局部。<br>右侧可切换第 1 / 3 / 5 周；<br>「重播入场」可重复看卡片入场。</div>
</header>
$panels
<div class="foot">
  <span>学生选课与成绩管理系统 · 前端视觉方向 · 动效预览</span>
  <span>建议组合：A 的暖白/陶土 + C 的课表网格 + B 的少量弹簧</span>
</div>
<script>
$js
</script>
</body>
</html>"""
)


def render_cards(scheme: dict, week: dict) -> str:
    parts = []
    for i, (day, start, span, code, name, meta, time_text, ci) in enumerate(week["cards"]):
        color = scheme["courses"][ci % len(scheme["courses"])]
        parts.append(
            f'<div class="card" tabindex="0" style="grid-column:{day + 1};'
            f'grid-row:{start + 1} / span {span};--c:{color};--i:{i}">'
            f'<div class="code">{code}</div>'
            f'<div class="name">{name}</div>'
            f'<div class="meta">{meta}</div>'
            f'<div class="time">{time_text}</div>'
            f"</div>"
        )
    return "".join(parts)


def render_timetable(scheme: dict) -> str:
    parts = ['<div class="corner"></div>']
    for i, day in enumerate(["周一", "周二", "周三", "周四", "周五"]):
        parts.append(
            f'<div class="day-head" style="grid-column:{i + 2};grid-row:1">{day}</div>'
        )
    for p, t in enumerate(TIMES):
        parts.append(
            f'<div class="period-label" style="grid-column:1;grid-row:{p + 2}">'
            f"<b>{p + 1:02d}</b><span>{t}</span></div>"
        )
    for p in range(6):
        for d in range(5):
            parts.append(
                f'<div class="cell" style="grid-column:{d + 2};grid-row:{p + 2}"></div>'
            )
    for week in WEEKS:
        cls = "week-layer is-active" if week["week"] == 3 else "week-layer"
        parts.append(f'<div class="{cls}" data-week="{week["week"]}">')
        parts.append(render_cards(scheme, week))
        parts.append("</div>")
    return "".join(parts)


def render_panel(scheme: dict) -> str:
    meta = SCHEME_META[scheme["key"]]
    specs = "".join(f"<span>{s}</span>" for s in meta["specs"])
    dots = "".join(
        f'<i style="background:{hexv}" title="{role} {hexv}"></i>'
        for hexv, role, _ in scheme["palette"]
    )
    tabs = "".join(
        f'<button class="week-tab{" is-active" if w["week"] == 3 else ""}" '
        f'data-week="{w["week"]}" aria-pressed="{"true" if w["week"] == 3 else "false"}">'
        f'第 {w["week"]} 周</button>'
        for w in WEEKS
    )
    return f"""
<section class="panel {meta['cls']}">
  <div class="panel-info">
    <div class="kicker">方案 {scheme['letter']} / {scheme['name_en']}</div>
    <h2>{scheme['name_zh']}</h2>
    <div class="tagline">{scheme['tagline']}</div>
    <div class="specs">{specs}</div>
    <div class="palette-dots">{dots}</div>
  </div>
  <div class="tt-wrap">
    <div class="tt">{render_timetable(scheme)}</div>
  </div>
  <div class="controls">
    <div class="control-label">周次切换</div>
    <div class="week-tabs">{tabs}</div>
    <button class="replay">重播入场</button>
    <div class="hint">{meta['hover']}<br>悬停课程卡片可试交互反馈。</div>
  </div>
</section>"""


def main() -> None:
    panels = "".join(render_panel(s) for s in SCHEMES)
    scheme_css = "\n".join(SCHEME_CSS[s["key"]] for s in SCHEMES)
    html = PAGE.substitute(
        common_css=COMMON_CSS,
        scheme_css=scheme_css,
        panels=panels,
        js=JS,
    )
    out = OUT / "motion-preview.html"
    out.write_text(html, encoding="utf-8")
    print("wrote", out)


if __name__ == "__main__":
    main()
