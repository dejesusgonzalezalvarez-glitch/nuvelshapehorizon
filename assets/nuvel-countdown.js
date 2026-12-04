// Cuenta atrás Black Friday Nuvel.
// Todos los visitantes comparten el mismo ciclo; no se reinicia por visita ni cookie.
// Con renovación activa, al llegar a cero empieza el siguiente ciclo de diez días.
(() => {
  const root = document.documentElement;
  const raw = root.dataset.nuvelBfEnd || '';
  let end = /^\d+$/.test(raw) ? Number(raw) : Date.parse(raw);
  const cycleMs = Number(root.dataset.nuvelBfCycleMs) || 0;
  const hasCountdown = Number.isFinite(end);
  if (!hasCountdown) root.dataset.nuvelBf = 'off';

  const pad = (n) => String(n).padStart(2, '0');
  let timer = null;

  function phaseFor(seconds) {
    if (seconds < 3600) return 'p4';
    if (seconds < 86400) return 'p3';
    if (seconds < 172800) return 'p2';
    return 'p1';
  }

  function render(seconds) {
    const d = Math.floor(seconds / 86400);
    const h = Math.floor(seconds / 3600) % 24;
    const m = Math.floor(seconds / 60) % 60;
    const s = seconds % 60;
    const totalHours = Math.floor(seconds / 3600);
    const phase = phaseFor(seconds);
    const compact = phase === 'p4' ? `${pad(m)}:${pad(s)}` : `${d > 0 ? d + 'd ' : ''}${pad(h)}h ${pad(m)}m ${pad(s)}s`;

    if (root.dataset.nuvelPhase !== phase) root.dataset.nuvelPhase = phase;

    document.querySelectorAll('nuvel-countdown').forEach((el) => {
      const version = el.dataset.version;
      if (version === 'grande') {
        const title = el.querySelector('[data-nbf-title]');
        const text = el.dataset['f' + phase.slice(1)] || '';
        if (title && title.textContent !== text) title.textContent = text;
        const set = (u, v) => {
          const node = el.querySelector(`[data-u="${u}"]`);
          if (node && node.textContent !== v) node.textContent = v;
        };
        set('d', pad(d));
        set('h', pad(h));
        set('m', pad(m));
        set('s', pad(s));
        const live = el.querySelector('[data-nbf-timer]');
        if (live) live.textContent = phase === 'p4' ? `${pad(m)}:${pad(s)}` : `${d}:${pad(h)}:${pad(m)}:${pad(s)}`;
      } else {
        const compactNode = el.querySelector('[data-nbf-compact]');
        if (compactNode) compactNode.textContent = compact;
        const clock = el.querySelector('[data-nbf-clock]');
        if (clock) clock.textContent = phase === 'p4' ? `${pad(m)}:${pad(s)}` : `${pad(totalHours)}:${pad(m)}:${pad(s)}`;
      }
    });
  }

  function finish() {
    clearInterval(timer);
    timer = null;
    root.dataset.nuvelBf = 'off';
    delete root.dataset.nuvelPhase;
    document.dispatchEvent(new CustomEvent('nuvel-bf:end'));
  }

  function tick() {
    const now = Date.now();
    if (cycleMs > 0 && end <= now) {
      end += (Math.floor((now - end) / cycleMs) + 1) * cycleMs;
      root.dataset.nuvelBfEnd = String(end);
      document.dispatchEvent(new CustomEvent('nuvel-bf:renew'));
    }
    const seconds = Math.ceil((end - now) / 1000);
    if (seconds <= 0) return finish();
    if (root.dataset.nuvelBf !== 'on') root.dataset.nuvelBf = 'on';
    render(seconds);
  }

  function start() {
    if (timer || root.dataset.nuvelBf === 'off' && end <= Date.now() && cycleMs <= 0) return;
    tick();
    if (root.dataset.nuvelBf === 'on') timer = setInterval(tick, 1000);
  }

  function stop() {
    clearInterval(timer);
    timer = null;
  }

  if (hasCountdown) {
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    start();
  }

  // Selector 1 faja / 2 fajas: la cantidad elegida se aplica al formulario de compra justo antes de enviarlo.
  const offerQuantity = (form) => {
    if (root.dataset.nuvelBf !== 'on') return null;
    const offer = document.querySelector(`[data-nbf-offer][data-form="${form.id}"]`);
    const choice = offer && offer.querySelector('input[type="radio"]:checked');
    return choice ? Number(choice.value) : null;
  };
  const syncQuantity = (form, qty) => {
    const input = form && form.querySelector('input[name="quantity"]');
    if (!input || !qty) return;
    input.value = String(qty);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };

  // Lista única de la faja: la oferta (1 o 2 fajas) y los packs comparten un solo botón de compra.
  const packChoice = (stack) => stack && (stack.querySelector('nuvel-pack-action input[type="radio"]:checked')
    || stack.querySelector('nuvel-inline-offer[data-ready] [data-inline-offer-choice]:checked'));

  // Con un pack marcado, el botón principal compra el pack (cada prenda con su talla) y no la faja suelta.
  // Se intercepta en window y en fase de captura para adelantarse a los manejadores de Horizon.
  const buyPack = (event, form) => {
    const stack = form && form.closest('[data-nbf-stack]');
    const pack = form && form.matches('[data-type="add-to-cart-form"]') && packChoice(stack);
    if (!pack) return false;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (pack.hasAttribute('data-inline-offer-choice')) pack.closest('nuvel-inline-offer').buy();
    else pack.form?.requestSubmit();
    return true;
  };

  window.addEventListener(
    'click',
    (event) => {
      const more = event.target instanceof Element && event.target.closest('#more-payment-options-link, .shopify-payment-button__more-options');
      const inlineChoice = more && packChoice(more.closest('[data-nbf-stack]'));
      if (inlineChoice?.hasAttribute('data-inline-offer-choice')) {
        event.preventDefault();event.stopImmediatePropagation();inlineChoice.closest('nuvel-inline-offer').buy(true);return;
      }
      const button = event.target instanceof Element && event.target.closest('button[type="submit"], button:not([type])');
      if (button && button.form) buyPack(event, button.form);
    },
    true
  );

  window.addEventListener(
    'submit',
    (event) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement) || !form.id) return;
      if (buyPack(event, form)) return;
      const qty = offerQuantity(form);
      if (qty) syncQuantity(form, qty);
    },
    true
  );

  // PayPal (iframe de PayPal) solo sabe comprar la prenda suelta. Con un pack marcado, una capa encima
  // del botón añade el pack con sus tallas y lleva directamente al pago, donde PayPal sigue disponible.
  const packItems = (choice) => {
    const form = choice.form;
    const qty = Number(form?.elements.quantity?.value || 1);
    const group = choice.closest('[data-component-pack]');
    if (!group) return [{ id: Number(choice.value), quantity: qty }];
    const map = new Map();
    const fields=Array.from(group.querySelectorAll('select[data-bundle-variant]'));
    const sizes=[...new Set(fields.map(field=>field.selectedOptions[0].dataset.size.replace(/^XXL$/,'2XL')))];
    if(sizes.length!==1) throw new Error('Elige una talla para todo el bundle.');
    fields.forEach((select) => map.set(select.value, (map.get(select.value) || 0) + qty));
    return Array.from(map, ([id, quantity]) => ({ id: Number(id), quantity, properties:{'Talla del bundle':sizes[0]} }));
  };

  const ensureShield = (stack) => {
    const block = stack.querySelector('.accelerated-checkout-block');
    if (!block || block.querySelector('.nbf-paypal-shield')) return;
    const shield = document.createElement('button');
    shield.type = 'button';
    shield.className = 'nbf-paypal-shield';
    shield.setAttribute('aria-label', 'Pagar el pack con PayPal');
    shield.addEventListener('click', async () => {
      const choice = packChoice(stack);
      if (!choice || shield.disabled) return;
      if (choice.hasAttribute('data-inline-offer-choice')) {
        await choice.closest('nuvel-inline-offer').buy(true);
        return;
      }
      if (choice.hasAttribute('data-promotional')) {
        await choice.closest('nuvel-pack-action')?.buyPromotionalPack(true);
        return;
      }
      if (choice.hasAttribute('data-options') && choice.dataset.url) return location.assign(choice.dataset.url);
      shield.disabled = true;
      try {
        const response = await fetch('/cart/add.js', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ items: packItems(choice) }),
        });
        if (!response.ok) throw new Error('add');
        location.assign('/checkout');
      } catch {
        shield.disabled = false;
        const status = choice.form?.querySelector('[role="status"]');
        if (status) status.textContent = 'Comprueba las tallas y la disponibilidad del pack.';
      }
    });
    block.append(shield);
  };

  const markStack = (stack) => {
    if (!stack) return;
    ensureShield(stack);
    stack.classList.toggle('is-pack', Boolean(packChoice(stack)));
  };

  document.addEventListener('change', (event) => {
    const radio = event.target;
    if (!(radio instanceof HTMLInputElement) || radio.type !== 'radio') return;
    const stack = radio.closest('[data-nbf-stack]');
    const offer = radio.closest('[data-nbf-offer]');
    if (stack && radio.checked) {
      // Solo una opción marcada en toda la lista.
      const others = offer
        ? stack.querySelectorAll('nuvel-pack-action input[type="radio"]')
        : stack.querySelectorAll('[data-nbf-offer] input[type="radio"]');
      others.forEach((other) => (other.checked = false));
      markStack(stack);
    }
    if (offer) syncQuantity(document.getElementById(offer.dataset.form), Number(radio.value));
    else if (stack && radio.closest('nuvel-pack-action')) syncQuantity(stack.querySelector('form[data-type="add-to-cart-form"]'), 1);
  });
  document.querySelectorAll('[data-nbf-stack]').forEach((stack) => {
    markStack(stack);
    new MutationObserver(() => ensureShield(stack)).observe(stack, { childList: true, subtree: true });
  });

  const initOffers = () =>
    document.querySelectorAll('[data-nbf-offer]').forEach((offer) => {
      if (offer.dataset.ready) return;
      offer.dataset.ready = '1';
      const checked = offer.querySelector('input[type="radio"]:checked');
      if (root.dataset.nuvelBf === 'on' && checked) syncQuantity(document.getElementById(offer.dataset.form), Number(checked.value));
    });
  initOffers();

  document.addEventListener('nuvel-bf:end', () =>
    document.querySelectorAll('[data-nbf-offer]').forEach((offer) => syncQuantity(document.getElementById(offer.dataset.form), 1))
  );

  // Barra fija en móvil: aparece cuando el botón principal de compra sale de pantalla por arriba.
  document.querySelectorAll('[data-nbf-sticky]').forEach((bar) => {
    const form = document.getElementById(bar.dataset.form);
    const button = form && form.querySelector('[type="submit"]');
    if (!button || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(([entry]) => {
      bar.classList.toggle('is-visible', !entry.isIntersecting && entry.boundingClientRect.top < 0);
    }).observe(button);
    bar.querySelector('[data-nbf-buy]')?.addEventListener('click', () => {
      const offer = document.querySelector(`[data-nbf-offer][data-form="${form.id}"]`);
      const two = offer && offer.querySelector('input[value="2"]');
      if (two && !offer.hasAttribute('data-inline-options')) {
        two.checked = true;
        two.dispatchEvent(new Event('change', { bubbles: true }));
      }
      button.click();
    });
  });
})();
