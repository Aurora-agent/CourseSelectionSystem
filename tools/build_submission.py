# -*- coding: utf-8 -*-
"""生成课程设计提交内容一：Excel 功能清单 + Word 文档（含表格截图）。

用法：
    python tools/build_submission.py

输出：
    submission/第16组_软件功能清单.xlsx
    submission/第16组_学生选课管理系统.docx
    submission/assets/功能清单_第N页.png
"""

from __future__ import annotations

import math
import re
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from docx import Document
from docx.enum.section import WD_ORIENT, WD_SECTION
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, Side
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "submission"
ASSETS = OUT / "assets"
XLSX = OUT / "第16组_软件功能清单.xlsx"
DOCX = OUT / "第16组_学生选课管理系统.docx"

PAGE_W, PAGE_H = 3000, 2120
FONT_DIR = Path("C:/Windows/Fonts")
MARGIN_X = 70
MARGIN_TOP = 60
MARGIN_BOTTOM = 70
TITLE_H = 90
HEADER_H = 62
FOOTER_H = 50
BODY_PX = 32
HEADER_PX = 34
TITLE_PX = 56
LINE_H = 42
CELL_PAD = 8

GROUP = "第16组"
PROJECT = "学生选课管理系统"

HEADERS = ["需求编号", "需求名称", "需求描述", "约束条件", "输入", "处理", "输出"]
WIDTHS = [11, 18, 32, 30, 28, 32, 28]
DATA_FONT_SIZE = 10
HEADER_FONT_SIZE = 10.5
TITLE_FONT_SIZE = 20

ROWS = [
    {
        "id": "SR-01",
        "name": "登录与身份认证",
        "desc": "学生、教师和管理员使用用户名和密码登录系统；登录成功后按角色进入对应界面，退出时清除登录凭证。",
        "constraint": "用户名唯一；密码只存哈希；账号停用后不能登录；未登录不能访问业务接口。",
        "input": "用户名（学号/工号/管理员账号）、密码。",
        "process": "校验账号状态和密码哈希；签发 access/refresh JWT；返回角色与用户信息；退出由前端清除 token。",
        "output": "登录成功（token + 角色信息）或失败提示；停用账号提示。",
    },
    {
        "id": "SR-02",
        "name": "角色与权限控制",
        "desc": "系统区分学生、教师、管理员三种角色，按角色和对象归属控制接口访问。",
        "constraint": "学生只能访问自己的选课、课表、成绩；教师只能访问 teaching_class.teacher_id 等于自己的教学班；管理员拥有全局权限。",
        "input": "当前用户身份、请求资源 id。",
        "process": "角色校验 + 对象归属校验；越权返回 403；教师写操作只允许自己的教学班。",
        "output": "允许访问或权限不足提示。",
    },
    {
        "id": "SR-03",
        "name": "教学班检索",
        "desc": "学生按课程名称/代码、开课院系、星期、节次和是否余量检索本学期可选教学班。",
        "constraint": "只展示 status=open 的教学班；draft/closed/cancelled 不可选；默认当前学期。",
        "input": "关键词、院系、星期、节次、only_available、学期。",
        "process": "多表连接 course、teaching_class、teacher、class_schedule、classroom；按剩余容量过滤；返回排课摘要。",
        "output": "教学班列表：课程、教师、时间、教室、已选/容量、状态、是否已选。",
    },
    {
        "id": "SR-04",
        "name": "选课",
        "desc": "学生在选课窗口内选择有余量的教学班，系统完成容量、重复、冲突和重修校验后写入选课记录。",
        "constraint": "同一教学班不能重复选；同一学期同一课程只能选一个班；不能超容量；不能与已选课程时间冲突；已合格课程不能重修；只能选 open 且在窗口内。",
        "input": "学生 id、教学班 id。",
        "process": "调用 fn_select_class：锁定教学班和学生行；校验状态/窗口/重复/同课程/容量/时间冲突/重修资格；插入 selected 记录，type 自动 normal/retake。",
        "output": "选课成功（enrollment_id）或明确错误（CLASS_FULL、TIME_CONFLICT 等）。",
    },
    {
        "id": "SR-05",
        "name": "退课",
        "desc": "学生在退课截止时间前退掉已选教学班；保留退课记录，可重新选择。",
        "constraint": "只能退自己的 selected 记录；超过 drop_deadline 不能退；不物理删除。",
        "input": "学生 id、教学班 id。",
        "process": "调用 fn_drop_class：校验截止时间；status 改为 dropped，写 dropped_at；容量统计只算 selected。",
        "output": "退课成功或错误提示。",
    },
    {
        "id": "SR-06",
        "name": "我的课表",
        "desc": "以周一至周五、每天 12 节的网格展示学生本学期课程，支持按周次切换。",
        "constraint": "只显示 selected 记录；只显示 week_start <= 周次 <= week_end；周次 1–20。",
        "input": "学期、周次。",
        "process": "查询 v_student_timetable；按 weekday 和节次填充网格；显示课程、教师、教室、周次。",
        "output": "周课表。",
    },
    {
        "id": "SR-07",
        "name": "我的成绩",
        "desc": "学生按学期查看每门课的分项成绩、加权总评、是否及格，以及全部修读历史（含重修）。",
        "constraint": "只能看自己的成绩；任一分项未录则总评为空；总评=各分项加权和；60 及格；不显示排名。",
        "input": "学生 id、学期（可选）。",
        "process": "查询 v_enrollment_total 和成绩项明细；按学期分组；保留历史记录。",
        "output": "成绩列表：分项、总评、及格状态、修读类型。",
    },
    {
        "id": "SR-08",
        "name": "个人信息",
        "desc": "学生查看学号、姓名、性别、入学年份、专业、院系和行政班。",
        "constraint": "只能看自己的信息。",
        "input": "当前用户。",
        "process": "关联 account → student → major → department。",
        "output": "个人信息。",
    },
    {
        "id": "SR-09",
        "name": "我的教学班与学生名单",
        "desc": "教师按学期查看自己的教学班，并查看选中该班的学生名单。",
        "constraint": "只能看 teaching_class.teacher_id 等于自己的班级；只显示 selected 学生。",
        "input": "教师 id、学期、教学班 id。",
        "process": "查询 teaching_class、enrollment、student；显示课程、班级代码、人数/容量、状态、学生学号/姓名/专业/行政班。",
        "output": "教学班列表和学生名单。",
    },
    {
        "id": "SR-10",
        "name": "成绩项配置",
        "desc": "教师为教学班配置成绩项名称、权重和排序，权重合计必须为 100。",
        "constraint": "只能改自己的教学班；成绩项名称不重复；权重 0–100；有成绩的成绩项不能删除；权重和用延迟约束在事务提交时校验。",
        "input": "教学班 id、成绩项列表（名称、权重、排序）。",
        "process": "整组替换；校验名称、权重和合计；写入 grade_item。",
        "output": "保存成功或 WEIGHT_SUM_INVALID 等错误。",
    },
    {
        "id": "SR-11",
        "name": "成绩录入与修改",
        "desc": "教师按成绩项录入或修改学生分数，系统自动计算总评。",
        "constraint": "只能写自己的教学班；分数 0–100；成绩项必须属于该教学班；只保留 updated_by 和 updated_at。",
        "input": "教学班 id、学生 id、成绩项 id、分数。",
        "process": "校验权限、归属和分数；upsert grade；总评由视图加权计算。",
        "output": "保存结果和更新后的总评。",
    },
    {
        "id": "SR-12",
        "name": "班级统计与排名",
        "desc": "教师查看本班平均分、及格率、分数段分布和按总评的班内排名。",
        "constraint": "只能看自己的教学班；只统计总评非空的学生；学生端不显示排名。",
        "input": "教学班 id。",
        "process": "基于 v_enrollment_total 和 v_class_score_rank 聚合；计算平均分、及格率和分数段。",
        "output": "统计指标、分数段分布、班内排名。",
    },
    {
        "id": "SR-13",
        "name": "教师课表与个人信息",
        "desc": "教师按周查看自己的教学班课表，并查看工号、姓名、职称和院系。",
        "constraint": "只能看自己的班级；周次 1–20。",
        "input": "教师 id、学期、周次。",
        "process": "查询 v_teacher_timetable 和 teacher/department。",
        "output": "教师课表和个人信息。",
    },
    {
        "id": "SR-14",
        "name": "基础数据管理",
        "desc": "管理员维护院系、专业、学生、教师、课程、学期、教室和节次等基础数据。",
        "constraint": "被引用数据禁止删除；学生/教师/课程用 is_active 停用；学期最多一个 current；教室按 (building, room_no) 唯一；节次 1–12。",
        "input": "各实体表单。",
        "process": "Django Admin 增删改查；外键 RESTRICT；软删除/停用；搜索与过滤。",
        "output": "保存成功或删除/校验失败提示。",
    },
    {
        "id": "SR-15",
        "name": "教学班管理",
        "desc": "管理员创建和修改教学班，维护课程、学期、主讲教师、容量和状态。",
        "constraint": "class_code 唯一；capacity>0；status 为 draft/open/closed/cancelled；open 前必须有主讲教师和至少一条排课；有选课记录时不能关闭/取消/降容量/改课程学期。",
        "input": "课程、学期、主讲教师、容量、状态。",
        "process": "表单校验 + 数据库触发器；draft 配置完成后再 open。",
        "output": "保存成功或 CLASS_NOT_READY、CLASS_HAS_ENROLLMENTS 等错误。",
    },
    {
        "id": "SR-16",
        "name": "排课管理",
        "desc": "管理员为教学班维护星期、节次、周次和教室，系统即时检测冲突。",
        "constraint": "星期 1–5；节次 1–12；周次 1–20 连续；教室/教师/学生冲突拒绝；同一教学班排课自身不能重叠；cancelled 班级不参与冲突。",
        "input": "教学班、星期、起止节次、起止周、教室。",
        "process": "保存时校验 CHECK、EXCLUDE（教室）和触发器（教师/学生/自身）；已选学生排课变更重新校验。",
        "output": "保存成功或 ROOM_CONFLICT、TEACHER_CONFLICT、TIME_CONFLICT。",
    },
    {
        "id": "SR-17",
        "name": "账号与角色管理",
        "desc": "管理员创建账号、设置初始密码、绑定学生/教师、分配角色、启用/停用。",
        "constraint": "一个学生/教师只能有一个账号；管理员必须 is_staff；学生/教师角色不能是 staff；密码只存哈希。",
        "input": "用户名、初始密码、角色、关联学生/教师。",
        "process": "创建 account 记录；密码哈希；角色与关联字段一致性校验。",
        "output": "账号创建/更新成功或校验失败。",
    },
    {
        "id": "SR-18",
        "name": "全局统计与平均分前 10",
        "desc": "管理员查看学期选课人数、课程选课人数、教学班余量和全校平均分前 10 名学生。",
        "constraint": "只读；平均分只统计最高合格成绩；不及格不计入；按全部学期取每门课最高合格总评；学生端和教师端不显示全校排名。",
        "input": "学期（可选）、排名数量。",
        "process": "查询 v_class_enrollment、v_course_enrollment、v_student_avg_score；按 avg_score 降序取 10。",
        "output": "统计表和前 10 排名。",
    },
]


def style_title(ws):
    ws.merge_cells("A1:G1")
    cell = ws["A1"]
    cell.value = "软件需求清单"
    cell.font = Font(name="宋体", size=TITLE_FONT_SIZE, bold=True)
    cell.alignment = Alignment(horizontal="center", vertical="center")
    ws.row_dimensions[1].height = 38


def style_header(ws):
    thin = Side(style="thin", color="000000")
    border = Border(left=thin, right=thin, top=thin, bottom=thin)
    fill = None
    for col, header in enumerate(HEADERS, start=1):
        cell = ws.cell(row=2, column=col, value=header)
        cell.font = Font(name="宋体", size=HEADER_FONT_SIZE, bold=True)
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = border
        if fill:
            cell.fill = fill
    ws.row_dimensions[2].height = 26


def estimate_height(values, widths):
    """粗略估算行高；多留一行，避免中文换行被裁切。"""
    max_lines = 1
    for text, width in zip(values, widths):
        text = str(text or "")
        # 中文按 2 个字符宽估算，英文按 1 个
        chars_per_line = max(8, int(width * 0.92))
        lines = 0
        for para in text.split("\n"):
            para_units = sum(2 if ord(ch) > 127 else 1 for ch in para)
            lines += max(1, math.ceil(para_units / chars_per_line))
        max_lines = max(max_lines, lines)
    # 多留一行，避免中文/英文混排时被裁切
    return max(34, (max_lines + 1) * 15)


def build_xlsx(path: Path):
    wb = Workbook()
    ws = wb.active
    ws.title = "软件需求清单"
    ws.sheet_view.showGridLines = False

    for i, width in enumerate(WIDTHS, start=1):
        ws.column_dimensions[get_column_letter(i)].width = width

    style_title(ws)
    style_header(ws)

    thin = Side(style="thin", color="000000")
    border = Border(left=thin, right=thin, top=thin, bottom=thin)
    for r, row in enumerate(ROWS, start=3):
        values = [row["id"], row["name"], row["desc"], row["constraint"], row["input"], row["process"], row["output"]]
        for c, value in enumerate(values, start=1):
            cell = ws.cell(row=r, column=c, value=value)
            cell.font = Font(name="宋体", size=DATA_FONT_SIZE)
            cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
            cell.border = border
        ws.row_dimensions[r].height = estimate_height(values, WIDTHS)

    last_row = 2 + len(ROWS)
    ws.freeze_panes = "A3"
    ws.print_area = f"A1:G{last_row}"
    ws.print_title_rows = "1:2"
    ws.page_setup.orientation = "landscape"
    ws.page_setup.paperSize = ws.PAPERSIZE_A4
    ws.page_setup.fitToWidth = 1
    # 固定排成 2 页，和 Word 中插入的表格截图页数保持一致
    ws.page_setup.fitToHeight = 2
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.page_margins.left = 0.3
    ws.page_margins.right = 0.3
    ws.page_margins.top = 0.5
    ws.page_margins.bottom = 0.5
    ws.print_options.horizontalCentered = True
    ws.oddFooter.center.text = "第 &P 页 / 共 &N 页"
    ws.oddFooter.center.size = 9
    ws.oddFooter.center.font = "宋体"

    wb.properties.title = f"{PROJECT}——软件功能清单"
    wb.properties.subject = "2026 年数据库课程设计大作业 提交内容一"
    wb.properties.creator = GROUP

    wb.save(path)
    return last_row


def load_font(name: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(FONT_DIR / name), size)


TOKEN_RE = re.compile(r"[A-Za-z0-9_.:/()\-]+|[一-鿿]|\s+|.")


def wrap_text(text: str, font: ImageFont.FreeTypeFont, max_width: int) -> list[str]:
    """按像素宽度换行：中文逐字，英文标识符尽量保持完整。"""
    lines: list[str] = []
    for para in str(text).split("\n"):
        if not para:
            lines.append("")
            continue
        current = ""
        for token in TOKEN_RE.findall(para):
            if token.isspace():
                if current and not current.endswith(" "):
                    trial = current + " "
                    if font.getlength(trial) <= max_width:
                        current = trial
                continue

            trial = current + token
            if current and font.getlength(trial) > max_width:
                lines.append(current.rstrip())
                current = token
            else:
                current = trial

            # 单个英文标识符比整列还宽时，才硬拆
            while font.getlength(current) > max_width:
                cut = len(current) - 1
                while cut > 1 and font.getlength(current[:cut]) > max_width:
                    cut -= 1
                lines.append(current[:cut])
                current = current[cut:]

        if current.strip():
            lines.append(current.rstrip())
    return lines or [""]


def render_pngs(assets: Path) -> list[Path]:
    assets.mkdir(parents=True, exist_ok=True)
    for old in assets.glob("功能清单_第*.png"):
        old.unlink()

    body = load_font("simsun.ttc", BODY_PX)
    header = load_font("simhei.ttf", HEADER_PX)
    title = load_font("simhei.ttf", TITLE_PX)
    footer = load_font("simsun.ttc", 22)

    table_w = PAGE_W - 2 * MARGIN_X
    total_units = sum(WIDTHS)
    col_ws = [int(table_w * w / total_units) for w in WIDTHS]
    col_ws[-1] += table_w - sum(col_ws)

    prepared = []
    for row in ROWS:
        values = [row["id"], row["name"], row["desc"], row["constraint"], row["input"], row["process"], row["output"]]
        cell_lines = [
            wrap_text(value, body, cw - 2 * CELL_PAD)
            for value, cw in zip(values, col_ws)
        ]
        max_lines = max(len(lines) for lines in cell_lines)
        row_h = max(64, max_lines * LINE_H + 2 * CELL_PAD)
        prepared.append((cell_lines, row_h))

    page_bottom = PAGE_H - MARGIN_BOTTOM - FOOTER_H
    rows_start = MARGIN_TOP + TITLE_H + HEADER_H
    pages: list[list] = []
    current: list = []
    y = rows_start
    for item in prepared:
        if current and y + item[1] > page_bottom:
            pages.append(current)
            current = []
            y = rows_start
        current.append(item)
        y += item[1]
    if current:
        pages.append(current)

    paths = []
    for page_no, page_rows in enumerate(pages, start=1):
        img = Image.new("RGB", (PAGE_W, PAGE_H), "white")
        draw = ImageDraw.Draw(img)

        draw.text(
            (PAGE_W // 2, MARGIN_TOP),
            "软件需求清单",
            font=title,
            fill="black",
            anchor="ma",
        )

        y = MARGIN_TOP + TITLE_H
        x = MARGIN_X
        for head, cw in zip(HEADERS, col_ws):
            draw.rectangle([x, y, x + cw, y + HEADER_H], fill="#F2F2F2", outline="black", width=1)
            draw.text((x + cw // 2, y + HEADER_H // 2), head, font=header, fill="black", anchor="mm")
            x += cw
        y += HEADER_H

        for cell_lines, row_h in page_rows:
            x = MARGIN_X
            for lines, cw in zip(cell_lines, col_ws):
                draw.rectangle([x, y, x + cw, y + row_h], outline="black", width=1)
                text_h = len(lines) * LINE_H
                ty = y + max(CELL_PAD, (row_h - text_h) // 2)
                for line in lines:
                    draw.text((x + CELL_PAD, ty), line, font=body, fill="black")
                    ty += LINE_H
                x += cw
            y += row_h

        draw.text(
            (PAGE_W // 2, PAGE_H - MARGIN_BOTTOM),
            f"第 {page_no} 页 / 共 {len(pages)} 页",
            font=footer,
            fill="black",
            anchor="ma",
        )

        out = assets / f"功能清单_第{page_no}页.png"
        img.save(out, "PNG")
        paths.append(out)
    return paths


def set_run_font(run, name="宋体", size=12, bold=False, ascii_font="Times New Roman"):
    run.font.name = ascii_font
    run.font.size = Pt(size)
    run.bold = bold
    rpr = run._element.get_or_add_rPr()
    rfonts = rpr.get_or_add_rFonts()
    rfonts.set(qn("w:eastAsia"), name)
    rfonts.set(qn("w:ascii"), ascii_font)
    rfonts.set(qn("w:hAnsi"), ascii_font)


def add_body(doc, text):
    p = doc.add_paragraph()
    p.paragraph_format.first_line_indent = Pt(24)
    p.paragraph_format.line_spacing = 1.5
    p.paragraph_format.space_after = Pt(0)
    run = p.add_run(text)
    set_run_font(run, "宋体", 12)
    return p


def add_heading(doc, text):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(14)
    p.paragraph_format.space_after = Pt(8)
    p.paragraph_format.keep_with_next = True
    run = p.add_run(text)
    set_run_font(run, "黑体", 14, bold=True)
    return p


def add_centered(doc, text, size=12, bold=False, name="宋体"):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(0)
    run = p.add_run(text)
    set_run_font(run, name, size, bold=bold)
    return p


def add_page_number_footer(section):
    footer = section.footer
    p = footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER

    run = p.add_run("第 ")
    set_run_font(run, "宋体", 10.5)

    run = p.add_run()
    fld_begin = OxmlElement("w:fldChar")
    fld_begin.set(qn("w:fldCharType"), "begin")
    run._r.append(fld_begin)

    run = p.add_run()
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = "PAGE"
    run._r.append(instr)

    run = p.add_run()
    fld_end = OxmlElement("w:fldChar")
    fld_end.set(qn("w:fldCharType"), "end")
    run._r.append(fld_end)

    run = p.add_run(" 页")
    set_run_font(run, "宋体", 10.5)


def build_docx(path: Path, pngs: list[Path]):
    doc = Document()

    section = doc.sections[0]
    section.page_width = Cm(21)
    section.page_height = Cm(29.7)
    section.top_margin = Cm(2.54)
    section.bottom_margin = Cm(2.54)
    section.left_margin = Cm(3.0)
    section.right_margin = Cm(2.5)
    section.footer_distance = Cm(1.5)

    normal = doc.styles["Normal"]
    normal.font.name = "Times New Roman"
    normal.font.size = Pt(12)
    normal._element.rPr.rFonts.set(qn("w:eastAsia"), "宋体")

    add_centered(doc, "2026 年数据库课程设计大作业", size=22, bold=True, name="黑体")
    add_centered(doc, "提交内容一", size=16, bold=True, name="黑体")
    add_centered(doc, "项目名称、项目描述及功能清单", size=16, bold=True, name="黑体")
    doc.add_paragraph()
    add_centered(doc, f"组号：{GROUP}        选题：方案二        日期：2026 年 11 月", size=12)

    add_heading(doc, "一、项目名称")
    p = doc.add_paragraph()
    p.paragraph_format.line_spacing = 1.5
    run = p.add_run(PROJECT)
    set_run_font(run, "宋体", 12, bold=True)

    add_heading(doc, "二、项目描述")
    add_body(
        doc,
        "随着高校选课规模扩大，课程与教学班分离、选课容量受限、上课时间冲突、成绩分项管理等问题越来越突出。"
        "传统的人工或表格管理方式容易出现重复选课、超容量、时间冲突和成绩统计错误。"
        "为此，本系统面向学生、教师和管理员三类用户，提供课程查询、教学班选择、课表查看、成绩录入与查询等功能。",
    )
    add_body(
        doc,
        "系统严格区分“课程”和“教学班”：一门课程可以在不同学期开设多个教学班，每个教学班关联主讲教师、学期、容量和上课时间。"
        "学生只能选择状态为“开放”且有余量的教学班，系统自动校验重复选班、同学期同课程、上课时间冲突和重修资格；"
        "达到容量上限后拒绝继续选课。",
    )
    add_body(
        doc,
        "教师可以查看自己教学班的学生名单，配置平时、期末等成绩项及其权重（权重合计为 100），录入和修改成绩；"
        "总评由各分项加权自动计算，任一分项未录入时总评为空。学生可以按学期查看分项成绩、总评、是否及格以及全部修读历史。"
        "管理员通过 Django Admin 维护院系、专业、学生、教师、课程、学期、教室、节次、教学班、排课和账号，"
        "并查看选课人数统计与平均分排名。",
    )
    add_body(
        doc,
        "系统设计采用 PostgreSQL + Django + Astro，数据库设计包含 14 张业务表，并使用视图、函数、触发器和约束"
        "保证容量、时间冲突、同一课程重复选择和成绩权重等规则。当前版本不包含补考、缓考、GPA、先修课程和候补队列等功能。",
    )

    add_heading(doc, "三、功能清单")
    add_body(
        doc,
        "功能清单按《软件功能清单.xls》的 7 列格式填写，共 18 项，覆盖学生、教师、管理员三类角色；"
        "Excel 源文件随文档一并提交，下表为表格截图。",
    )

    landscape = doc.add_section(WD_SECTION.NEW_PAGE)
    landscape.orientation = WD_ORIENT.LANDSCAPE
    landscape.page_width = Cm(29.7)
    landscape.page_height = Cm(21)
    landscape.top_margin = Cm(1.6)
    landscape.bottom_margin = Cm(1.6)
    landscape.left_margin = Cm(1.8)
    landscape.right_margin = Cm(1.8)
    landscape.footer_distance = Cm(0.9)
    landscape.footer.is_linked_to_previous = True

    for i, png in enumerate(pngs, start=1):
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(4)
        p.paragraph_format.space_after = Pt(4)
        p.paragraph_format.keep_with_next = True
        p.add_run().add_picture(str(png), width=Cm(23.5))

        cap = doc.add_paragraph()
        cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
        cap.paragraph_format.space_after = Pt(8)
        run = cap.add_run(f"图 {i} 软件功能清单（第 {i} 页）")
        set_run_font(run, "宋体", 10.5)

    add_page_number_footer(section)
    doc.core_properties.title = f"{PROJECT}——项目名称、项目描述及功能清单"
    doc.core_properties.subject = "2026 年数据库课程设计大作业 提交内容一"
    doc.core_properties.author = GROUP
    doc.save(path)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    ASSETS.mkdir(parents=True, exist_ok=True)

    last_row = build_xlsx(XLSX)
    print(f"xlsx: {XLSX} ({last_row - 2} rows)")

    pngs = render_pngs(ASSETS)
    print(f"pngs: {len(pngs)}")
    for p in pngs:
        with Image.open(p) as im:
            print(f"  {p.name}: {im.width}x{im.height}")

    build_docx(DOCX, pngs)
    print(f"docx: {DOCX} ({DOCX.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
