# -*- coding: utf-8 -*-
"""
Markdown → Word（.docx）生成工具。

- 解析标题、表格、列表、引用、代码块
- 将 ```mermaid 代码块渲染为 PNG 并嵌入 Word
- 支持任意 .md 输入，不限于汇报版

用法见：docs/文档工具说明.md
"""
from __future__ import annotations

import argparse
import hashlib
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from docx import Document
from docx.shared import Pt, Cm, RGBColor, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

# 项目根目录：scripts/ 的上两级（demo2.1）
PROJECT_ROOT = Path(__file__).resolve().parents[2]
DOCS_DIR = PROJECT_ROOT / "docs"
DEFAULT_MD = DOCS_DIR / "拓元半人形机器人_技术方案_汇报版.md"
ASSETS_ROOT = DOCS_DIR / "_docx_assets"

SEC_BLUE = RGBColor(0x00, 0x33, 0x66)
SEC_ACCENT = RGBColor(0x00, 0x66, 0x99)
LINK_BLUE = RGBColor(0x05, 0x63, 0xC1)
CODE_GRAY = RGBColor(0x33, 0x33, 0x33)
TABLE_ROW_RE = re.compile(r"^\|(.+)\|\s*$")
INLINE_MD_RE = re.compile(
    r"\[(?P<link_text>[^\]]+)\]\((?P<link_url>[^)]+)\)"
    r"|\*\*(?P<bold_text>.+?)\*\*"
    r"|`(?P<code_text>[^`]+)`"
)


def strip_inline_md(text: str) -> str:
    def repl(m):
        return m.group("link_text") or m.group("bold_text") or m.group("code_text") or ""

    return INLINE_MD_RE.sub(repl, text)


def set_run_font(run, size=11, bold=False, color=None, name="微软雅黑"):
    run.font.name = name
    run._element.rPr.rFonts.set(qn("w:eastAsia"), name)
    run.font.size = Pt(size)
    run.font.bold = bold
    if color:
        run.font.color.rgb = color


def shade_cell(cell, fill="E8F0F8"):
    sh = OxmlElement("w:shd")
    sh.set(qn("w:fill"), fill)
    cell._tc.get_or_add_tcPr().append(sh)


def add_hyperlink(paragraph, text: str, url: str, size=11, name="微软雅黑"):
    part = paragraph.part
    r_id = part.relate_to(
        url,
        "http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink",
        is_external=True,
    )
    hyperlink = OxmlElement("w:hyperlink")
    hyperlink.set(qn("r:id"), r_id)
    new_run = OxmlElement("w:r")
    r_pr = OxmlElement("w:rPr")
    r_fonts = OxmlElement("w:rFonts")
    r_fonts.set(qn("w:ascii"), name)
    r_fonts.set(qn("w:hAnsi"), name)
    r_fonts.set(qn("w:eastAsia"), name)
    r_pr.append(r_fonts)
    sz = OxmlElement("w:sz")
    sz.set(qn("w:val"), str(int(size * 2)))
    r_pr.append(sz)
    color = OxmlElement("w:color")
    color.set(qn("w:val"), "0563C1")
    r_pr.append(color)
    underline = OxmlElement("w:u")
    underline.set(qn("w:val"), "single")
    r_pr.append(underline)
    new_run.append(r_pr)
    text_el = OxmlElement("w:t")
    text_el.text = text
    new_run.append(text_el)
    hyperlink.append(new_run)
    paragraph._p.append(hyperlink)


def fill_inline_md(paragraph, text: str, size=11, bold=False, color=None, name="微软雅黑"):
    pos = 0
    for match in INLINE_MD_RE.finditer(text):
        if match.start() > pos:
            run = paragraph.add_run(text[pos:match.start()])
            set_run_font(run, size=size, bold=bold, color=color, name=name)

        if match.group("link_text"):
            link_text = match.group("link_text").strip("`")
            link_url = match.group("link_url")
            if link_url.startswith(("http://", "https://", "mailto:")):
                add_hyperlink(paragraph, link_text, link_url, size=size, name=name)
            elif link_url.endswith(".md") or link_text.endswith(".md"):
                run = paragraph.add_run(link_text)
                set_run_font(run, size=size, color=SEC_ACCENT, name="Consolas")
            else:
                run = paragraph.add_run(link_text)
                set_run_font(run, size=size, bold=True, color=SEC_ACCENT, name=name)
        elif match.group("bold_text"):
            run = paragraph.add_run(match.group("bold_text"))
            set_run_font(run, size=size, bold=True, color=color or SEC_BLUE, name=name)
        elif match.group("code_text"):
            run = paragraph.add_run(match.group("code_text"))
            set_run_font(run, size=max(size - 1, 8), color=CODE_GRAY, name="Consolas")

        pos = match.end()

    if pos < len(text):
        run = paragraph.add_run(text[pos:])
        set_run_font(run, size=size, bold=bold, color=color, name=name)


def add_para(doc, text, size=11, bold=False, align=None, space_after=6, color=None, style=None):
    if not text or not text.strip():
        return
    p = doc.add_paragraph(style=style)
    if align is not None:
        p.alignment = align
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing_rule = WD_LINE_SPACING.MULTIPLE
    p.paragraph_format.line_spacing = 1.25
    fill_inline_md(p, text.strip(), size=size, bold=bold, color=color)
    return p


def add_heading(doc, text, level):
    level = min(max(level, 1), 3)
    plain = strip_inline_md(text.strip())
    h = doc.add_heading(plain, level=level)
    for run in h.runs:
        set_run_font(run, size={1: 18, 2: 14, 3: 12}[level], bold=True, color=SEC_BLUE)


def parse_table_row(line):
    return [c.strip() for c in line.strip().strip("|").split("|")]


def set_cell_content(cell, text: str, size=10, header=False):
    cell.text = ""
    p = cell.paragraphs[0]
    p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.line_spacing = 1.15
    if header:
        fill_inline_md(p, strip_inline_md(text), size=size, bold=True, color=SEC_BLUE)
    else:
        fill_inline_md(p, text, size=size)


def add_md_table(doc, rows):
    if len(rows) < 2:
        return
    headers = parse_table_row(rows[0])
    body = [parse_table_row(r) for r in rows[2:]]
    if not headers:
        return
    ncols = len(headers)
    table = doc.add_table(rows=1 + len(body), cols=ncols)
    table.style = "Table Grid"
    table.alignment = WD_ALIGN_PARAGRAPH.CENTER

    col_widths = [Cm(3.2), Cm(12.3)] if ncols == 2 else [Cm(12.0 / ncols)] * ncols
    for row in table.rows:
        for ci, cell in enumerate(row.cells):
            if ci < len(col_widths):
                cell.width = col_widths[ci]

    for i, h in enumerate(headers):
        c = table.rows[0].cells[i]
        set_cell_content(c, h, size=10, header=True)
        shade_cell(c, "D6E4F0")
    for ri, row in enumerate(body):
        for ci, val in enumerate(row):
            if ci < len(table.rows[ri + 1].cells):
                cell = table.rows[ri + 1].cells[ci]
                set_cell_content(cell, val, size=10)
                if ci == 0:
                    shade_cell(cell, "F5F8FB")
    doc.add_paragraph()


def mermaid_cache_name(code: str, idx: int) -> str:
    digest = hashlib.md5(code.encode("utf-8")).hexdigest()[:10]
    return f"diagram_{idx:02d}_{digest}.png"


def render_mermaid(code: str, out_png: Path) -> bool:
    if out_png.exists() and out_png.stat().st_size > 0:
        return True
    out_png.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile("w", suffix=".mmd", delete=False, encoding="utf-8") as f:
        f.write(code)
        mmd = f.name
    try:
        cmd = [
            "npx", "--yes", "@mermaid-js/mermaid-cli",
            "-i", mmd, "-o", str(out_png),
            "-b", "white", "-w", "1200", "-H", "800",
        ]
        subprocess.run(cmd, capture_output=True, text=True, timeout=180, shell=True, check=False)
        return out_png.exists() and out_png.stat().st_size > 0
    except Exception:
        return False
    finally:
        Path(mmd).unlink(missing_ok=True)


def add_mermaid(doc, code: str, idx: int, assets_dir: Path):
    png = assets_dir / mermaid_cache_name(code, idx)
    if render_mermaid(code, png):
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run()
        run.add_picture(str(png), width=Inches(6.2))
        cap = doc.add_paragraph()
        cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
        set_run_font(cap.add_run(f"图 {idx}"), size=9, color=SEC_ACCENT)
    else:
        add_para(
            doc,
            "【Mermaid 图渲染失败 — 请在本机执行 docs/scripts/build_report_docx.py，或查看 Markdown 源文件】",
            size=9,
            color=SEC_ACCENT,
        )


def resolve_paths(md_path: Path | None, out_path: Path | None, assets_dir: Path | None):
    md = (md_path or DEFAULT_MD).resolve()
    if not md.exists():
        raise FileNotFoundError(f"找不到 Markdown 文件: {md}")
    if md.suffix.lower() != ".md":
        raise ValueError(f"输入必须是 .md 文件: {md}")

    docx = (out_path or md.with_suffix(".docx")).resolve()
    assets = (assets_dir or (ASSETS_ROOT / md.stem)).resolve()
    return md, docx, assets


def add_cover_page(doc: Document, title: str, subtitle: str | None = None):
    for _ in range(3):
        doc.add_paragraph()
    add_para(doc, title, size=22, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, color=SEC_BLUE, space_after=12)
    if subtitle:
        add_para(doc, subtitle, size=14, align=WD_ALIGN_PARAGRAPH.CENTER, color=SEC_ACCENT, space_after=18)
    doc.add_page_break()


def md_to_docx(md_path: Path, out_docx: Path, assets_dir: Path, *, cover: bool = True):
    text = md_path.read_text(encoding="utf-8")
    lines = text.splitlines()

    doc = Document()
    for sec in doc.sections:
        sec.left_margin = Cm(2.8)
        sec.right_margin = Cm(2.5)
        sec.top_margin = Cm(2.5)
        sec.bottom_margin = Cm(2.5)

    i = 0
    diagram_idx = 0
    table_buf = []
    in_code = False
    code_lang = ""
    code_buf = []

    if cover and lines and lines[0].startswith("# "):
        title = lines[0][2:].strip()
        subtitle = None
        if "汇报版" in md_path.name:
            subtitle = "上海电气自动化集团有限公司 · 智能机器人事业部"
        add_cover_page(doc, title, subtitle)
        i = 1

    while i < len(lines):
        line = lines[i]

        if in_code:
            if line.strip() == "```":
                if code_lang == "mermaid":
                    diagram_idx += 1
                    add_mermaid(doc, "\n".join(code_buf), diagram_idx, assets_dir)
                else:
                    p = doc.add_paragraph()
                    for cl in code_buf:
                        set_run_font(p.add_run(cl + "\n"), size=9)
                in_code = False
                code_buf = []
                code_lang = ""
            else:
                code_buf.append(line)
            i += 1
            continue

        if line.strip().startswith("```"):
            in_code = True
            code_lang = line.strip()[3:].strip()
            code_buf = []
            i += 1
            continue

        if TABLE_ROW_RE.match(line):
            table_buf.append(line)
            i += 1
            continue
        if table_buf:
            add_md_table(doc, table_buf)
            table_buf = []

        if line.strip() == "---":
            i += 1
            continue

        if line.startswith("#"):
            level = len(line) - len(line.lstrip("#"))
            title = line.lstrip("#").strip()
            if title == "目录":
                i += 1
                while i < len(lines) and not lines[i].startswith("##"):
                    i += 1
                continue
            if level == 1 and title.startswith("第") and "章" in title:
                doc.add_page_break()
            add_heading(doc, title, min(level, 3))
            i += 1
            continue

        if line.strip().startswith(("- ", "* ")):
            p = doc.add_paragraph(style="List Bullet")
            fill_inline_md(p, line.strip()[2:].strip(), size=11)
            i += 1
            continue

        if line.strip().startswith("> "):
            add_para(doc, line.strip()[2:].strip(), size=10, color=SEC_ACCENT)
            i += 1
            continue

        if re.match(r"^\d+\.\s", line.strip()):
            p = doc.add_paragraph(style="List Number")
            fill_inline_md(p, re.sub(r"^\d+\.\s", "", line.strip()), size=11)
            i += 1
            continue

        if line.strip():
            add_para(doc, line.strip())
        i += 1

    if table_buf:
        add_md_table(doc, table_buf)

    out_docx.parent.mkdir(parents=True, exist_ok=True)
    doc.save(out_docx)
    return diagram_idx


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="将 Markdown 转为 Word（.docx），并渲染 Mermaid 图为嵌入图片。",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
示例:
  python docs/scripts/build_report_docx.py
  python docs/scripts/build_report_docx.py docs/拓元半人形机器人_技术方案_汇报版.md
  python docs/scripts/build_report_docx.py docs/移动端方案B_手机平板Web控制.md -o docs/移动端方案B.docx
  python docs/scripts/build_report_docx.py any.md --no-cover
        """,
    )
    parser.add_argument(
        "input",
        nargs="?",
        type=Path,
        default=None,
        help="输入 .md 路径（默认：docs/拓元半人形机器人_技术方案_汇报版.md）",
    )
    parser.add_argument("-o", "--output", type=Path, default=None, help="输出 .docx 路径（默认同名 .docx）")
    parser.add_argument("--assets-dir", type=Path, default=None, help="Mermaid PNG 缓存目录（默认 docs/_docx_assets/<文件名>/）")
    parser.add_argument("--no-cover", action="store_true", help="不生成封面页")
    args = parser.parse_args(argv)

    try:
        md_path, out_docx, assets_dir = resolve_paths(args.input, args.output, args.assets_dir)
    except (FileNotFoundError, ValueError) as e:
        print(f"错误: {e}", file=sys.stderr)
        return 1

    print(f"输入:   {md_path}")
    print(f"输出:   {out_docx}")
    print(f"资源:   {assets_dir}")
    print("渲染 Mermaid 图中（首次较慢，请耐心等待）...")

    count = md_to_docx(md_path, out_docx, assets_dir, cover=not args.no_cover)
    print(f"完成:   {out_docx}")
    print(f"图表:   {count} 张")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
