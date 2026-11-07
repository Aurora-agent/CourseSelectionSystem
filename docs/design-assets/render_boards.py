"""用 Playwright + 本机 Chromium 把设计板 HTML 渲染成 PNG。

运行：
    "D:/Program Files/Tools/Playwright/.venv/Scripts/python.exe" docs/design-assets/render_boards.py
"""

from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
CHROME = r"D:\Program Files\Tools\Chromium\chromium-1248\chrome-win64\chrome.exe"


def shot(page, html_path, png_path, width, height):
    page.set_viewport_size({"width": width, "height": height})
    page.goto(html_path.as_uri(), wait_until="networkidle")
    page.wait_for_timeout(300)
    page.screenshot(path=str(png_path), full_page=False)
    print("wrote", png_path.name)


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=CHROME, headless=True, args=["--no-sandbox"]
        )
        page = browser.new_page(device_scale_factor=2)
        for path in sorted(ROOT.glob("scheme-*.html")):
            shot(page, path, path.with_suffix(".png"), 1500, 1100)
        shot(page, ROOT / "overview.html", ROOT / "overview.png", 1500, 760)
        browser.close()


if __name__ == "__main__":
    main()
