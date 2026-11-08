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
  const showing = passwordInput.type === "text";
  passwordInput.type = showing ? "password" : "text";
  togglePassword.setAttribute("aria-label", showing ? "显示密码" : "隐藏密码");
  togglePassword.setAttribute("aria-pressed", showing ? "false" : "true");
  passwordInput.focus();
});

document.querySelectorAll<HTMLButtonElement>("[data-demo-username]").forEach((button) => {
  button.addEventListener("click", () => {
    if (!usernameInput || !passwordInput) return;
    usernameInput.value = button.dataset.demoUsername || "";
    passwordInput.value = button.dataset.demoPassword || "";
    clearError();
    passwordInput.focus();
  });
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
    window.location.replace(safeNext(data.user.role));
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
