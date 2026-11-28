"""把 docs/er-diagram.md 中的 Mermaid 源码渲染为 SVG/PNG。

用法（在仓库根目录）：
    python tools/er/render_er.py

依赖：tools/er 下已执行 npm install（mermaid），系统 Python 有 playwright。
使用本地 HTTP 服务 + 系统 Chrome，不依赖 mmdc/Puppeteer。
"""

from __future__ import annotations

import argparse
import functools
import http.server
import re
import socketserver
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
TOOL_DIR = Path(__file__).resolve().parent
DOC = ROOT / "docs" / "er-diagram.md"
PORT = 8765

HTML_TEMPLATE = """<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>ER diagram</title>
<style>
  html, body { margin: 0; padding: 0; background: #FAF9F5; }
  #container { padding: 40px; display: inline-block; }
  .mermaid { margin: 0; }
</style>
</head>
<body>
<div id="container"><pre class="mermaid">__MERMAID_SOURCE__</pre></div>
<script type="module">
  import mermaid from './node_modules/mermaid/dist/mermaid.esm.min.mjs';
  mermaid.initialize({
    startOnLoad: false,
    theme: 'base',
    themeVariables: {
      fontFamily: '"Noto Sans SC", "Microsoft YaHei", sans-serif',
      fontSize: '__FONT_SIZE__',
      primaryColor: '#FFFDF8',
      primaryTextColor: '#141413',
      primaryBorderColor: '#A9583E',
      lineColor: '#6F6D66',
      secondaryColor: '#F4E7E0',
      tertiaryColor: '#F7F3EA',
      background: '#FAF9F5',
      mainBkg: '#FFFDF8',
      nodeBorder: '#A9583E',
      clusterBkg: '#F7F3EA',
      clusterBorder: '#E3DACC',
      edgeLabelBackground: '#FAF9F5'
    },
    er: { layoutDirection: '__DIRECTION__' }
  });
  mermaid.run({ querySelector: '.mermaid' }).then(() => { window.__done = true; });
</script>
</body>
</html>
"""


class Handler(http.server.SimpleHTTPRequestHandler):
    """给 .mjs 正确的 MIME，并给文本资源补 UTF-8。"""

    def guess_type(self, path):
        if str(path).endswith(".mjs"):
            return "application/javascript"
        ctype = super().guess_type(path)
        if ctype.startswith("text/") and "charset" not in ctype:
            ctype += "; charset=utf-8"
        return ctype


def extract_mermaid(markdown: str) -> str:
    match = re.search(r"```mermaid\n(.*?)```", markdown, re.S)
    if not match:
        raise SystemExit("docs/er-diagram.md 中没有找到 mermaid 代码块")
    return match.group(1).strip()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", default=str(DOC), help="包含 mermaid 代码块的 markdown")
    parser.add_argument("--out-prefix", default=str(ROOT / "docs" / "er-diagram"), help="输出路径前缀")
    parser.add_argument("--font-size", default="15px")
    parser.add_argument("--direction", default="TB", choices=["TB", "BT", "LR", "RL"])
    args = parser.parse_args()

    input_path = Path(args.input)
    out_prefix = Path(args.out_prefix)
    svg_out = out_prefix.with_suffix(".svg")
    png_out = out_prefix.with_suffix(".png")

    source = extract_mermaid(input_path.read_text(encoding="utf-8"))
    html = (
        HTML_TEMPLATE.replace("__MERMAID_SOURCE__", source)
        .replace("__FONT_SIZE__", args.font_size)
        .replace("__DIRECTION__", args.direction)
    )
    (TOOL_DIR / "render.html").write_text(html, encoding="utf-8")

    handler = functools.partial(Handler, directory=str(TOOL_DIR))
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", PORT), handler)
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                executable_path=r"C:\Program Files\Google\Chrome\Application\chrome.exe",
                headless=True,
                args=["--no-sandbox"],
            )
            page = browser.new_page(viewport={"width": 2200, "height": 1600}, device_scale_factor=1.5)
            page.goto(f"http://127.0.0.1:{PORT}/render.html", wait_until="networkidle")
            page.wait_for_function("window.__done === true", timeout=30000)
            svg = page.locator("#container svg").first
            size = svg.evaluate(
                """el => {
                    const vb = el.viewBox.baseVal;
                    el.setAttribute('width', vb.width);
                    el.setAttribute('height', vb.height);
                    el.style.maxWidth = 'none';
                    el.style.width = vb.width + 'px';
                    el.style.height = vb.height + 'px';
                    return { width: vb.width, height: vb.height };
                }"""
            )
            page.set_viewport_size(
                {"width": int(size["width"]) + 80, "height": int(size["height"]) + 80}
            )
            svg_html = svg.evaluate("el => el.outerHTML")
            svg_out.write_text('<?xml version="1.0" encoding="UTF-8"?>\n' + svg_html, encoding="utf-8")
            svg.screenshot(path=str(png_out))
            print(f"SVG: {svg_out}")
            print(f"PNG: {png_out}")
            browser.close()
    finally:
        httpd.shutdown()
        httpd.server_close()


if __name__ == "__main__":
    main()
