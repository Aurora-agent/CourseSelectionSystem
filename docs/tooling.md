# 截图与浏览器自动化工具约定

- 日期：2026-11-07
- 目的：避免再次出现“Playwright 找不到浏览器 / npx 自动装错版本”的内耗
- 适用：前端设计板截图、页面验收截图、视觉回归

## 1. 当前机器的实际配置

已确认可用：

| 工具 | 路径 / 配置 |
|---|---|
| 系统 Chrome | `C:\Program Files\Google\Chrome\Application\chrome.exe` |
| 系统 Edge | `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe` |
| Playwright venv | `D:\Program Files\Tools\Playwright\.venv\Scripts\python.exe` |
| Playwright 版本 | `1.64.1` |
| Chromium | `D:\Program Files\Tools\Chromium\chromium-1248\chrome-win64\chrome.exe` |
| 浏览器路径变量 | `PLAYWRIGHT_BROWSERS_PATH=D:\Program Files\Tools\Chromium`（已设置） |

实测：`D:\Program Files\Tools\Playwright\.venv\Scripts\python.exe -m playwright --version` 输出 `1.64.1`；不传 `executable_path` 直接 `chromium.launch()` 也能成功。**环境变量本身是清楚的，不需要重设。**

## 2. 这次为什么出错

时间线：

1. 我先用系统全局 Python 执行 `import playwright` —— 失败，因为 Playwright 在用户单独的 venv 里，不在全局 Python。
2. 我改用 `npx playwright` —— npx 没找到本地包，**自动安装了 Playwright 1.65.0**。
3. 1.65.0 需要 `chromium-1254`，而机器上安装的是 `chromium-1248`（对应 1.64.1），于是报 “Executable doesn't exist”。
4. 报错建议 `npx playwright install`，我差点沿着“装浏览器”的方向继续，而正确做法是：**改用已存在的 venv，或直接用系统 Chrome**。
5. 后来我检查了系统 Chrome/Edge，用 `chrome --headless --screenshot` 立即成功；再用用户 venv + `executable_path` 也成功。

根因不是环境变量，而是：

- 没有先枚举“系统浏览器 / 已有 venv / npx”这三条路径；
- 被 Playwright 的安装提示锚定；
- `npx` 的自动安装造成了版本错位。

## 3. 推荐的尝试顺序

### 第一优先：系统 Chrome / Edge 的无头截图

只做静态页面截图时，不需要 Playwright：

```bash
"C:/Program Files/Google/Chrome/Application/chrome.exe" \
  --headless=new --disable-gpu --hide-scrollbars --no-sandbox \
  --window-size=1500,1100 \
  --virtual-time-budget=6000 \
  "--screenshot=D:/path/to/out.png" \
  "file:///D:/path/to/page.html"
```

适合：设计板、静态页、一次性截图。

### 第二优先：用户已有的 Playwright venv

```bash
"D:/Program Files/Tools/Playwright/.venv/Scripts/python.exe" your_script.py
```

Python 里优先不传 `executable_path`；如果浏览器发现仍有问题，再显式指定：

```python
browser = p.chromium.launch(
    executable_path=r"D:\Program Files\Tools\Chromium\chromium-1248\chrome-win64\chrome.exe",
    headless=True,
    args=["--no-sandbox"],
)
```

适合：需要等待网络、滚动、点击、多页截图、视觉回归。

### 第三优先：npx（仅在没有 venv 时）

如果必须用 npx：

```bash
npx --no-install playwright --version    # 先确认，不自动安装
npx playwright@1.64.1 screenshot ...      # 与浏览器版本对齐
```

不要直接 `npx playwright ...`，它会自动安装最新版，可能与已装浏览器不匹配。

## 4. 下次可以怎么跟我说

最省事的提示方式：

> 截图先用系统 Chrome；Playwright 用 `D:\Program Files\Tools\Playwright\.venv\Scripts\python.exe`，不要用 npx。

或者更短：

> 浏览器工具按 `docs/tooling.md` 来。

如果你希望我以后默认这样做，也可以把这句话写进项目根目录的 `CLAUDE.md`。

## 5. 可选的长期改进

这些不是必须的，但可以让环境更“自解释”：

1. **把 venv 的 Scripts 加入 PATH**  
   把 `D:\Program Files\Tools\Playwright\.venv\Scripts` 加到用户 PATH，`playwright` 命令就会指向 1.64.1，而不是被 npx 接管。

2. **固定 Playwright 版本**  
   如果使用 npm 侧的 Playwright，在项目里锁 `playwright@1.64.1`，与 `chromium-1248` 对齐；或者运行 `python -m playwright install chromium` 安装与 venv 匹配的浏览器。

3. **保留 `PLAYWRIGHT_BROWSERS_PATH`**  
   当前值 `D:\Program Files\Tools\Chromium` 是对的，不需要改。

4. **项目内放一个 `scripts/screenshot.py`**  
   自动按“系统 Chrome → Playwright venv → Edge”的顺序探测，失败时给出清晰提示，不自动安装任何东西。需要的话我可以补一个。
