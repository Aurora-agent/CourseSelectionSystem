import { clearSession, getAccessToken, getStoredUser, redirectToLogin } from "./api";
import type { Role, User } from "./types";

declare global {
  interface Window {
    __shellStorageBound?: boolean;
  }
}

export const HOME_BY_ROLE: Record<Role, string> = {
  student: "/student/classes",
  teacher: "/teacher/classes",
  admin: "/admin/",
};

export function roleLabel(role: Role): string {
  if (role === "student") return "学生";
  if (role === "teacher") return "教师";
  return "管理员";
}

export function homeForRole(role: Role): string {
  return HOME_BY_ROLE[role] || "/login";
}

export function requireRole(role: "student" | "teacher"): User {
  const user = getStoredUser();
  if (!user || !getAccessToken()) {
    redirectToLogin();
    throw new Error("未登录");
  }
  if (user.role !== role) {
    window.location.replace(homeForRole(user.role));
    throw new Error("角色不匹配");
  }
  return user;
}

export function logout(): void {
  clearSession();
  window.location.replace("/login");
}

export function initShell(): void {
  const user = getStoredUser();
  if (!user) {
    redirectToLogin();
    return;
  }

  document.documentElement.classList.add("auth-ok");

  document.querySelectorAll<HTMLElement>("[data-user-name]").forEach((node) => {
    node.textContent = user.display_name || user.username;
  });
  document.querySelectorAll<HTMLElement>("[data-user-initial]").forEach((node) => {
    node.textContent = (user.display_name || user.username || "?").trim().charAt(0);
  });
  document.querySelectorAll<HTMLElement>("[data-user-role]").forEach((node) => {
    node.textContent = roleLabel(user.role);
  });

  document.querySelectorAll<HTMLElement>("[data-logout]").forEach((node) => {
    node.addEventListener("click", (event) => {
      event.preventDefault();
      logout();
    });
  });

  const sidebar = document.querySelector<HTMLElement>("[data-sidebar]");
  const backdrop = document.querySelector<HTMLElement>("[data-sidebar-backdrop]");
  const toggle = document.querySelector<HTMLElement>("[data-sidebar-toggle]");

  const closeSidebar = () => {
    sidebar?.classList.remove("is-open");
    backdrop?.classList.remove("is-open");
    toggle?.setAttribute("aria-expanded", "false");
  };

  toggle?.addEventListener("click", () => {
    const open = !sidebar?.classList.contains("is-open");
    sidebar?.classList.toggle("is-open", open);
    backdrop?.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
  backdrop?.addEventListener("click", closeSidebar);
  sidebar?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeSidebar);
  });

  if (!window.__shellStorageBound) {
    window.__shellStorageBound = true;
    window.addEventListener("storage", (event) => {
      if (event.key === "css.access" && !event.newValue) {
        redirectToLogin();
      }
    });
  }
}
