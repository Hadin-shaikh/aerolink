export function initBlueprintUI() {
  const buttons = Array.from(document.querySelectorAll('.bp-nav-btn'));
  const views = Array.from(document.querySelectorAll('.bp-view'));
  let activeIdx = buttons.findIndex((b) => b.getAttribute('aria-selected') === 'true');
  if (activeIdx < 0) activeIdx = 0;

  function activateView(btn) {
    const nextIdx = buttons.indexOf(btn);
    const dirUp = nextIdx < activeIdx;
    activeIdx = nextIdx;

    const targetId = btn.getAttribute('aria-controls');
    buttons.forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
    views.forEach((v) => {
      v.classList.remove('dir-up');
      const isTarget = v.id === targetId;
      v.classList.toggle('is-active', isTarget);
      if (isTarget && dirUp) v.classList.add('dir-up');
    });
  }

  buttons.forEach((btn, idx) => {
    btn.addEventListener('click', () => activateView(btn));
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const next = e.key === 'ArrowDown'
          ? buttons[(idx + 1) % buttons.length]
          : buttons[(idx - 1 + buttons.length) % buttons.length];
        next.focus();
        activateView(next);
      }
    });
  });
}

document.addEventListener('DOMContentLoaded', initBlueprintUI);
