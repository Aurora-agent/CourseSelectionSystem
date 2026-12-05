# -*- coding: utf-8 -*-
"""生成《学生选课与成绩管理系统》课程报告 docx，并用本机 Word 更新目录、导出 PDF。"""
import os
import sys
import traceback

sys.stdout.reconfigure(encoding="utf-8")

from report_helpers import setup_document
from report_front import build_cover, build_front_matter
from report_ch1_3 import build_ch1, build_ch2, build_ch3
from report_ch4_6 import build_ch4, build_ch5, build_ch6

BASE = os.path.dirname(__file__)
OUT_DIR = os.path.abspath(os.path.join(BASE, ".."))
DOCX = os.path.join(OUT_DIR, "第16组_学生选课与成绩管理系统_课程报告.docx")
PDF = os.path.join(OUT_DIR, "第16组_学生选课与成绩管理系统_课程报告.pdf")


def build():
    doc = setup_document()
    doc.core_properties.title = "学生选课与成绩管理系统课程报告"
    doc.core_properties.author = "第16组"
    doc.core_properties.subject = "2026 数据库课程设计"

    build_cover(doc)
    build_front_matter(doc)
    build_ch1(doc)
    build_ch2(doc)
    build_ch3(doc)
    build_ch4(doc)
    build_ch5(doc)
    build_ch6(doc)

    doc.save(DOCX)
    print("saved", DOCX)


def finalize():
    """用 Word 更新目录域并导出 PDF；失败时保留 docx。"""
    try:
        import pythoncom
        import win32com.client

        pythoncom.CoInitialize()
        word = win32com.client.DispatchEx("Word.Application")
        word.Visible = False
        word.DisplayAlerts = 0
        doc = word.Documents.Open(os.path.abspath(DOCX))
        doc.Fields.Update()
        if doc.TablesOfContents.Count:
            doc.TablesOfContents(1).Update()
        doc.Save()
        doc.ExportAsFixedFormat(os.path.abspath(PDF), 17)
        doc.Close(False)
        word.Quit()
        print("pdf", PDF)
    except Exception:
        traceback.print_exc()
        try:
            word.Quit()
        except Exception:
            pass
        print("Word finalize failed; docx kept at", DOCX)


if __name__ == "__main__":
    build()
    finalize()
