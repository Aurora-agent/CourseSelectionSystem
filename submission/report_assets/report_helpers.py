# -*- coding: utf-8 -*-
"""课程报告 Word 生成用的样式与排版辅助函数。"""
import os

from docx import Document
from docx.shared import Cm, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.text import WD_TAB_ALIGNMENT, WD_TAB_LEADER
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

BLACK = RGBColor(0, 0, 0)
SONG = "宋体"
HEI = "黑体"
KAI = "楷体"
MONO = "Consolas"


def set_run_font(run, name=SONG, size=12, bold=False, color=BLACK, italic=False):
    run.font.name = name
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.italic = italic
    run.font.color.rgb = color
    rpr = run._element.get_or_add_rPr()
    rfonts = rpr.get_or_add_rFonts()
    rfonts.set(qn("w:ascii"), name)
    rfonts.set(qn("w:hAnsi"), name)
    rfonts.set(qn("w:eastAsia"), name)
    rfonts.set(qn("w:cs"), name)


def set_style_font(style, name=SONG, size=12, bold=False):
    style.font.name = name
    style.font.size = Pt(size)
    style.font.bold = bold
    style.font.color.rgb = BLACK
    rpr = style.element.get_or_add_rPr()
    rfonts = rpr.get_or_add_rFonts()
    rfonts.set(qn("w:ascii"), name)
    rfonts.set(qn("w:hAnsi"), name)
    rfonts.set(qn("w:eastAsia"), name)
    rfonts.set(qn("w:cs"), name)


def set_paragraph_format(paragraph, first_line=0, line=20, before=0, after=0,
                         align=WD_ALIGN_PARAGRAPH.JUSTIFY, keep_next=False):
    pf = paragraph.paragraph_format
    pf.first_line_indent = Pt(first_line)
    pf.space_before = Pt(before)
    pf.space_after = Pt(after)
    pf.line_spacing_rule = WD_LINE_SPACING.EXACTLY
    pf.line_spacing = Pt(line)
    pf.alignment = align
    pf.keep_with_next = keep_next
    pf.widow_control = True


def add_shading(element, fill):
    ppr = element.get_or_add_pPr() if hasattr(element, "get_or_add_pPr") else element
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill)
    ppr.append(shd)


def set_cell_shading(cell, fill):
    tcpr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill)
    tcpr.append(shd)


def set_cell_margins(table, top=40, bottom=40, left=60, right=60):
    tblpr = table._tbl.tblPr
    mar = OxmlElement("w:tblCellMar")
    for key, value in (("top", top), ("left", left), ("bottom", bottom), ("right", right)):
        el = OxmlElement(f"w:{key}")
        el.set(qn("w:w"), str(value))
        el.set(qn("w:type"), "dxa")
        mar.append(el)
    tblpr.append(mar)


def set_table_borders(table, color="808080", sz="4", none=False):
    tblpr = table._tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        el = OxmlElement(f"w:{edge}")
        if none:
            el.set(qn("w:val"), "nil")
        else:
            el.set(qn("w:val"), "single")
            el.set(qn("w:sz"), sz)
            el.set(qn("w:space"), "0")
            el.set(qn("w:color"), color)
        borders.append(el)
    tblpr.append(borders)


def set_cell_bottom_border(cell, sz="8", color="000000"):
    tcpr = cell._tc.get_or_add_tcPr()
    borders = OxmlElement("w:tcBorders")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), sz)
    bottom.set(qn("w:space"), "0")
    bottom.set(qn("w:color"), color)
    borders.append(bottom)
    tcpr.append(borders)


def set_repeat_header(row):
    trpr = row._tr.get_or_add_trPr()
    el = OxmlElement("w:tblHeader")
    el.set(qn("w:val"), "true")
    trpr.append(el)


def set_cant_split(row):
    trpr = row._tr.get_or_add_trPr()
    el = OxmlElement("w:cantSplit")
    el.set(qn("w:val"), "true")
    trpr.append(el)


def set_fixed_layout(table):
    tblpr = table._tbl.tblPr
    layout = OxmlElement("w:tblLayout")
    layout.set(qn("w:type"), "fixed")
    tblpr.append(layout)


def add_paragraph_field(paragraph, instr, placeholder="1"):
    run = paragraph.add_run()
    fld = OxmlElement("w:fldChar")
    fld.set(qn("w:fldCharType"), "begin")
    run._r.append(fld)

    run = paragraph.add_run()
    it = OxmlElement("w:instrText")
    it.set(qn("xml:space"), "preserve")
    it.text = instr
    run._r.append(it)

    run = paragraph.add_run()
    fld = OxmlElement("w:fldChar")
    fld.set(qn("w:fldCharType"), "separate")
    run._r.append(fld)

    run = paragraph.add_run(placeholder)
    set_run_font(run, SONG, 9)

    run = paragraph.add_run()
    fld = OxmlElement("w:fldChar")
    fld.set(qn("w:fldCharType"), "end")
    run._r.append(fld)


def setup_document():
    doc = Document()
    section = doc.sections[0]
    section.page_width = Cm(21.0)
    section.page_height = Cm(29.7)
    section.left_margin = Cm(3.17)
    section.right_margin = Cm(3.17)
    section.top_margin = Cm(2.54)
    section.bottom_margin = Cm(2.54)
    section.header_distance = Cm(1.5)
    section.footer_distance = Cm(1.5)
    section.different_first_page_header_footer = True

    normal = doc.styles["Normal"]
    set_style_font(normal, SONG, 12)
    normal.paragraph_format.space_before = Pt(0)
    normal.paragraph_format.space_after = Pt(0)

    styles = doc.styles
    # 正文
    body = styles.add_style("BodyCN", WD_STYLE_TYPE.PARAGRAPH)
    body.base_style = normal
    set_style_font(body, SONG, 12)
    set_paragraph_format(body, first_line=24, line=20, align=WD_ALIGN_PARAGRAPH.JUSTIFY)

    body_no = styles.add_style("BodyNoIndentCN", WD_STYLE_TYPE.PARAGRAPH)
    body_no.base_style = body
    body_no.paragraph_format.first_line_indent = Pt(0)

    # 标题
    h1 = styles["Heading 1"]
    set_style_font(h1, HEI, 16, bold=True)
    set_paragraph_format(h1, first_line=0, line=24, before=18, after=8,
                         align=WD_ALIGN_PARAGRAPH.LEFT, keep_next=True)
    h2 = styles["Heading 2"]
    set_style_font(h2, HEI, 14, bold=True)
    set_paragraph_format(h2, first_line=0, line=22, before=12, after=6,
                         align=WD_ALIGN_PARAGRAPH.LEFT, keep_next=True)
    h3 = styles["Heading 3"]
    set_style_font(h3, HEI, 12, bold=True)
    set_paragraph_format(h3, first_line=0, line=20, before=10, after=4,
                         align=WD_ALIGN_PARAGRAPH.LEFT, keep_next=True)
    h4 = styles.add_style("Heading 4 CN", WD_STYLE_TYPE.PARAGRAPH)
    h4.base_style = normal
    set_style_font(h4, SONG, 12, bold=True)
    set_paragraph_format(h4, first_line=0, line=20, before=6, after=3,
                         align=WD_ALIGN_PARAGRAPH.LEFT, keep_next=True)

    # 图题、表题
    cap = styles.add_style("CaptionCN", WD_STYLE_TYPE.PARAGRAPH)
    cap.base_style = normal
    set_style_font(cap, SONG, 10.5)
    set_paragraph_format(cap, first_line=0, line=18, before=4, after=6,
                         align=WD_ALIGN_PARAGRAPH.CENTER)

    # 表格文字
    tt = styles.add_style("TableTextCN", WD_STYLE_TYPE.PARAGRAPH)
    tt.base_style = normal
    set_style_font(tt, SONG, 9)
    set_paragraph_format(tt, first_line=0, line=12, before=0, after=0,
                         align=WD_ALIGN_PARAGRAPH.CENTER)

    # 代码
    code = styles.add_style("SQLCodeCN", WD_STYLE_TYPE.PARAGRAPH)
    code.base_style = normal
    set_style_font(code, MONO, 9)
    set_paragraph_format(code, first_line=0, line=13, before=4, after=4,
                         align=WD_ALIGN_PARAGRAPH.LEFT)

    # 目录样式
    for level, indent in ((1, 0), (2, 12), (3, 24)):
        name = f"TOC {level}"
        try:
            st = styles[name]
        except KeyError:
            st = styles.add_style(name, WD_STYLE_TYPE.PARAGRAPH)
            st.base_style = normal
        set_style_font(st, SONG, 12, bold=(level == 1))
        set_paragraph_format(st, first_line=0, line=20, before=0, after=0,
                             align=WD_ALIGN_PARAGRAPH.LEFT)
        st.paragraph_format.left_indent = Pt(indent)
        st.paragraph_format.tab_stops.add_tab_stop(Cm(14.6), WD_TAB_ALIGNMENT.RIGHT, WD_TAB_LEADER.DOTS)

    # 页眉页脚
    header = section.header
    hp = header.paragraphs[0]
    hp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    hr = hp.add_run("《数据库系统原理课程设计》课程报告")
    set_run_font(hr, SONG, 9)
    ppr = hp._p.get_or_add_pPr()
    pbdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "6")
    bottom.set(qn("w:space"), "1")
    bottom.set(qn("w:color"), "000000")
    pbdr.append(bottom)
    ppr.append(pbdr)

    footer = section.footer
    fp = footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    add_paragraph_field(fp, " PAGE ", "1")

    # 打开时更新域，便于目录刷新
    settings = doc.settings.element
    uf = OxmlElement("w:updateFields")
    uf.set(qn("w:val"), "true")
    settings.append(uf)
    return doc


def add_heading(doc, text, level):
    style = {1: "Heading 1", 2: "Heading 2", 3: "Heading 3", 4: "Heading 4 CN"}[level]
    return doc.add_paragraph(text, style=style)


def add_body(doc, text, indent=True, before=0, after=0, align=WD_ALIGN_PARAGRAPH.JUSTIFY):
    p = doc.add_paragraph(style="BodyCN" if indent else "BodyNoIndentCN")
    p.paragraph_format.first_line_indent = Pt(24 if indent else 0)
    p.paragraph_format.space_before = Pt(before)
    p.paragraph_format.space_after = Pt(after)
    p.paragraph_format.alignment = align
    run = p.add_run(text)
    set_run_font(run, SONG, 12)
    return p


def add_body_runs(doc, parts, indent=True):
    p = doc.add_paragraph(style="BodyCN" if indent else "BodyNoIndentCN")
    p.paragraph_format.first_line_indent = Pt(24 if indent else 0)
    p.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    for text, name, size, bold in parts:
        run = p.add_run(text)
        set_run_font(run, name, size, bold)
    return p


def add_caption(doc, text, above=False):
    p = doc.add_paragraph(style="CaptionCN")
    p.paragraph_format.keep_with_next = above
    run = p.add_run(text)
    set_run_font(run, SONG, 10.5)
    return p


def add_figure(doc, path, width_cm, caption):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.first_line_indent = Pt(0)
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.keep_with_next = True
    run = p.add_run()
    run.add_picture(path, width=Cm(width_cm))
    add_caption(doc, caption)


def add_table(doc, headers, rows, widths, caption=None, font_size=9,
              left_cols=(), header_fill="EDEDED", align=WD_ALIGN_PARAGRAPH.CENTER):
    if caption:
        add_caption(doc, caption, above=True)
    table = doc.add_table(rows=1, cols=len(headers))
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    set_fixed_layout(table)
    set_table_borders(table, color="909090", sz="4")
    set_cell_margins(table)

    for i, w in enumerate(widths):
        table.columns[i].width = Cm(w)
    header = table.rows[0]
    set_repeat_header(header)
    set_cant_split(header)
    for i, h in enumerate(headers):
        cell = header.cells[i]
        cell.width = Cm(widths[i])
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        set_cell_shading(cell, header_fill)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.first_line_indent = Pt(0)
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        run = p.add_run(str(h))
        set_run_font(run, SONG, font_size, bold=True)

    for row in rows:
        tr = table.add_row()
        set_cant_split(tr)
        for i, value in enumerate(row):
            cell = tr.cells[i]
            cell.width = Cm(widths[i])
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            p = cell.paragraphs[0]
            p.paragraph_format.first_line_indent = Pt(0)
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT if i in left_cols else align
            run = p.add_run("" if value is None else str(value))
            set_run_font(run, SONG, font_size)

    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_before = Pt(0)
    spacer.paragraph_format.space_after = Pt(0)
    spacer.paragraph_format.line_spacing = Pt(6)
    sr = spacer.add_run("")
    set_run_font(sr, SONG, 6)
    return table


def add_code(doc, code, caption=None):
    if caption:
        add_caption(doc, caption, above=True)
    p = doc.add_paragraph(style="SQLCodeCN")
    p.paragraph_format.first_line_indent = Pt(0)
    p.paragraph_format.left_indent = Cm(0.4)
    p.paragraph_format.space_before = Pt(3)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.keep_together = True
    add_shading(p._p, "F4F4F4")
    lines = code.strip("\n").split("\n")
    for i, line in enumerate(lines):
        if i:
            p.add_run().add_break()
        run = p.add_run(line.rstrip())
        set_run_font(run, MONO, 9)
    return p


def add_page_break(doc):
    doc.add_page_break()


def add_toc(doc):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(14)
    run = p.add_run("目  录")
    set_run_font(run, HEI, 16, bold=True)

    p = doc.add_paragraph()
    p.paragraph_format.first_line_indent = Pt(0)
    p.paragraph_format.line_spacing = Pt(20)
    add_paragraph_field(p, ' TOC \\o "1-3" \\h \\z \\u ', "打开文档后按 F9 更新目录")
    add_page_break(doc)
