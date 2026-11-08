export type Theme = "light" | "dark";

const THEME_KEY = "css.theme";

export function getTheme(): Theme {
  try {
    return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function applyTheme(theme: Theme, persist = true): void {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.dataset.bsTheme = theme;

  if (persist) {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // 隐私模式下忽略存储失败。
    }
  }

  const dark = theme === "dark";
  document.querySelectorAll<HTMLElement>("[data-theme-toggle]").forEach((button) => {
    button.setAttribute("aria-pressed", dark ? "true" : "false");
    button.setAttribute("aria-label", dark ? "切换浅色模式" : "切换深色模式");
    button.setAttribute("title", dark ? "切换浅色模式" : "切换深色模式");
    const label = button.querySelector<HTMLElement>("[data-theme-label]");
    if (label) label.textContent = dark ? "浅色模式" : "深色模式";
  });
}

export function initTheme(): void {
  applyTheme(getTheme(), false);

  document.querySelectorAll<HTMLElement>("[data-theme-toggle]").forEach((button) => {
    if (button.dataset.themeBound === "true") return;
    button.dataset.themeBound = "true";
    button.addEventListener("click", () => {
      applyTheme(getTheme() === "dark" ? "light" : "dark");
    });
  });
}
