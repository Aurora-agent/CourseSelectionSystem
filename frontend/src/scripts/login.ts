import { navigate } from "astro:transitions/client";
import { ApiError, getAccessToken, getStoredUser, loginRequest } from "../lib/api";
import { homeForRole } from "../lib/auth";
import { $, setButtonLoading } from "../lib/dom";
import type { Role } from "../lib/types";

const form = $("#login-form") as HTMLFormElement | null;
const usernameInput = $("#username") as HTMLInputElement | null;
const passwordInput = $("#password") as HTMLInputElement | null;
const submitButton = $("#login-submit") as HTMLButtonElement | null;
const errorBox = $("#login-error");
const togglePassword = $("#toggle-password") as HTMLButtonElement | null;
const loginPage = $(".login-page") as HTMLElement | null;

type LoginStage = "hero" | "login";

let loginStage: LoginStage = "hero";

function setLoginStage(next: LoginStage): void {
  if (loginStage === next) return;
  loginStage = next;
  loginPage?.setAttribute("data-login-stage", next);
  window.dispatchEvent(new CustomEvent("astrolabe:stage", { detail: next }));
}

function bindStageNavigation(): void {
  const controller = new AbortController();
  const { signal } = controller;
  let wheelLockedUntil = 0;
  let touchStartY: number | null = null;

  const enterLogin = (): void => {
    setLoginStage("login");
  };

  const backToHero = (): void => {
    setLoginStage("hero");
  };

  window.addEventListener(
    "wheel",
    (event) => {
      const now = Date.now();
      if (now < wheelLockedUntil) return;
      if (loginStage === "hero" && event.deltaY > 24) {
        wheelLockedUntil = now + 650;
        enterLogin();
      } else if (loginStage === "login" && event.deltaY < -32) {
        wheelLockedUntil = now + 650;
        backToHero();
      }
    },
    { passive: true, signal },
  );

  window.addEventListener(
    "keydown",
    (event) => {
      if (loginStage === "hero" && ["ArrowDown", "PageDown", " "].includes(event.key)) {
        event.preventDefault();
        enterLogin();
      } else if (
        loginStage === "login" &&
        ["ArrowUp", "PageUp", "Escape"].includes(event.key)
      ) {
        event.preventDefault();
        backToHero();
      }
    },
    { signal },
  );

  loginPage?.addEventListener(
    "click",
    (event) => {
      if (loginStage !== "hero") return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("a, button, input, select, textarea, label")) return;
      enterLogin();
    },
    { signal },
  );

  loginPage?.addEventListener(
    "touchstart",
    (event) => {
      touchStartY = event.touches[0]?.clientY ?? null;
    },
    { passive: true, signal },
  );

  loginPage?.addEventListener(
    "touchend",
    (event) => {
      if (touchStartY === null) return;
      const endY = event.changedTouches[0]?.clientY ?? touchStartY;
      const deltaY = touchStartY - endY;
      touchStartY = null;
      if (loginStage === "hero" && deltaY > 40) enterLogin();
      else if (loginStage === "login" && deltaY < -45) backToHero();
    },
    { passive: true, signal },
  );

  document.addEventListener(
    "astro:before-swap",
    () => {
      controller.abort();
    },
    { once: true },
  );
}

loginPage?.setAttribute("data-login-stage", "hero");
bindStageNavigation();

function existingSessionTarget(): string | null {
  const token = getAccessToken();
  const user = getStoredUser();
  if (!token || !user?.role) return null;
  return homeForRole(user.role);
}

const existingTarget = existingSessionTarget();
if (existingTarget) {
  window.location.replace(existingTarget);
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

togglePassword?.addEventListener("click", () => {
  if (!passwordInput) return;
  const nextShowing = passwordInput.type !== "text";
  passwordInput.type = nextShowing ? "text" : "password";
  togglePassword.setAttribute("aria-label", nextShowing ? "隐藏密码" : "显示密码");
  togglePassword.setAttribute("aria-pressed", nextShowing ? "true" : "false");
  togglePassword.setAttribute("title", nextShowing ? "隐藏密码" : "显示密码");

  passwordInput.focus();
});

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
