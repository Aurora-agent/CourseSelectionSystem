/**
 * 页面脚本的客户端导航生命周期。
 *
 * Astro 的 ClientRouter 会替换 body，但同一个页面模块在再次访问时可能被
 * 浏览器缓存而不再执行。这里在首次加载和每次 `astro:page-load` 时重新
 * 运行初始化逻辑，并用 body 上的 pageInit 标记避免同一页面重复绑定。
 */
export function onPageInit(
  pageKey: string,
  rootSelector: string,
  init: () => void | Promise<void>,
): void {
  const boot = (): void => {
    if (!document.querySelector(rootSelector)) return;
    if (document.body.dataset.pageInit === pageKey) return;
    document.body.dataset.pageInit = pageKey;
    void init();
  };

  boot();
  document.addEventListener("astro:page-load", boot);
}
