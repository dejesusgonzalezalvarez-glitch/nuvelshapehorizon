// Ajustes iniciales. También se pueden cambiar desde Configuración del tema → Recordatorio de compra.
const CONFIG = { enabled: true, mode: 'auto', delaySeconds: 5, maxReturns: 1,
  targetSelector: '.product-information', activationSelector: '.buy-buttons-block' };

export function createBuyReminder({ delay, readCount, writeCount, onReturn, canReturn,
  maxReturns = 1, setTimer = setTimeout, clearTimer = clearTimeout }) {
  let seen = false, departed = false, timer;
  const cancel = () => { clearTimer(timer); timer = undefined; };
  return {
    enter() { cancel(); seen = true; departed = false; },
    leave() {
      if (!seen || departed || readCount() >= maxReturns) return;
      departed = true;
      timer = setTimer(() => {
        timer = undefined;
        if (!canReturn() || readCount() >= maxReturns) return;
        writeCount(readCount() + 1);
        onReturn();
      }, delay);
    },
    cancel,
  };
}

if (typeof document !== 'undefined') {
  const configNode = document.querySelector('[data-nuvel-buy-reminder]');
  const config = { ...CONFIG, ...(configNode ? JSON.parse(configNode.textContent) : {}) };
  const target = document.querySelector(config.targetSelector);
  const activation = target?.querySelector(config.activationSelector);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (config.enabled && target && activation && 'IntersectionObserver' in window) {
    const key = 'nuvel-buy-return';
    let count = 0;
    try { count = Number(sessionStorage.getItem(key)) || 0; } catch { /* Private browsing: in-memory visit cap. */ }
    const cartOpen = () => Boolean(document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]:not([hidden])'));
    const busy = () => document.hidden || cartOpen() || document.activeElement?.matches('input,textarea,select,[contenteditable="true"]');
    const returnToBuy = () => {
      target.style.scrollMarginTop = 'calc(var(--header-height, 80px) + 12px)';
      target.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block: 'start' });
      document.dispatchEvent(new CustomEvent('nuvel:buy-reminder', {detail:{mode:config.mode}}));
    };
    const reminder = createBuyReminder({ delay: Math.max(1,config.delaySeconds) * 1000,
      maxReturns: Math.min(2,Math.max(1,config.maxReturns)), readCount:()=>count,
      writeCount:n=>{ count=n; try { sessionStorage.setItem(key,String(n)); } catch { /* In-memory cap remains. */ } },
      canReturn:()=>!busy() && !reduced.matches && activation.getBoundingClientRect().bottom < 0,
      onReturn:returnToBuy });
    const bar = document.querySelector('[data-nuvel-buy-return-bar]');
    bar?.querySelector('button')?.addEventListener('click',returnToBuy);
    const observer = new IntersectionObserver(([entry])=>{
      const past = !entry.isIntersecting && entry.boundingClientRect.bottom < 0;
      if (bar) bar.hidden = config.mode !== 'sticky' || !past || cartOpen();
      if (!past) reminder.enter();
      else if (config.mode === 'auto' && !reduced.matches) reminder.leave();
    });
    observer.observe(activation);
    // A cancelled departure stays cancelled until the customer returns to the buy area.
    for (const type of ['wheel','touchstart','pointerdown','keydown','scroll','focusin']) {
      window.addEventListener(type,reminder.cancel,{passive:true,capture:true});
    }
    document.addEventListener('visibilitychange',reminder.cancel);
    document.addEventListener('cart:update',reminder.cancel);
    reduced.addEventListener('change',reminder.cancel);
    window.addEventListener('pagehide',()=>{reminder.cancel();observer.disconnect();},{once:true});
  }
}
