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
| Playwright（当前可用） | 系统 Python `python`（3.14.5），Playwright `1.64.1` |
| Playwright venv（历史路径） | `D:\Program Files\Tools\Playwright\.venv\Scripts\python.exe`（2026-11-08 检查时已不存在） |
| Chromium | `D:\Program Files\Tools\Chromium\chromium-1248\chrome-win64\chrome.exe` |
| 浏览器路径变量 | `PLAYWRIGHT_BROWSERS_PATH=D:\Program Files\Tools\Chromium`（已设置） |

实测（2026-11-08）：`python -m playwright --version` 输出 `1.64.1`，`import playwright` 可直接用；`D:\Program Files\Tools\Playwright\.venv` 已不存在。用系统 Python 显式指定 `executable_path` 指向 chromium-1248，可以正常启动。**环境变量本身是清楚的，不需要重设。**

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

### 第二优先：Playwright（用户 venv 优先，不存在则用系统 Python）

```bash
"D:/Program Files/Tools/Playwright/.venv/Scripts/python.exe" your_script.py
# 若上面的 venv 路径不存在：
python your_script.py
```

先用 `python -m playwright --version` 确认可用。2026-11-08 的实测环境里 venv 已不存在，系统 Python 自带的 Playwright 1.64.1 可用。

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

## 6. 为什么那次 Chrome 截图 CPU 占用高

不是 Chrome 本身比 Chromium 费 CPU，而是两次的任务负载和进程管理完全不同：

| 那次 Chrome | 后来 Playwright + Chromium |
|---|---|
| 依次打开 6 个重型公网首页（Apple / Linear / Stripe / Vercel 等） | 只渲染本地静态设计板 HTML |
| 有视频、大图、Canvas/WebGL、滚动动画 | 无网络、无视频、无复杂 JS |
| 每页 `--virtual-time-budget=5000/6000`，会把 5–6 秒的动画与定时器快速“快进” | 只等待页面加载 + 300ms |
| 循环启动多个 Chrome 进程，任务还被转到后台继续跑 | 一个浏览器实例、一个 page 复用 |
| 没有隔离 `--user-data-dir`，可能和已有 Chrome 进程混在一起 | Playwright 默认使用隔离的临时 profile |
| `--disable-gpu`，部分效果走软件渲染 | 本地简单页面，渲染负载很低 |

所以用户看到的现象是真实的，但根因是“重型页面 + 虚拟时间快进 + 多进程 + 后台循环”，不是“Chrome 不如 Chromium”。

下次如果要截公网参考站点：

- 一次只截一个，截完立即退出；
- 加 `--user-data-dir` 指向临时目录，避免影响用户正在使用的 Chrome；
- 不要给重型动画站点设置很大的 `--virtual-time-budget`；
- 能用 `curl` / WebSearch 拿到颜色和文案时，就不截图；
- 发现 CPU 异常时，先查 `--headless` 的 Chrome 进程并停掉。

## 7. 截图不限于 Chrome

截图可以使用很多工具，选择取决于页面类型和需要的交互：

| 工具 | 适用场景 |
|---|---|
| 系统 Chrome / Edge headless | 静态本地页面、一次性截图，最简单 |
| Playwright + Chromium | 需要等待、点击、滚动、多页、视觉回归 |
| Playwright + Firefox | 验证 Firefox 渲染差异 |
| Playwright + WebKit | 验证 Safari/WebKit 渲染差异 |
| Puppeteer | Node 生态的 Chromium 自动化 |
| Firefox `--headless --screenshot` | 不想用 Chromium 时的快速静态截图 |
| wkhtmltoimage | 老式 HTML 转图片/PDF |
| 系统截图工具 | 截已经打开的窗口，不涉及无头浏览器 |

对当前设计板来说，Chromium 是最稳的选择，因为用到了 `color-mix()`、`backdrop-filter` 等较新的 CSS；Firefox/WebKit 可能有个别差异。正式前端完成后，仍建议至少做 Chromium + Firefox 两套渲染检查。

所以：**不是只能用 Chrome，也不是只能用 Chromium。** 我推荐系统 Chrome/Edge 作为“简单静态截图”的第一选择，Playwright 的 Chromium 作为“需要交互和稳定复现”的第一选择；其他引擎按兼容性测试需要再加。
