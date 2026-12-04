import { bundleSize } from './nuvel-bundle-sizes.js?v=global-size-2';

export function bundleItems(values) {
  if (!values.length) throw new Error('Elige las opciones de cada prenda.');
  const counts = new Map();
  for (const value of values) {
    const id = Number(value);
    if (!Number.isSafeInteger(id) || id <= 0) throw new Error('Elige una variante disponible.');
    counts.set(id,(counts.get(id)||0)+1);
  }
  return Array.from(counts,([id,quantity])=>({id,quantity}));
}

if (typeof HTMLElement !== 'undefined') {
  class NuvelInlineOffer extends HTMLElement {
    connectedCallback() {
      this.dataset.ready = 'true';
      this.addEventListener('change',this.update);
      this.update();
    }
    disconnectedCallback() { this.removeEventListener('change',this.update); }
    update = () => {
      const card = this.querySelector('[data-inline-offer-choice]:checked')?.closest('.nbf-offer__card');
      if (!card) return;
      const stack = this.closest('[data-nbf-stack]');
      const price = card.querySelector('.nbf-offer__price')?.textContent.trim();
      const title = card.querySelector('.nbf-offer__name')?.textContent.trim();
      const bar = stack?.querySelector('[data-nbf-buy]');
      if (bar) bar.textContent = 'Comprar ' + title + ' · ' + price?.split(' ')[0];
    };
    buy = async (checkout = false) => {
      if (this.buying) return;
      const card = this.querySelector('[data-inline-offer-choice]:checked')?.closest('.nbf-offer__card');
      if (!card) return;
      this.buying = true;
      const status = this.querySelector('[role=status]');
      status.textContent = 'Añadiendo las prendas seleccionadas…';
      try {
        const selects = Array.from(card.querySelectorAll('select[data-bundle-variant]'));
        if (selects.some(select=>!select.selectedOptions[0] || select.selectedOptions[0].disabled)) throw new Error('Elige una variante disponible para cada prenda.');
        const size=bundleSize(selects.map(select=>select.selectedOptions[0].dataset.size));
        const items = bundleItems(selects.map(select=>select.value)).map(item=>({...item,properties:{'Talla del bundle':size}}));
        const root = window.Shopify?.routes?.root || '/';
        const response = await fetch(root+'cart/add.js',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({items})});
        if (!response.ok) {
          const error = await response.json().catch(()=>({}));
          throw new Error(error.description || 'Comprueba las tallas y la disponibilidad.');
        }
        location.assign(root+(checkout?'checkout':'cart'));
      } catch (error) {status.textContent=error.message;this.buying=false;}
    };
  }
  if (!customElements.get('nuvel-inline-offer')) customElements.define('nuvel-inline-offer',NuvelInlineOffer);
}
