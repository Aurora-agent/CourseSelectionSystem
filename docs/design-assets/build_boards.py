"""生成前端配色/动效方案的可视化设计板（静态 HTML）。

运行：
    python docs/design-assets/build_boards.py
然后用 docs/design-assets/render_boards.py 截图。
"""

from pathlib import Path
from string import Template

OUT = Path(__file__).resolve().parent

SCHEMES = [
    {
        "key": "paper",
        "letter": "A",
        "name_zh": "纸上的学期",
        "name_en": "Paper & Clay",
        "tagline": "温暖、安静、像一本摊开的课程手帐",
        "mood": "编辑式排版 · 纸张质感 · 克制的陶土色",
        "chips": ["Anthropic 式暖白", "宋体标题", "低饱和课程色", "轻动效"],
        "palette": [
            ("#FAF9F5", "画布", "ivory"),
            ("#141413", "墨色", "ink"),
            ("#6F6D66", "次级文字", "muted"),
            ("#D97757", "陶土", "clay"),
            ("#A9583E", "深陶土", "clay-deep"),
            ("#E3DACC", "燕麦", "oat"),
            ("#6A9BCC", "天空", "sky"),
            ("#788C5D", "橄榄", "olive"),
        ],
        "courses": ["#A9583E", "#6A9BCC", "#788C5D", "#C46686", "#D97757"],
        "course_bg": "color-mix(in srgb, var(--c) 8%, #FFFFFF)",
        "font_display": 'Georgia, "Times New Roman", "SimSun", "Noto Serif SC", serif',
        "font_body": '"Segoe UI", "Microsoft YaHei", "PingFang SC", sans-serif',
        "font_mono": 'Consolas, "Cascadia Code", monospace',
        "motion": ["180ms", "260ms", "420ms", "cubic-bezier(.22,1,.36,1)"],
        "motion_note": "卡片淡入上移 8px，35ms 错峰；周切换交叉淡入；悬停只抬 2px。",
        "font_short": "衬线标题 + 系统无衬线正文",
        "theme_css": """
        body{background:#FAF9F5;color:#141413;font-family:"Segoe UI","Microsoft YaHei","PingFang SC",sans-serif;}
        body::before{content:"";position:fixed;inset:0;pointer-events:none;opacity:.55;
          background-image:radial-gradient(rgba(20,20,19,.05) .6px,transparent .8px);background-size:7px 7px;}
        .hero h1,.panel-title,.type-display,.course-name{font-family:Georgia,"Times New Roman","SimSun","Noto Serif SC",serif;}
        .hero h1{font-weight:500;letter-spacing:-.035em;}
        .kicker,.eyebrow,.panel-sub,.course-code,.course-time,.period-label,.type-mono{font-family:Consolas,"Cascadia Code",monospace;}
        .chip{border:1px solid #DED8CB;background:#F4F0E7;color:#5F5C55;}
        .palette-item{border:1px solid rgba(20,20,19,.07);border-radius:10px;}
        .timetable-panel{background:#F3EFE6;border:1px solid #E2DCCF;border-radius:18px;}
        .tt{background:#FAF8F2;border:1px solid #E8E2D6;border-radius:12px;}
        .cell{border-right:1px solid #EEE9DE;border-bottom:1px solid #EEE9DE;}
        .day-head{color:#6F6D66;border-bottom:1px solid #E5DFD2;}
        .period-label{color:#8A867C;border-right:1px solid #E5DFD2;}
        .course{background:var(--course-bg);border:1px solid #E3DACC;border-left:4px solid var(--c);
          box-shadow:0 10px 22px -18px rgba(20,20,19,.55);border-radius:9px;}
        .course-name{font-size:17px;line-height:1.15;font-weight:600;color:#1B1A18;}
        .course-code{color:var(--c);font-size:10px;letter-spacing:.08em;}
        .course-meta{color:#6F6D66;}
        .course-time{color:#8A867C;}
        .side-card{background:#FFFDF8;border:1px solid #E3DACC;border-radius:14px;}
        .btn-primary{background:#A9583E;color:#FFF9F2;border-color:#A9583E;}
        .btn-secondary{background:#FFFDF8;color:#3B3935;border-color:#D8D1C2;}
        .pill{background:#EFE9DE;color:#5E5A52;}
        .input{background:#FFFDF8;border:1px solid #D8D1C2;color:#6F6D66;}
        .badge{background:#E7EFE8;color:#4D6B50;}
        .legend{color:#7A766C;}
        .footer{color:#8A867C;}
        """,
    },
    {
        "key": "glass",
        "letter": "B",
        "name_zh": "雾面校园",
        "name_en": "Frosted Campus",
        "tagline": "有空气感、有光，但不过度炫技",
        "mood": "Apple 式留白 · 毛玻璃 · 轻弹簧动效",
        "chips": ["柔和网格渐变", "玻璃卡片", "弹簧缓动", "大圆角"],
        "palette": [
            ("#F5F5F7", "画布", "canvas"),
            ("#1D1D1F", "墨色", "ink"),
            ("#6E6E73", "次级文字", "muted"),
            ("#0071E3", "苹果蓝", "blue"),
            ("#0A84FF", "亮蓝", "blue-light"),
            ("#FF9F0A", "橙色", "orange"),
            ("#30D158", "绿色", "green"),
            ("#BF5AF2", "紫色", "purple"),
        ],
        "courses": ["#0A84FF", "#FF9F0A", "#30D158", "#BF5AF2", "#FF375F"],
        "course_bg": "rgba(255,255,255,.58)",
        "font_display": '"Segoe UI", "Microsoft YaHei", "PingFang SC", sans-serif',
        "font_body": '"Segoe UI", "Microsoft YaHei", "PingFang SC", sans-serif',
        "font_mono": 'Consolas, "Cascadia Code", monospace',
        "motion": ["220ms", "420ms", "680ms", "cubic-bezier(.34,1.56,.64,1)"],
        "motion_note": "卡片悬停 scale 1.02，按下 0.98；周切换滑入 24px 并轻微模糊；页面只做一次错峰入场。",
        "font_short": "系统无衬线 + 大字号标题",
        "theme_css": """
        body{color:#1D1D1F;font-family:"Segoe UI","Microsoft YaHei","PingFang SC",sans-serif;
          background:
            radial-gradient(900px 600px at 8% 0%, #FFD9C7 0%, transparent 60%),
            radial-gradient(900px 700px at 95% 10%, #CFE3FF 0%, transparent 62%),
            radial-gradient(800px 700px at 70% 100%, #E6D9FF 0%, transparent 62%),
            #F5F5F7;}
        body::before{content:"";position:fixed;inset:-10%;pointer-events:none;
          background:radial-gradient(closest-side,rgba(255,255,255,.5),transparent 70%);
          filter:blur(30px);}
        .hero h1{font-weight:700;letter-spacing:-.055em;}
        .kicker,.eyebrow,.panel-sub,.course-code,.course-time,.period-label,.type-mono{font-family:Consolas,"Cascadia Code",monospace;}
        .chip{background:rgba(255,255,255,.55);border:1px solid rgba(255,255,255,.8);color:#4B4B50;
          backdrop-filter:blur(12px);}
        .palette-item{background:rgba(255,255,255,.45);border:1px solid rgba(255,255,255,.75);
          border-radius:16px;backdrop-filter:blur(12px);}
        .timetable-panel,.side-card{background:rgba(255,255,255,.55);border:1px solid rgba(255,255,255,.8);
          border-radius:26px;backdrop-filter:blur(26px) saturate(140%);
          box-shadow:0 30px 70px -45px rgba(31,41,55,.5);}
        .tt{background:rgba(255,255,255,.35);border:1px solid rgba(255,255,255,.75);border-radius:18px;}
        .cell{border-right:1px solid rgba(29,29,31,.07);border-bottom:1px solid rgba(29,29,31,.07);}
        .day-head{color:#5E5E64;border-bottom:1px solid rgba(29,29,31,.08);}
        .period-label{color:#7A7A80;border-right:1px solid rgba(29,29,31,.08);}
        .course{background:linear-gradient(135deg,color-mix(in srgb,var(--c) 20%,rgba(255,255,255,.74)),rgba(255,255,255,.54));border:1px solid color-mix(in srgb,var(--c) 30%,#FFFFFF);border-left:4px solid var(--c);
          border-radius:18px;backdrop-filter:blur(18px) saturate(150%);
          box-shadow:0 18px 36px -24px color-mix(in srgb,var(--c) 70%,transparent);}
        .course::after{content:"";position:absolute;right:10px;top:10px;width:8px;height:8px;border-radius:50%;
          background:var(--c);box-shadow:0 0 0 5px color-mix(in srgb,var(--c) 16%,transparent);}
        .course-name{font-size:17px;line-height:1.15;font-weight:700;color:#1D1D1F;}
        .course-code{color:var(--c);font-size:10px;letter-spacing:.08em;}
        .course-meta{color:#6E6E73;}
        .course-time{color:#8A8A90;}
        .btn-primary{background:#0071E3;color:#FFFFFF;border-color:#0071E3;border-radius:999px;}
        .btn-secondary{background:rgba(255,255,255,.6);color:#1D1D1F;border-color:rgba(255,255,255,.9);border-radius:999px;}
        .pill{background:rgba(0,113,227,.1);color:#0066CC;}
        .input{background:rgba(255,255,255,.6);border:1px solid rgba(29,29,31,.12);color:#8A8A90;border-radius:12px;}
        .badge{background:rgba(48,209,88,.14);color:#1B6B35;}
        .legend{color:#6E6E73;}
        .footer{color:#6E6E73;}
        """,
    },
    {
        "key": "swiss",
        "letter": "C",
        "name_zh": "瑞士信号",
        "name_en": "Swiss Signal",
        "tagline": "像一张被设计师重新排过的课表",
        "mood": "网格 · 大字号 · 一个高饱和信号色",
        "chips": ["瑞士网格", "无衬线", "信号橙", "硬边卡片"],
        "palette": [
            ("#F7F7F5", "画布", "canvas"),
            ("#111111", "墨色", "ink"),
            ("#6B6B66", "次级文字", "muted"),
            ("#FF4D00", "信号橙", "signal"),
            ("#C63A00", "深橙", "signal-text"),
            ("#D9D9D4", "网格", "grid"),
            ("#002FA7", "克莱因蓝", "klein"),
            ("#E8E8E3", "面板", "panel"),
        ],
        "courses": ["#C63A00", "#002FA7", "#0F6B5C", "#6A3FA0", "#1D4ED8"],
        "course_bg": "var(--c)",
        "font_display": '"Arial", "Helvetica Neue", "Microsoft YaHei", sans-serif',
        "font_body": '"Arial", "Helvetica Neue", "Microsoft YaHei", sans-serif',
        "font_mono": 'Consolas, "Cascadia Code", monospace',
        "motion": ["120ms", "180ms", "260ms", "cubic-bezier(.2,0,0,1)"],
        "motion_note": "网格线自上而下画出 260ms；周数字翻转 180ms；卡片 15ms 错峰硬切，不做弹跳。",
        "font_short": "Grotesk 无衬线 + 等宽数字",
        "theme_css": """
        body{background:#F7F7F5;color:#111111;font-family:Arial,"Helvetica Neue","Microsoft YaHei",sans-serif;}
        body::before{content:"";position:fixed;inset:0;pointer-events:none;opacity:.45;
          background-image:linear-gradient(rgba(17,17,17,.035) 1px,transparent 1px),
                           linear-gradient(90deg,rgba(17,17,17,.035) 1px,transparent 1px);
          background-size:46px 46px;}
        .hero h1{font-weight:800;letter-spacing:-.07em;text-transform:uppercase;}
        .kicker,.eyebrow,.panel-sub,.course-code,.course-time,.period-label,.type-mono{font-family:Consolas,"Cascadia Code",monospace;}
        .chip{border:1px solid #111;background:transparent;color:#111;border-radius:0;}
        .palette-item{border:1px solid #111;border-radius:0;background:#F7F7F5;}
        .timetable-panel{background:#F7F7F5;border:1px solid #111;border-radius:0;}
        .tt{background:#F7F7F5;border:1px solid #111;border-radius:0;}
        .cell{border-right:1px solid #D9D9D4;border-bottom:1px solid #D9D9D4;}
        .day-head{color:#111;border-bottom:1px solid #111;font-weight:700;text-transform:uppercase;}
        .period-label{color:#111;border-right:1px solid #111;font-weight:700;}
        .course{background:var(--c);border:0;border-radius:3px;color:#fff;}
        .course-name{font-size:17px;line-height:1.12;font-weight:800;letter-spacing:-.02em;color:#fff;}
        .course-code{color:rgba(255,255,255,.72);font-size:10px;letter-spacing:.1em;}
        .course-meta{color:rgba(255,255,255,.82);}
        .course-time{color:rgba(255,255,255,.72);}
        .side-card{background:#F7F7F5;border:1px solid #111;border-radius:0;}
        .btn-primary{background:#111;color:#fff;border-color:#111;border-radius:0;}
        .btn-secondary{background:transparent;color:#111;border-color:#111;border-radius:0;}
        .pill{background:#E8E8E3;color:#111;border-radius:0;}
        .input{background:transparent;border:1px solid #111;color:#6B6B66;border-radius:0;}
        .badge{background:#FF4D00;color:#fff;border-radius:0;}
        .legend{color:#6B6B66;}
        .footer{color:#6B6B66;}
        """,
    },
    {
        "key": "planner",
        "letter": "D",
        "name_zh": "校园手帐",
        "name_en": "Campus Planner",
        "tagline": "把一学期排成一张愿意每天打开的贴纸页",
        "mood": "柔和粉彩 · 圆角 · 手帐贴纸感",
        "chips": ["粉彩课程色", "贴纸胶带", "圆润字形", "轻弹簧"],
        "palette": [
            ("#FFF9F0", "画布", "paper"),
            ("#2B2A28", "墨色", "ink"),
            ("#7A756B", "次级文字", "muted"),
            ("#C77D77", "腮红", "blush"),
            ("#5F7F63", "鼠尾草", "sage"),
            ("#557F9E", "雾蓝", "mist"),
            ("#B07A1E", "蜂蜜", "honey"),
            ("#8A6A9E", "丁香", "lilac"),
        ],
        "courses": ["#C77D77", "#5F7F63", "#557F9E", "#B07A1E", "#8A6A9E"],
        "course_bg": "color-mix(in srgb, var(--c) 16%, #FFF9F0)",
        "font_display": '"Trebuchet MS", "Microsoft YaHei", sans-serif',
        "font_body": '"Trebuchet MS", "Microsoft YaHei", "PingFang SC", sans-serif',
        "font_mono": 'Consolas, "Cascadia Code", monospace',
        "motion": ["240ms", "340ms", "480ms", "cubic-bezier(.34,1.4,.64,1)"],
        "motion_note": "卡片像贴纸一样落位：scale .96→1、旋转 1°，45ms 错峰；周切换做轻微 shuffle。",
        "font_short": "圆润无衬线 + 等宽数字",
        "theme_css": """
        body{background:#FFF9F0;color:#2B2A28;font-family:"Trebuchet MS","Microsoft YaHei","PingFang SC",sans-serif;}
        body::before{content:"";position:fixed;inset:0;pointer-events:none;opacity:.5;
          background-image:radial-gradient(rgba(43,42,40,.045) .7px,transparent .9px);background-size:9px 9px;}
        .hero h1{font-weight:800;letter-spacing:-.04em;}
        .kicker,.eyebrow,.panel-sub,.course-code,.course-time,.period-label,.type-mono{font-family:Consolas,"Cascadia Code",monospace;}
        .chip{background:#FBE3D6;border:1px solid #EBC9B8;color:#8B4E45;border-radius:999px;}
        .palette-item{background:#FFFDF8;border:1px solid #EADFD0;border-radius:18px;}
        .timetable-panel{background:#FFFDF8;border:1px solid #EADFD0;border-radius:26px;
          box-shadow:0 28px 60px -48px rgba(80,60,40,.45);}
        .tt{background:#FFF9F0;border:1px solid #EADFD0;border-radius:20px;}
        .cell{border-right:1px dashed #E7DCCB;border-bottom:1px dashed #E7DCCB;}
        .day-head{color:#7A756B;border-bottom:1px dashed #E2D5C2;}
        .period-label{color:#9A9285;border-right:1px dashed #E2D5C2;}
        .course{background:color-mix(in srgb,var(--c) 22%,#FFF9F0);border:1px solid color-mix(in srgb,var(--c) 48%,#FFF9F0);
          border-radius:18px;box-shadow:0 12px 24px -20px rgba(80,60,40,.55);overflow:visible;}
        .course::before{content:"";position:absolute;top:-7px;left:18px;width:42px;height:13px;border-radius:3px;
          background:color-mix(in srgb,var(--c) 44%,#FFF9F0);transform:rotate(-3deg);opacity:.95;}
        .course-name{font-size:16px;line-height:1.15;font-weight:800;color:#2B2A28;}
        .course-code{color:color-mix(in srgb,var(--c) 78%,#2B2A28);font-size:10px;letter-spacing:.08em;}
        .course-meta{color:#6E685E;}
        .course-time{color:#8C8579;}
        .side-card{background:#FFFDF8;border:1px solid #EADFD0;border-radius:22px;
          box-shadow:0 20px 44px -40px rgba(80,60,40,.4);}
        .btn-primary{background:#5F7F63;color:#fff;border-color:#5F7F63;border-radius:999px;}
        .btn-secondary{background:#FFFDF8;color:#5F5348;border-color:#DECFBC;border-radius:999px;}
        .pill{background:#F6E7C9;color:#8A6418;}
        .input{background:#FFFDF8;border:1px solid #DECFBC;color:#8C8579;border-radius:14px;}
        .badge{background:#E3EEDF;color:#416046;border-radius:999px;}
        .legend{color:#7A756B;}
        .footer{color:#8C8579;}
        """,
    },
    {
        "key": "night",
        "letter": "E",
        "name_zh": "夜航自习室",
        "name_en": "Night Study",
        "tagline": "为晚间自习、专注和一点点科技感准备",
        "mood": "深色 · 低亮度层次 · 极光与微光",
        "chips": ["Linear 式深色", "低对比层次", "微光边框", "安静动效"],
        "palette": [
            ("#08090A", "画布", "canvas"),
            ("#F7F8F8", "主文字", "text"),
            ("#8A8F98", "次级文字", "muted"),
            ("#5E6AD2", "靛蓝", "indigo"),
            ("#7C8CFF", "亮靛", "indigo-light"),
            ("#E8A55A", "琥珀", "amber"),
            ("#5DB8A6", "薄荷", "mint"),
            ("#23252A", "边框", "line"),
        ],
        "courses": ["#7C8CFF", "#E8A55A", "#5DB8A6", "#C084FC", "#F07178"],
        "course_bg": "#151A21",
        "font_display": '"Segoe UI", "Microsoft YaHei", "PingFang SC", sans-serif',
        "font_body": '"Segoe UI", "Microsoft YaHei", "PingFang SC", sans-serif',
        "font_mono": 'Consolas, "Cascadia Code", monospace',
        "motion": ["180ms", "300ms", "520ms", "cubic-bezier(.22,1,.36,1)"],
        "motion_note": "悬停时课程色微光扩散；周切换淡入 + 12px 位移；顶部极光 12s 缓慢漂移。",
        "font_short": "系统无衬线 + 等宽数字",
        "theme_css": """
        body{background:#08090A;color:#F7F8F8;font-family:"Segoe UI","Microsoft YaHei","PingFang SC",sans-serif;}
        body::before{content:"";position:fixed;inset:-20%;pointer-events:none;opacity:.55;
          background:
            radial-gradient(700px 420px at 18% -5%, rgba(94,106,210,.28), transparent 65%),
            radial-gradient(620px 400px at 88% 0%, rgba(93,184,166,.14), transparent 65%),
            radial-gradient(500px 360px at 60% 100%, rgba(232,165,90,.10), transparent 65%);
          filter:blur(30px);}
        .hero h1{font-weight:700;letter-spacing:-.05em;}
        .kicker,.eyebrow,.panel-sub,.course-code,.course-time,.period-label,.type-mono{font-family:Consolas,"Cascadia Code",monospace;}
        .chip{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);color:#B7BDC8;}
        .palette-item{background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.09);border-radius:12px;}
        .timetable-panel,.side-card{background:#0F1115;border:1px solid #23252A;border-radius:20px;
          box-shadow:0 30px 70px -55px #000;}
        .tt{background:#0B0D11;border:1px solid #1D2026;border-radius:14px;}
        .cell{border-right:1px solid rgba(255,255,255,.055);border-bottom:1px solid rgba(255,255,255,.055);}
        .day-head{color:#8A8F98;border-bottom:1px solid rgba(255,255,255,.08);}
        .period-label{color:#62666D;border-right:1px solid rgba(255,255,255,.08);}
        .course{background:#151A21;border:1px solid rgba(255,255,255,.08);border-top:2px solid var(--c);
          border-radius:12px;box-shadow:0 0 0 1px color-mix(in srgb,var(--c) 8%,transparent),
          0 12px 30px -24px color-mix(in srgb,var(--c) 70%,transparent);}
        .course-name{font-size:16px;line-height:1.15;font-weight:700;color:#F7F8F8;}
        .course-code{color:var(--c);font-size:10px;letter-spacing:.08em;}
        .course-meta{color:#9AA1AC;}
        .course-time{color:#737985;}
        .btn-primary{background:#5E6AD2;color:#fff;border-color:#5E6AD2;border-radius:10px;}
        .btn-secondary{background:#151A21;color:#D7DBE3;border-color:#2A2D34;border-radius:10px;}
        .pill{background:rgba(94,106,210,.16);color:#AEB6FF;}
        .input{background:#0E1014;border:1px solid #2A2D34;color:#737985;border-radius:10px;}
        .badge{background:rgba(93,184,166,.14);color:#8ED9CB;}
        .legend{color:#737985;}
        .footer{color:#62666D;}
        """,
    },
]

PAGE = Template(
    """<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>$letter · $name_zh</title>
<style>
*{box-sizing:border-box;}
html,body{margin:0;padding:0;}
body{width:1500px;height:1100px;overflow:hidden;position:relative;}
.board{position:relative;z-index:1;width:1500px;height:1100px;padding:40px 52px 28px;}
.hero{display:flex;justify-content:space-between;align-items:flex-end;gap:30px;height:150px;}
.kicker{font-size:12px;letter-spacing:.16em;text-transform:uppercase;opacity:.72;}
.hero h1{font-size:72px;line-height:.95;margin:12px 0 0;}
.tagline{font-size:19px;margin:14px 0 0;opacity:.82;}
.hero-note{max-width:360px;text-align:right;font-size:13px;line-height:1.7;opacity:.72;}
.chips{display:flex;gap:8px;margin-top:18px;flex-wrap:wrap;}
.chip{font-size:12px;padding:6px 11px;border-radius:999px;}
.palette{display:grid;grid-template-columns:repeat(8,1fr);gap:10px;margin-top:22px;height:116px;}
.swatch{height:58px;border-radius:8px;position:relative;overflow:hidden;outline:1px solid rgba(127,127,127,.38);outline-offset:-1px;}
.swatch:after{content:"";position:absolute;inset:0;box-shadow:inset 0 0 0 1px rgba(0,0,0,.06);border-radius:8px;}
.palette-item{padding:8px;display:flex;flex-direction:column;justify-content:space-between;}
.swatch-meta{display:flex;justify-content:space-between;gap:4px;font-size:10px;line-height:1.25;opacity:.78;}
.swatch-meta b{font-family:Consolas,monospace;font-weight:500;}
.content{display:grid;grid-template-columns:1.52fr 1fr;gap:26px;margin-top:20px;height:660px;}
.timetable-panel{padding:20px;height:660px;}
.panel-title{display:flex;justify-content:space-between;align-items:baseline;font-size:17px;font-weight:600;margin-bottom:14px;}
.panel-sub{font-size:10px;letter-spacing:.08em;opacity:.58;font-weight:400;}
.tt{height:540px;display:grid;grid-template-columns:58px repeat(5,1fr);grid-template-rows:38px repeat(6,1fr);border-radius:12px;overflow:hidden;position:relative;}
.corner{grid-column:1;grid-row:1;}
.day-head{display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:600;}
.period-label{display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:9px;padding:4px 0;text-align:center;}
.period-label b{font-size:13px;line-height:1;font-weight:600;letter-spacing:.02em;}
.period-label span{font-size:8px;opacity:.55;margin-top:3px;}
.cell{position:relative;}
.course{position:relative;z-index:2;margin:5px 4px;padding:9px 10px 8px;overflow:hidden;display:flex;flex-direction:column;gap:3px;}
.course-code{font-size:10px;letter-spacing:.07em;text-transform:uppercase;}
.course-name{font-size:16px;line-height:1.13;}
.course-meta{font-size:10.5px;line-height:1.25;margin-top:auto;}
.course-time{font-size:9.5px;line-height:1.2;}
.legend{font-size:11px;margin-top:12px;display:flex;justify-content:space-between;gap:16px;}
.legend-dots{display:flex;gap:6px;align-items:center;}
.legend-dot{width:8px;height:8px;border-radius:50%;display:inline-block;}
.side{display:flex;flex-direction:column;gap:16px;height:660px;}
.side-card{padding:18px 20px;}
.eyebrow{font-size:10px;letter-spacing:.18em;text-transform:uppercase;opacity:.6;margin-bottom:10px;}
.type-display{font-size:40px;line-height:1.05;margin-bottom:8px;}
.type-body{font-size:12.5px;line-height:1.65;opacity:.75;}
.type-mono{font-size:11px;margin-top:10px;padding-top:10px;border-top:1px solid currentColor;opacity:.55;}
.ui-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;}
.btn{font:inherit;font-size:12px;border:1px solid transparent;padding:8px 14px;cursor:default;}
.pill{font-size:11px;padding:5px 9px;border-radius:999px;}
.input{height:32px;flex:1;min-width:110px;border-radius:8px;display:flex;align-items:center;padding:0 10px;font-size:11px;opacity:.75;}
.badge{font-size:10px;padding:4px 8px;border-radius:999px;}
.motion-card{flex:1;display:flex;flex-direction:column;}
.motion-head{display:flex;justify-content:space-between;align-items:baseline;}
.motion-time{display:flex;gap:6px;margin-top:10px;}
.time-chip{flex:1;padding:8px 6px;border-radius:7px;background:rgba(127,127,127,.09);font-family:Consolas,monospace;font-size:10px;text-align:center;}
.time-chip b{display:block;font-size:13px;margin-bottom:2px;}
.curve{margin-top:12px;display:flex;gap:12px;align-items:center;}
.curve svg{width:150px;height:70px;overflow:visible;}
.curve-note{font-size:10.5px;line-height:1.55;opacity:.7;}
.footer{display:flex;justify-content:space-between;margin-top:16px;font-size:10.5px;letter-spacing:.04em;opacity:.66;}
$theme_css
</style>
</head>
<body>
<div class="board">
  <header class="hero">
    <div>
      <div class="kicker">方案 $letter <span style="opacity:.45">/</span> $name_en</div>
      <h1>$name_zh</h1>
      <div class="tagline">$tagline</div>
      <div class="chips">$chips</div>
    </div>
    <div class="hero-note">$mood<br><span style="opacity:.6">配色 / 字体 / 课程卡片 / 动效</span></div>
  </header>

  <section class="palette">
    $swatches
  </section>

  <div class="content">
    <section class="timetable-panel">
      <div class="panel-title"><span>第 3 周 · 课程卡片</span><span class="panel-sub">5×12 课表的局部 / 周一至周五</span></div>
      <div class="tt">
        <div class="corner"></div>
        $day_heads
        $period_labels
        $cells
        $courses
      </div>
      <div class="legend">
        <span class="legend-dots"><i class="legend-dot" style="background:$c1"></i><i class="legend-dot" style="background:$c2"></i><i class="legend-dot" style="background:$c3"></i><i class="legend-dot" style="background:$c4"></i><span style="margin-left:4px">课程颜色按课程固定分配，跨页面一致</span></span>
        <span>空单元格保持安静，不做重边框</span>
      </div>
    </section>

    <aside class="side">
      <section class="side-card">
        <div class="eyebrow">Typography</div>
        <div class="type-display">Aa 课程</div>
        <div class="type-body">$type_note</div>
        <div class="type-mono">MONO · 08:00–09:40 · CS101</div>
      </section>

      <section class="side-card">
        <div class="eyebrow">Components</div>
        <div class="ui-row">
          <button class="btn btn-primary">选课</button>
          <button class="btn btn-secondary">查看详情</button>
          <span class="pill">第 3 周</span>
          <span class="badge">有余量</span>
        </div>
        <div class="ui-row" style="margin-top:10px;">
          <div class="input">搜索课程名称 / 代码</div>
          <span class="pill">周一</span>
          <span class="pill">1–2 节</span>
        </div>
      </section>

      <section class="side-card motion-card">
        <div class="motion-head"><div class="eyebrow" style="margin:0">Motion</div><span class="pill">$motion_ease_short</span></div>
        <div class="motion-time">
          <div class="time-chip"><b>$m1</b>hover</div>
          <div class="time-chip"><b>$m2</b>card</div>
          <div class="time-chip"><b>$m3</b>week</div>
        </div>
        <div class="curve">
          $curve_svg
          <div class="curve-note">$motion_note</div>
        </div>
      </section>
    </aside>
  </div>

  <div class="footer"><span>$name_en · 设计方向提案</span><span>配色、字体、卡片与动效仅作方向讨论，正式布局下一步展开</span></div>
</div>
</body>
</html>"""
)


def curve_svg(bezier):
    x1, y1, x2, y2 = [float(v) for v in bezier.strip("cubic-bezier()").split(",")]
    def pt(x, y):
        return 10 + x * 130, 62 - y * 52
    p1 = pt(x1, y1)
    p2 = pt(x2, y2)
    p3 = pt(1, 1)
    return (
        f'<svg viewBox="0 0 150 72" aria-hidden="true">'
        f'<path d="M10 62 C{p1[0]:.1f} {p1[1]:.1f}, {p2[0]:.1f} {p2[1]:.1f}, {p3[0]:.1f} {p3[1]:.1f}" '
        f'fill="none" stroke="currentColor" stroke-width="2" opacity=".75"/>'
        f'<circle cx="10" cy="62" r="3" fill="currentColor" opacity=".55"/>'
        f'<circle cx="140" cy="10" r="3" fill="currentColor" opacity=".55"/>'
        f'</svg>'
    )


def render_scheme(s):
    swatches = []
    for hexv, role, en in s["palette"]:
        text = "#FFFFFF" if hexv.lower() in {"#141413", "#111111", "#002fa7", "#a9583e", "#c63a00", "#5f7f63", "#557f9e", "#b07a1e", "#8a6a9e", "#5e6ad2", "#7c8cff", "#08090a"} else "#141413"
        swatches.append(
            f'<div class="palette-item"><div class="swatch" style="background:{hexv}"></div>'
            f'<div class="swatch-meta"><span>{role}<br><b>{hexv}</b></span><span style="opacity:.5">{en}</span></div></div>'
        )

    days = ["周一", "周二", "周三", "周四", "周五"]
    day_heads = "".join(
        f'<div class="day-head" style="grid-column:{i+2};grid-row:1">{d}</div>'
        for i, d in enumerate(days)
    )
    times = ["08:00", "09:00", "10:00", "11:00", "14:00", "15:00"]
    period_labels = "".join(
        f'<div class="period-label" style="grid-column:1;grid-row:{i+2}"><b>{i+1:02d}</b><span>{t}</span></div>'
        for i, t in enumerate(times)
    )
    cells = "".join(
        f'<div class="cell" style="grid-column:{d+2};grid-row:{p+2}"></div>'
        for p in range(6)
        for d in range(5)
    )

    course_defs = [
        (1, 1, 2, "CS101", "数据库原理", "李明 · 教五-302", "周一 1–2 节", 0),
        (2, 3, 4, "CS102", "数据结构", "王芳 · 教五-401", "周二 3–4 节", 1),
        (3, 5, 6, "CS103", "操作系统", "李明 · 教五-302", "周三 5–6 节", 2),
        (4, 3, 4, "MATH101", "高等数学", "陈强 · 教三-105", "周四 3–4 节", 3),
        (5, 1, 2, "MATH102", "线性代数", "陈强 · 教三-106", "周五 1–2 节", 4),
    ]
    courses = []
    for day, p_start, p_end, code, name, meta, time_text, ci in course_defs:
        color = s["courses"][ci]
        bg = s["course_bg"]
        courses.append(
            f'<div class="course" style="grid-column:{day+1};grid-row:{p_start+1} / span {p_end-p_start+1};'
            f'--c:{color};--course-bg:{bg};">'
            f'<div class="course-code">{code}</div>'
            f'<div class="course-name">{name}</div>'
            f'<div class="course-meta">{meta}</div>'
            f'<div class="course-time">{time_text}</div>'
            f"</div>"
        )

    chips = "".join(f'<span class="chip">{c}</span>' for c in s["chips"])
    m1, m2, m3, ease = s["motion"]
    type_note = (
        "标题用衬线字体建立纸张感，正文用系统无衬线保证中文小字号清晰；"
        "时间与课程代码用等宽字体，让课表更像可读的表格。"
        if s["key"] == "paper"
        else "标题用大字号无衬线、收紧字距；正文保持中性，时间与代码用等宽字体。"
    )
    html = PAGE.substitute(
        letter=s["letter"],
        name_zh=s["name_zh"],
        name_en=s["name_en"],
        tagline=s["tagline"],
        mood=s["mood"],
        chips=chips,
        swatches="".join(swatches),
        day_heads=day_heads,
        period_labels=period_labels,
        cells=cells,
        courses="".join(courses),
        c1=s["courses"][0],
        c2=s["courses"][1],
        c3=s["courses"][2],
        c4=s["courses"][3],
        type_note=type_note,
        m1=m1,
        m2=m2,
        m3=m3,
        motion_ease_short=ease.replace("cubic-bezier", "cubic"),
        motion_note=s["motion_note"],
        curve_svg=curve_svg(ease),
        theme_css=s["theme_css"],
    )
    path = OUT / f"scheme-{s['key']}.html"
    path.write_text(html, encoding="utf-8")
    print("wrote", path.name)


OVERVIEW = Template(
    """<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>五套配色方向</title>
<style>
*{box-sizing:border-box;}html,body{margin:0;}
body{width:1500px;height:760px;background:#F3F1EC;font-family:"Segoe UI","Microsoft YaHei",sans-serif;color:#1A1917;padding:38px 46px;}
.head{display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:26px;}
.head h1{font-size:40px;letter-spacing:-.04em;margin:0;}
.head p{margin:8px 0 0;font-size:13px;opacity:.65;}
.head .note{font-size:11px;opacity:.55;text-align:right;line-height:1.7;}
.grid{display:grid;grid-template-columns:repeat(5,1fr);gap:14px;}
.col{background:#fff;border:1px solid #E2DED5;border-radius:16px;padding:14px;height:500px;position:relative;overflow:hidden;}
.col .letter{font-size:11px;letter-spacing:.14em;opacity:.55;font-family:Consolas,monospace;}
.col h2{font-size:22px;margin:8px 0 3px;letter-spacing:-.03em;}
.col .en{font-size:10px;letter-spacing:.08em;opacity:.5;text-transform:uppercase;}
.col .tag{font-size:11px;line-height:1.6;opacity:.72;margin-top:10px;min-height:52px;}
.swatches{display:flex;gap:4px;margin-top:10px;}
.sw{width:100%;height:30px;border-radius:5px;outline:1px solid rgba(127,127,127,.35);outline-offset:-1px;}
.sw-meta{display:flex;justify-content:space-between;font-size:8px;opacity:.5;margin-top:4px;font-family:Consolas,monospace;}
.mini{margin-top:14px;border-radius:12px;padding:10px;background:#F8F7F3;border:1px solid #ECE8DF;}
.mini .row{display:flex;justify-content:space-between;font-size:9px;opacity:.55;margin-bottom:7px;}
.mini .card{border-radius:9px;padding:9px 10px;color:#fff;font-size:11px;line-height:1.35;}
.mini .card small{display:block;opacity:.75;font-size:8px;margin-top:4px;}
.col .style{font-size:9.5px;line-height:1.65;opacity:.6;margin-top:12px;}
.dot{display:inline-block;width:6px;height:6px;border-radius:50%;margin-right:4px;vertical-align:1px;}
.foot{margin-top:20px;display:flex;justify-content:space-between;font-size:10px;opacity:.5;}
</style></head><body>
<div class="head">
  <div><h1>五套前端配色方向</h1><p>先选气质，再谈布局；每套都包含课程色、字体与动效性格。</p></div>
  <div class="note">截图中的课程表为 5×12 课表的局部<br>正式页面会保留完整 12 节与周次切换</div>
</div>
<div class="grid">$cols</div>
<div class="foot"><span>学生选课与成绩管理系统 · 前端设计提案</span><span>建议先选 1 套主方向，或指定 A 的配色 + C 的课表结构 + B 的动效</span></div>
</body></html>"""
)


def render_overview():
    cols = []
    for s in SCHEMES:
        sw = "".join(
            f'<div class="sw" style="background:{hexv}"></div>' for hexv, _, _ in s["palette"]
        )
        meta = "".join(
            f"<span>{hexv}</span>" for hexv, _, _ in s["palette"][:3]
        ) + '<span style="opacity:.45">共 8 色</span>'
        c = s["courses"][0]
        bg = s["course_bg"]
        card_style = (
            f"background:{c};color:#fff;" if s["key"] in {"swiss"} else
            f"background:{bg};border:1px solid {c}55;color:{'#F7F8F8' if s['key']=='night' else '#1B1A18'};"
        )
        col = f"""
        <div class="col" style="{'background:#0B0D11;color:#F7F8F8;border-color:#23252A;' if s['key']=='night' else ''}">
          <div class="letter">方案 {s['letter']}</div>
          <h2>{s['name_zh']}</h2>
          <div class="en">{s['name_en']}</div>
          <div class="tag">{s['tagline']}</div>
          <div class="swatches">{sw}</div>
          <div class="sw-meta">{meta}</div>
          <div class="mini" style="{'background:#0F1115;border-color:#23252A;' if s['key']=='night' else ''}">
            <div class="row"><span>第 3 周</span><span>周一</span></div>
            <div class="card" style="{card_style}">数据库原理<small>李明 · 教五-302 · 1–2 节</small></div>
            <div class="card" style="{card_style} margin-top:6px;opacity:.72;">操作系统<small>李明 · 教五-302 · 5–6 节</small></div>
            <div class="card" style="{card_style} margin-top:6px;opacity:.48;">高等数学<small>陈强 · 教三-105 · 3–4 节</small></div>
          </div>
          <div class="style"><span class="dot" style="background:{s['courses'][0]}"></span>{s['mood']}<br><span class="dot" style="background:{s['courses'][1]}"></span>{s['motion'][0]} / {s['motion'][1]} / {s['motion'][2]} · {s['motion'][3]}<br><span class="dot" style="background:{s['courses'][2]}"></span>字体：{s['font_short']}</div>
        </div>"""
        cols.append(col)
    (OUT / "overview.html").write_text(
        OVERVIEW.substitute(cols="".join(cols)), encoding="utf-8"
    )
    print("wrote overview.html")


if __name__ == "__main__":
    for scheme in SCHEMES:
        render_scheme(scheme)
    render_overview()
