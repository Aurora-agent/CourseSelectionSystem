# -*- coding: utf-8 -*-
"""封面、内页题目与摘要。"""
from docx.shared import Cm, Pt
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

from report_helpers import (
    SONG, HEI, KAI, set_run_font, set_table_borders, set_cell_bottom_border,
    set_fixed_layout, add_page_break, add_toc,
)

TITLE = "学生选课与成绩管理系统"
MAJOR = "计算机科学与技术"
ADVISOR = "郭际香"
DATE = "2026年12月5日"


def _cover_line(doc, label, value, height=1.05, bottom=True):
    table = doc.add_table(rows=1, cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    set_fixed_layout(table)
    set_table_borders(table, none=True)
    widths = (5.8, 8.8)
    for i, w in enumerate(widths):
        table.columns[i].width = Cm(w)
    row = table.rows[0]
    row.height = Cm(height)
    for i, txt in enumerate((label, value)):
        cell = row.cells[i]
        cell.width = Cm(widths[i])
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.first_line_indent = Pt(0)
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        run = p.add_run(txt)
        set_run_font(run, SONG, 13)
        if i == 1 and bottom:
            set_cell_bottom_border(cell, sz="8")


def _cover_comment(doc):
    table = doc.add_table(rows=1, cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    set_fixed_layout(table)
    set_table_borders(table, none=True)
    widths = (5.8, 8.8)
    for i, w in enumerate(widths):
        table.columns[i].width = Cm(w)
    row = table.rows[0]
    row.height = Cm(4.3)
    label_cell, value_cell = row.cells
    for cell, w in ((label_cell, widths[0]), (value_cell, widths[1])):
        cell.width = Cm(w)
        cell.vertical_alignment = WD_ALIGN_VERTICAL.TOP
        p = cell.paragraphs[0]
        p.paragraph_format.first_line_indent = Pt(0)
        p.paragraph_format.space_before = Pt(4)
        p.paragraph_format.space_after = Pt(0)
    p = label_cell.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    run = p.add_run("评阅意见：")
    set_run_font(run, SONG, 13)
    set_cell_bottom_border(value_cell, sz="8")
    # 在意见栏中放几条空白下划线，方便手写
    p = value_cell.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    run = p.add_run("")
    set_run_font(run, SONG, 14)


def build_cover(doc):
    # 顶部课题类别
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(36)
    p.paragraph_format.space_after = Pt(36)
    run = p.add_run("《数据库系统原理课程设计》")
    set_run_font(run, HEI, 22, bold=True)

    _cover_line(doc, "课题名称：", TITLE, height=1.25)
    doc.add_paragraph()
    _cover_line(doc, "课题负责人名（学号）：", "成员一（学号：________）", height=1.15)
    _cover_line(doc, "同组成员名单（角色）：", "成员二（组员）、成员三（组员）", height=1.15)
    doc.add_paragraph()
    _cover_line(doc, "指导教师：", ADVISOR, height=1.15)
    _cover_line(doc, "评阅成绩：", "", height=1.15)
    _cover_comment(doc)

    # 底部日期
    for _ in range(2):
        doc.add_paragraph()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(12)
    run = p.add_run(f"提交报告时间：{DATE}")
    set_run_font(run, SONG, 14)
    add_page_break(doc)


def build_front_matter(doc):
    # 上空二行
    for _ in range(2):
        p = doc.add_paragraph()
        p.paragraph_format.line_spacing = Pt(20)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(0)
    run = p.add_run(TITLE)
    set_run_font(run, HEI, 18, bold=True)

    p = doc.add_paragraph()
    p.paragraph_format.line_spacing = Pt(20)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run(f"{MAJOR}  专业")
    set_run_font(run, SONG, 12)

    p = doc.add_paragraph()
    p.paragraph_format.line_spacing = Pt(20)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    parts = [
        ("学生  ", HEI, 12, False),
        ("成员一  成员二  成员三", KAI, 12, False),
        ("        指导老师  ", HEI, 12, False),
        (ADVISOR, KAI, 12, False),
    ]
    for text, name, size, bold in parts:
        run = p.add_run(text)
        set_run_font(run, name, size, bold)

    for _ in range(2):
        p = doc.add_paragraph()
        p.paragraph_format.line_spacing = Pt(20)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(8)
    run = p.add_run("摘  要")
    set_run_font(run, HEI, 16, bold=True)

    abstract = (
        "本系统面向高校选课与成绩管理场景，区分课程与教学班，支持学生选课退课、"
        "课表与成绩查询，教师成绩项配置、成绩录入与班级统计，管理员基础数据维护与"
        "全局统计。系统采用 PostgreSQL、Django + DRF 与 Astro，将容量、重复选班、"
        "同课程、时间冲突、选课窗口、重修和成绩项权重等规则下沉到数据库函数、触发器"
        "与约束，应用层负责鉴权与友好提示。测试表明系统功能完整、异常处理明确、"
        "数据一致性良好。"
    )
    p = doc.add_paragraph()
    p.paragraph_format.first_line_indent = Pt(21)
    p.paragraph_format.line_spacing = Pt(18)
    p.paragraph_format.line_spacing_rule = WD_LINE_SPACING.EXACTLY
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    run = p.add_run(abstract)
    set_run_font(run, SONG, 10.5)

    for _ in range(2):
        p = doc.add_paragraph()
        p.paragraph_format.line_spacing = Pt(18)

    p = doc.add_paragraph()
    p.paragraph_format.first_line_indent = Pt(0)
    p.paragraph_format.line_spacing = Pt(18)
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    run = p.add_run("关键词：")
    set_run_font(run, HEI, 10.5, bold=True)
    run = p.add_run("学生选课；教学班；数据库设计；PostgreSQL；Django")
    set_run_font(run, SONG, 10.5)

    add_page_break(doc)
    add_toc(doc)
