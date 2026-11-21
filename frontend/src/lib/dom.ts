export type ToastType = "success" | "error" | "warning" | "info";

export function $<T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = document): T | null {
  return root.querySelector<T>(selector);
}

export function $$<T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = document): T[] {
  return Array.from(root.querySelectorAll<T>(selector));
}

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function debounce<A extends unknown[]>(
  fn: (...args: A) => void,
  delay = 260,
): (...args: A) => void {
  let timer: number | undefined;
  return (...args: A) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => fn(...args), delay);
  };
}

export function detailText(detail: unknown): string {
  if (!detail) return "";
  if (typeof detail === "string") return detail;
  if (typeof detail === "object") {
    const empty = Array.isArray(detail)
      ? detail.length === 0
      : Object.keys(detail as Record<string, unknown>).length === 0;
    if (empty) return "";
  }
  try {
    const text = JSON.stringify(detail);
    return text.length > 220 ? `${text.slice(0, 220)}…` : text;
  } catch {
    return "";
  }
}

export function showToast(
  title: string,
  type: ToastType = "info",
  detail?: unknown,
): void {
  let root = $("#toast-root");
  if (!root) {
    root = document.createElement("div");
    root.id = "toast-root";
    root.className = "toast-stack";
    root.setAttribute("aria-live", "polite");
    document.body.appendChild(root);
  }

  const toast = document.createElement("div");
  toast.className = `app-toast app-toast--${type}`;
  toast.setAttribute("role", type === "error" ? "alert" : "status");

  const dot = document.createElement("span");
  dot.className = "app-toast__dot";
  dot.setAttribute("aria-hidden", "true");

  const body = document.createElement("div");
  body.className = "app-toast__body";

  const heading = document.createElement("div");
  heading.className = "app-toast__title";
  heading.textContent = title;
  body.appendChild(heading);

  const extra = detailText(detail);
  if (extra) {
    const detailNode = document.createElement("div");
    detailNode.className = "app-toast__detail";
    detailNode.textContent = extra;
    body.appendChild(detailNode);
  }

  toast.append(dot, body);
  root.appendChild(toast);

  const remove = () => {
    toast.classList.add("is-leaving");
    window.setTimeout(() => toast.remove(), 220);
  };
  window.setTimeout(remove, type === "error" ? 6200 : 4200);
  toast.addEventListener("click", remove);
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}

export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.className = "app-dialog";

    const inner = document.createElement("div");
    inner.className = "dialog-inner";

    const title = document.createElement("h2");
    title.className = "dialog-title";
    title.textContent = options.title;

    const message = document.createElement("p");
    message.className = "dialog-text";
    message.textContent = options.message;

    const actions = document.createElement("div");
    actions.className = "dialog-actions";

    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.className = "btn-ghost";
    cancel.textContent = options.cancelText || "取消";

    const confirm = document.createElement("button");
    confirm.type = "button";
    confirm.className = options.danger ? "btn-clay btn-soft-danger" : "btn-clay";
    confirm.textContent = options.confirmText || "确定";

    actions.append(cancel, confirm);
    inner.append(title, message, actions);
    dialog.appendChild(inner);
    document.body.appendChild(dialog);

    let settled = false;
    const finish = (value: boolean) => {
      if (settled) return;
      settled = true;
      resolve(value);
      dialog.close();
      window.setTimeout(() => dialog.remove(), 0);
    };

    cancel.addEventListener("click", () => finish(false));
    confirm.addEventListener("click", () => finish(true));
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      finish(false);
    });
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) finish(false);
    });

    dialog.showModal();
    confirm.focus();
  });
}

export function setButtonLoading(button: HTMLButtonElement, loading: boolean, label = "处理中…"): void {
  if (loading) {
    if (!button.dataset.originalHtml) {
      button.dataset.originalHtml = button.innerHTML;
    }
    button.disabled = true;
    button.innerHTML = "";
    const spinner = document.createElement("span");
    spinner.className = "spinner";
    spinner.setAttribute("aria-hidden", "true");
    const text = document.createElement("span");
    text.textContent = label;
    button.append(spinner, text);
    return;
  }

  button.disabled = false;
  if (button.dataset.originalHtml) {
    button.innerHTML = button.dataset.originalHtml;
    delete button.dataset.originalHtml;
  }
}

export function isEmpty(value: unknown): boolean {
  return value === null || value === undefined || value === "";
}
