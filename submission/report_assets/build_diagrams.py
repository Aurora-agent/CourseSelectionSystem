# -*- coding: utf-8 -*-
"""生成课程报告用的系统功能模块图、流程图和时序图（SVG -> PNG）。"""
import os
import sys
import html

sys.stdout.reconfigure(encoding="utf-8")
from playwright.sync_api import sync_playwright

OUT = os.path.join(os.path.dirname(__file__), "diagrams")
os.makedirs(OUT, exist_ok=True)
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
FONT = "'Microsoft YaHei','Noto Sans SC','SimHei',sans-serif"
MONO = "'JetBrains Mono','Consolas',monospace"


def esc(s):
    return html.escape(str(s), quote=True)


def text_block(x, y, lines, size=22, anchor="middle", weight="normal", fill="#111", family=FONT, lh=1.45):
    out = []
    for i, line in enumerate(lines):
        dy = i * size * lh
        out.append(
            f'<text x="{x}" y="{y + dy}" font-family="{family}" font-size="{size}" '
            f'font-weight="{weight}" fill="{fill}" text-anchor="{anchor}">{esc(line)}</text>'
        )
    return "\n".join(out)


def centered_text(x, y, lines, size=22, weight="normal", fill="#111", family=FONT, lh=1.45):
    """y is the vertical centre of the whole text block."""
    n = len(lines)
    first = y - (n - 1) * size * lh / 2 + size * 0.35
    return text_block(x, first, lines, size=size, weight=weight, fill=fill, family=family, lh=lh)


def box(x, y, w, h, lines, size=22, fill="#f7f7f7", stroke="#333", rx=8, weight="normal", dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return (
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" '
        f'stroke="{stroke}" stroke-width="1.6"{d}/>\n'
        + centered_text(x + w / 2, y + h / 2, lines, size=size, weight=weight)
    )


def diamond(cx, cy, w, h, lines, size=20, fill="#fff8e8", stroke="#8a5a00"):
    pts = f"{cx},{cy-h/2} {cx+w/2},{cy} {cx},{cy+h/2} {cx-w/2},{cy}"
    return (
        f'<polygon points="{pts}" fill="{fill}" stroke="{stroke}" stroke-width="1.6"/>\n'
        + centered_text(cx, cy, lines, size=size)
    )


def arrow(x1, y1, x2, y2, label=None, dashed=False, color="#333", lx=None, ly=None, size=17):
    dash = ' stroke-dasharray="7 5"' if dashed else ""
    out = (
        f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{color}" stroke-width="1.7" '
        f'marker-end="url(#arrow)"{dash}/>'
    )
    if label:
        mx = (x1 + x2) / 2 if lx is None else lx
        my = (y1 + y2) / 2 if ly is None else ly
        out += (
            f'<text x="{mx}" y="{my}" font-family="{FONT}" font-size="{size}" fill="#333" '
            f'text-anchor="middle" stroke="#fff" stroke-width="4" paint-order="stroke">{esc(label)}</text>'
        )
    return out


def header(w, h):
    return (
        f'<rect width="{w}" height="{h}" fill="#ffffff"/>'
        '<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" '
        'markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
        '<path d="M 0 0 L 10 5 L 0 10 z" fill="#333"/></marker></defs>'
    )


# ---------------------------------------------------------------- 图 2-1
def module_diagram():
    w, h = 1680, 850
    s = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">',
        header(w, h),
    ]
    # root
    s.append(box(540, 40, 600, 72, ["学生选课与成绩管理系统"], size=34, fill="#37474f", stroke="#263238", weight="bold"))
    s.append(centered_text(840, 76, ["学生选课与成绩管理系统"], size=34, weight="bold", fill="#ffffff"))
    cols = [
        ("学生端", ["登录与鉴权", "教学班检索", "选课 / 退课", "我的课表", "成绩查询", "个人信息"]),
        ("教师端", ["登录与鉴权", "我的课程 / 名单", "成绩项配置", "成绩录入 / 修改", "班级统计与排名", "课表 / 个人信息"]),
        ("管理端", ["基础数据维护", "教学班与排课", "账号与角色", "全局统计", "平均分前 10"]),
        ("数据库支撑", ["14 张业务表", "9 个视图", "2 个函数", "11 个触发器", "索引与 EXCLUDE 约束"]),
    ]
    col_x = [80, 470, 860, 1250]
    col_w = 340
    head_y = 190
    bus_y = 145
    s.append(f'<line x1="840" y1="112" x2="840" y2="{bus_y}" stroke="#333" stroke-width="1.7"/>')
    for cx in [x + col_w / 2 for x in col_x]:
        s.append(f'<line x1="840" y1="{bus_y}" x2="{cx}" y2="{bus_y}" stroke="#333" stroke-width="1.7"/>')
        s.append(arrow(cx, bus_y, cx, head_y, color="#333"))
    for (title, items), x in zip(cols, col_x):
        s.append(box(x, head_y, col_w, 62, [title], size=28, fill="#546e7a", stroke="#37474f", weight="bold"))
        s.append(centered_text(x + col_w / 2, head_y + 31, [title], size=28, weight="bold", fill="#ffffff"))
        y = head_y + 92
        for item in items:
            s.append(box(x + 24, y, col_w - 48, 58, [item], size=23, fill="#f5f5f5", stroke="#9e9e9e", rx=6))
            y += 76
    s.append("</svg>")
    return w, h, "\n".join(s)


# ---------------------------------------------------------------- 图 3-4 选课流程
def select_flow():
    w, h = 1200, 1740
    s = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">',
        header(w, h),
    ]
    cx = 470
    s.append(box(cx - 150, 30, 300, 54, ["开始：学生提交选课"], size=21, fill="#e8f5e9", stroke="#2e7d32"))
    y = 110
    decisions = [
        ("学生与账号有效？", "STUDENT_INACTIVE\n学生已停用"),
        ("教学班状态为 open？", "CLASS_NOT_OPEN\n班级未开放"),
        ("在选课窗口内？", "SELECT_WINDOW_CLOSED\n窗口已关闭"),
        ("未选同一教学班？", "DUPLICATE_CLASS\n重复选班"),
        ("本学期未选同课程？", "SAME_COURSE_SELECTED\n同学期同课程"),
        ("已选人数 < 容量？", "CLASS_FULL\n教学班已满"),
        ("与已选课程无时间重叠？", "TIME_CONFLICT\n时间冲突"),
    ]
    dw, dh = 210, 62
    s.append(arrow(cx, 84, cx, y - dh / 2 - 6))
    for q, err in decisions:
        cy = y + dh / 2
        s.append(diamond(cx, cy, dw, dh, [q], size=19))
        ex, ey = 845, cy - 27
        s.append(arrow(cx + dw / 2, cy, ex, cy, label="否", lx=(cx + dw / 2 + ex) / 2, ly=cy - 8))
        code, cn = err.split("\n")
        s.append(box(ex, ey, 300, 54, [code, cn], size=16, fill="#fff5f5", stroke="#c62828", rx=5))
        next_y = cy + dh / 2 + 78
        s.append(arrow(cx, cy + dh / 2, cx, next_y - 4, label="是", lx=cx + 18, ly=cy + dh / 2 + 36, size=16))
        y = next_y
    s.append(box(cx - 230, y, 460, 96, ["重修资格判定", "历史最高合格 → ALREADY_PASSED", "有不及格完整总评 → type=retake", "其余 → type=normal"], size=17, fill="#fff8e8", stroke="#8a5a00"))
    y2 = y + 96
    s.append(arrow(cx, y2, cx, y2 + 58))
    s.append(box(cx - 210, y2 + 58, 420, 72, ["锁定教学班行与学生行", "插入 status='selected' 的 enrollment 记录"], size=19, fill="#e3f2fd", stroke="#1565c0"))
    y3 = y2 + 58 + 72
    s.append(arrow(cx, y3, cx, y3 + 52))
    s.append(box(cx - 190, y3 + 52, 380, 56, ["触发器兜底校验并返回 enrollment_id"], size=19, fill="#e3f2fd", stroke="#1565c0"))
    y4 = y3 + 52 + 56
    s.append(arrow(cx, y4, cx, y4 + 50))
    s.append(box(cx - 120, y4 + 50, 240, 50, ["结束"], size=21, fill="#e8f5e9", stroke="#2e7d32"))
    s.append(f'<text x="60" y="{h-40}" font-family="{FONT}" font-size="17" fill="#555">注：任一判断为“否”即回滚事务并返回对应错误码；Django 层负责鉴权与中文提示。</text>')
    s.append("</svg>")
    return w, h, "\n".join(s)


# ---------------------------------------------------------------- 图 3-5 成绩流程
def grade_flow():
    w, h = 1200, 1500
    s = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">',
        header(w, h),
    ]
    cx = 470
    s.append(box(cx - 160, 30, 320, 54, ["开始：教师进入教学班"], size=21, fill="#e8f5e9", stroke="#2e7d32"))
    y = 110
    s.append(arrow(cx, 84, cx, y - 24))
    s.append(box(cx - 230, y, 460, 72, ["配置 / 确认成绩项（名称、权重、排序）", "已录入成绩则成绩项锁定"], size=19, fill="#f5f5f5", stroke="#616161"))
    y += 72 + 56
    s.append(arrow(cx, y - 56, cx, y - 26))
    cy = y + 31
    s.append(diamond(cx, cy, 230, 62, ["权重合计 = 100？"], size=19))
    s.append(arrow(cx + 115, cy, 845, cy, label="否", lx=700, ly=cy - 8))
    s.append(box(845, cy - 27, 300, 54, ["WEIGHT_SUM_INVALID", "权重和不等于 100"], size=16, fill="#fff5f5", stroke="#c62828", rx=5))
    y = cy + 31 + 78
    s.append(arrow(cx, cy + 31, cx, y - 4, label="是", lx=cx + 18, ly=cy + 62, size=16))
    s.append(box(cx - 215, y, 430, 56, ["保存成绩项（事务提交时延迟校验）"], size=19, fill="#e3f2fd", stroke="#1565c0"))
    y += 56 + 54
    s.append(arrow(cx, y - 54, cx, y - 24))
    s.append(box(cx - 235, y, 470, 58, ["读取学生名单与成绩矩阵"], size=19, fill="#f5f5f5", stroke="#616161"))
    y += 58 + 54
    s.append(arrow(cx, y - 54, cx, y - 24))
    s.append(box(cx - 235, y, 470, 58, ["按学生 × 成绩项录入 / 修改分数"], size=19, fill="#f5f5f5", stroke="#616161"))
    y += 58 + 56
    s.append(arrow(cx, y - 56, cx, y - 26))
    cy = y + 31
    s.append(diamond(cx, cy, 230, 62, ["分数在 0–100？"], size=19))
    s.append(arrow(cx + 115, cy, 845, cy, label="否", lx=700, ly=cy - 8))
    s.append(box(845, cy - 27, 300, 54, ["SCORE_OUT_OF_RANGE", "分数越界"], size=16, fill="#fff5f5", stroke="#c62828", rx=5))
    y = cy + 31 + 68
    s.append(arrow(cx, cy + 31, cx, y - 4, label="是", lx=cx + 18, ly=cy + 62, size=16))
    cy = y + 31
    s.append(diamond(cx, cy, 250, 62, ["成绩项属于本教学班？"], size=19))
    s.append(arrow(cx + 125, cy, 845, cy, label="否", lx=700, ly=cy - 8))
    s.append(box(845, cy - 27, 300, 54, ["GRADE_ITEM_MISMATCH", "成绩项归属错误"], size=16, fill="#fff5f5", stroke="#c62828", rx=5))
    y = cy + 31 + 78
    s.append(arrow(cx, cy + 31, cx, y - 4, label="是", lx=cx + 18, ly=cy + 62, size=16))
    s.append(box(cx - 215, y, 430, 64, ["UPSERT grade", "更新 updated_by_id / updated_at"], size=18, fill="#e3f2fd", stroke="#1565c0"))
    y += 64 + 52
    s.append(arrow(cx, y - 52, cx, y - 22))
    s.append(box(cx - 245, y, 490, 70, ["视图 v_enrollment_total 计算总评", "任一分项未录 → 总评为 NULL"], size=19, fill="#e8f5e9", stroke="#2e7d32"))
    y += 70 + 52
    s.append(arrow(cx, y - 52, cx, y - 22))
    s.append(box(cx - 205, y, 410, 54, ["教师查看统计、分数段与班内排名"], size=19, fill="#f5f5f5", stroke="#616161"))
    y += 54 + 50
    s.append(arrow(cx, y - 50, cx, y - 20))
    s.append(box(cx - 110, y, 220, 50, ["结束"], size=21, fill="#e8f5e9", stroke="#2e7d32"))
    s.append(f'<text x="60" y="{h-36}" font-family="{FONT}" font-size="17" fill="#555">注：权重和的最终校验由可延迟约束触发器在事务提交时完成；成绩只保留最后修改人及时间。</text>')
    s.append("</svg>")
    return w, h, "\n".join(s)


# ---------------------------------------------------------------- 图 3-6 登录时序
def login_sequence():
    w, h = 1400, 1040
    s = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">',
        header(w, h),
    ]
    actors = [("用户 / 浏览器", 170), ("Astro 前端", 470), ("Django + DRF", 780), ("PostgreSQL", 1080)]
    top, bh = 40, 62
    for name, x in actors:
        s.append(box(x - 110, top, 220, bh, [name], size=22, fill="#eceff1", stroke="#37474f", weight="bold"))
        s.append(f'<line x1="{x}" y1="{top+bh}" x2="{x}" y2="{h-90}" stroke="#78909c" stroke-width="1.2" stroke-dasharray="6 6"/>')

    def self_msg(y, a, label, width=100):
        x = actors[a][1]
        s.append(f'<path d="M {x} {y} L {x+width} {y} L {x+width} {y+38} L {x+4} {y+38}" fill="none" stroke="#333" stroke-width="1.7" marker-end="url(#arrow)"/>')
        s.append(f'<text x="{x+width/2}" y="{y-8}" font-family="{FONT}" font-size="17" fill="#333" text-anchor="middle" stroke="#fff" stroke-width="4" paint-order="stroke">{esc(label)}</text>')

    s.append(arrow(170, 150, 470, 150, label="① 输入学号/工号、密码并提交", lx=320, ly=140))
    s.append(arrow(470, 205, 780, 205, label="② POST /api/auth/login", lx=625, ly=195))
    s.append(arrow(780, 260, 1080, 260, label="③ 查询 account / student / teacher", lx=930, ly=250))
    s.append(arrow(1080, 315, 780, 315, label="④ 账号、角色、密码哈希", dashed=True, lx=930, ly=305))
    self_msg(365, 2, "⑤ 校验哈希、签发 JWT")
    s.append(arrow(780, 455, 470, 455, label="⑥ 200 {access, refresh, user.role}", dashed=True, lx=625, ly=445))
    s.append(arrow(470, 510, 170, 510, label="⑦ localStorage 保存 token", lx=320, ly=500))
    s.append(arrow(470, 565, 170, 565, label="⑧ 按角色跳转学生端/教师端/Admin", lx=320, ly=555))
    s.append(arrow(170, 640, 780, 640, label="⑨ 后续请求 Authorization: Bearer <access>", lx=475, ly=630))
    self_msg(690, 2, "⑩ 校验 JWT、角色与对象级权限")
    s.append(arrow(780, 790, 1080, 790, label="⑪ 查询/写入业务数据", lx=930, ly=780))
    s.append(arrow(1080, 845, 780, 845, label="⑫ 结果集", dashed=True, lx=930, ly=835))
    s.append(arrow(780, 900, 170, 900, label="⑬ 200 业务数据", dashed=True, lx=475, ly=890))
    s.append(f'<text x="60" y="{h-40}" font-family="{FONT}" font-size="17" fill="#555">注：access 默认 60 分钟；401 时先用 refresh 换新 access，失败则回到登录页。</text>')
    s.append("</svg>")
    return w, h, "\n".join(s)


def render(svg_path, png_path, w, h):
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROME, headless=True, args=["--no-sandbox"])
        ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=2)
        page = ctx.new_page()
        page.goto("file:///" + svg_path.replace("\\", "/"))
        page.wait_for_timeout(500)
        page.screenshot(path=png_path, clip={"x": 0, "y": 0, "width": w, "height": h})
        browser.close()


if __name__ == "__main__":
    specs = [
        ("system_modules", module_diagram()),
        ("select_flow", select_flow()),
        ("grade_flow", grade_flow()),
        ("login_sequence", login_sequence()),
    ]
    for name, (w, h, svg) in specs:
        sp = os.path.join(OUT, name + ".svg")
        pp = os.path.join(OUT, name + ".png")
        with open(sp, "w", encoding="utf-8") as f:
            f.write(svg)
        render(sp, pp, w, h)
        print("built", pp, w, h)
