import { navigate } from "astro:transitions/client";
import { ApiError, getAccessToken, getStoredUser, loginRequest } from "../lib/api";
import { homeForRole } from "../lib/auth";
import { $, setButtonLoading } from "../lib/dom";
import { onPageInit } from "../lib/page-lifecycle";
import type { Role } from "../lib/types";

let form: HTMLFormElement | null = null;
let usernameInput: HTMLInputElement | null = null;
let passwordInput: HTMLInputElement | null = null;
let submitButton: HTMLButtonElement | null = null;
let errorBox: HTMLElement | null = null;
let togglePassword: HTMLButtonElement | null = null;
let loginPage: HTMLElement | null = null;

type LoginStage = "hero" | "login";

let loginStage: LoginStage = "hero";
let progressFrame = 0;

function setLoginStage(next: LoginStage): void {
  if (loginStage === next) return;
  loginStage = next;
  loginPage?.setAttribute("data-login-stage", next);
  loginPage
    ?.querySelector<HTMLElement>(".login-shell")
    ?.toggleAttribute("inert", next === "hero");
  window.dispatchEvent(new CustomEvent("astrolabe:stage", { detail: next }));
}

function readProgress(): number {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  if (max <= 0) return 0;
  return Math.max(0, Math.min(1, window.scrollY / max));
}

function applyProgress(): void {
  const progress = readProgress();
  loginPage?.style.setProperty("--hero-progress", progress.toFixed(4));
  setLoginStage(progress > 0.5 ? "login" : "hero");
  window.dispatchEvent(new CustomEvent("astrolabe:progress", { detail: progress }));
}

function scheduleProgress(): void {
  if (progressFrame) return;
  progressFrame = requestAnimationFrame(() => {
    progressFrame = 0;
    applyProgress();
  });
}

function bindScrollProgress(): void {
  const controller = new AbortController();
  const { signal } = controller;

  if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
  }
  window.scrollTo(0, 0);

  window.addEventListener("scroll", scheduleProgress, { passive: true, signal });
  window.addEventListener("resize", scheduleProgress, { passive: true, signal });

  loginPage?.addEventListener(
    "click",
    (event) => {
      if (loginStage !== "hero") return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("a, button, input, select, textarea, label")) return;
      window.scrollTo({ top: window.innerHeight, behavior: "smooth" });
    },
    { signal },
  );

  document.addEventListener(
    "astro:before-swap",
    () => {
      controller.abort();
      cancelAnimationFrame(progressFrame);
      if ("scrollRestoration" in history) history.scrollRestoration = "auto";
    },
    { once: true },
  );

  applyProgress();
}

function existingSessionTarget(): string | null {
  const token = getAccessToken();
  const user = getStoredUser();
  if (!token || !user?.role) return null;
  return homeForRole(user.role);
}

function showError(message: string): void {
  if (!errorBox) return;
  errorBox.textContent = message;
  errorBox.classList.add("is-visible");
}

function clearError(): void {
  if (!errorBox) return;
  errorBox.textContent = "";
  errorBox.classList.remove("is-visible");
}

function safeNext(role: Role): string {
  const next = new URLSearchParams(window.location.search).get("next");
  if (!next) return homeForRole(role);

  try {
    const url = new URL(next, window.location.origin);
    if (url.origin !== window.location.origin) return homeForRole(role);
    const prefix = `/${role}/`;
    if (url.pathname.startsWith(prefix)) {
      return `${url.pathname}${url.search}${url.hash}`;
    }
  } catch {
    // 非法 next 直接回到角色首页。
  }
  return homeForRole(role);
}

function bindLogin(): void {
  loginPage = $(".login-page") as HTMLElement | null;
  form = $("#login-form") as HTMLFormElement | null;
  usernameInput = $("#username") as HTMLInputElement | null;
  passwordInput = $("#password") as HTMLInputElement | null;
  submitButton = $("#login-submit") as HTMLButtonElement | null;
  errorBox = $("#login-error");
  togglePassword = $("#toggle-password") as HTMLButtonElement | null;
  loginStage = "hero";
  progressFrame = 0;

  loginPage?.setAttribute("data-login-stage", "hero");
  loginPage
    ?.querySelector<HTMLElement>(".login-shell")
    ?.setAttribute("inert", "");

  const target = existingSessionTarget();
  if (target) {
    window.location.replace(target);
    return;
  }

  bindScrollProgress();

  const passwordToggle = togglePassword;
  if (passwordToggle) {
    passwordToggle.addEventListener("click", () => {
      if (!passwordInput) return;
      const nextShowing = passwordInput.type !== "text";
      passwordInput.type = nextShowing ? "text" : "password";
      passwordToggle.setAttribute("aria-label", nextShowing ? "隐藏密码" : "显示密码");
      passwordToggle.setAttribute("aria-pressed", nextShowing ? "true" : "false");
      passwordToggle.setAttribute("title", nextShowing ? "隐藏密码" : "显示密码");

      passwordInput.focus();
    });
  }

  usernameInput?.addEventListener("input", clearError);
  passwordInput?.addEventListener("input", clearError);

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!usernameInput || !passwordInput || !submitButton) return;

    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    if (!username) {
      showError("请输入学号或工号。");
      usernameInput.focus();
      return;
    }
    if (!password) {
      showError("请输入密码。");
      passwordInput.focus();
      return;
    }

    clearError();
    setButtonLoading(submitButton, true, "正在登录…");

    try {
      const data = await loginRequest(username, password);
      const target = safeNext(data.user.role);
      window.dispatchEvent(new CustomEvent("astrolabe:stage", { detail: "system" }));
      void navigate(target).catch(() => window.location.replace(target));
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : "登录失败，请检查网络或稍后重试。";
      showError(message);
      passwordInput.select();
    } finally {
      setButtonLoading(submitButton, false);
    }
  });
}

onPageInit("login", ".login-page", bindLogin);
