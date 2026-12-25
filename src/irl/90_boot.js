/* ===================== IRL BOOT: store, session, wallpaper, router ===================== */
(() => {
  const hideSplash = () => { const s = document.getElementById('splash'); if (!s) return; s.classList.add('hide'); setTimeout(() => s.remove(), 800); };
  const fail = (e) => {
    console.error('IRL boot failed', e); hideSplash();
    const v = document.getElementById('view'); if (!v || !IRL.ui) return;
    v.innerHTML = ''; v.appendChild(IRL.ui.errorState(e));
  };
  const start = () => {
    try {
      S.init();
      // skip-to-content link moves focus to #main without hijacking the hash router
      document.addEventListener('click', (e) => {
        const skip = e.target && e.target.closest ? e.target.closest('a.skip') : null;
        if (!skip) return;
        e.preventDefault();
        const main = document.getElementById('main') || document.getElementById('view');
        if (main) { main.setAttribute('tabindex', '-1'); main.focus(); }
      });
      // internal plain-path links ("/problems/PRB-…") route through the hash router instead of reloading the file
      document.addEventListener('click', (e) => {
        const a = e.target && e.target.closest ? e.target.closest('a[href^="/"]') : null;
        if (!a || a.target || a.hasAttribute('download') || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        const url = new URL(a.getAttribute('href'), 'http://irl.local');
        R.go(url.pathname, Object.fromEntries(url.searchParams.entries()));
      });
      T.restore(); T.mountGlobal(document.getElementById('bg-root'));
      // badges and the user menu follow notifications and every navigation
      const chrome = () => { if (IRL.layout.refreshChrome) IRL.layout.refreshChrome(); };
      N.on('notify', chrome);
      R.onRender(chrome);
      Promise.resolve(A.restore()).then(() => { R.start(); return R.render(); }).then(() => { hideSplash(); chrome(); }, fail);
    } catch (e) { fail(e); }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
