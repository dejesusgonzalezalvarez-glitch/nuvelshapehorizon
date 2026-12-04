import { purchasePack } from './nuvel-promotional-pack.js?v=global-size-2';
import { bundlePrice } from './nuvel-bundle-pricing.js';
import { sharedSizes, variantsAtSize, normalizeSize, bundleSize } from './nuvel-bundle-sizes.js?v=global-size-2';
const palette = [
  ['Negro', '#1d1d1f', /\b(black|negro)\b/i],
  ['Beige', '#d9c7b0', /\b(skin(?:tone)?|beige|nude)\b/i],
  ['Marrón', '#7a5a43', /\b(brown|marrón)\b/i],
  ['Rosa', '#e8b4bc', /\b(pink|rosa)\b/i],
  ['Azul', '#87aaca', /\b(blue|azul)\b/i],
  ['Blanco', '#ffffff', /\b(white|blanco)\b/i],
  ['Gris', '#9a9a9a', /\b(gr[ae]y|gris)\b/i],
];
const sizeOrder = ['XXS','XS','S','M','L','XL','XXL','2XL','XXXL','3XL','4XL','5XL','6XL'];

class NuvelProductOptions extends HTMLElement {
  static serial = 0;
  instance = ++NuvelProductOptions.serial;
  connectedCallback() {
    this.observer = new MutationObserver(records => {
      if (records.some(r => !this.querySelector('[data-options-ui]')?.contains(r.target))) this.draw();
    });
    this.observer.observe(this, {subtree:true, childList:true, attributes:true, attributeFilter:['selected','disabled']});
    if (this.hasAttribute('data-bundle-unit')) {this.draw();queueMicrotask(()=>this.bundlePeers().forEach(peer=>peer.draw()));return;}
    this.mediaObserver = new MutationObserver(() => {
      cancelAnimationFrame(this.mediaFrame);
      this.mediaFrame = requestAnimationFrame(() => this.syncCutMedia());
    });
    const product = this.closest('product-component');
    if (product) this.mediaObserver.observe(product, {subtree:true, childList:true});
    window.addEventListener('resize', this.syncCutMediaOnResize);
    this.draw();
  }
  disconnectedCallback() {
    this.observer.disconnect();
    this.mediaObserver?.disconnect();
    this.cancelMediaReveal?.();
    cancelAnimationFrame(this.mediaFrame);
    window.removeEventListener('resize', this.syncCutMediaOnResize);
  }

  syncCutMediaOnResize = () => this.syncCutMedia();

  bundlePeers() {
    const scope=this.closest('.nv-bundle-choices');
    return scope ? Array.from(scope.querySelectorAll('nuvel-product-options')) : [this];
  }

  sizeGroups(peers) {
    return peers.map(peer=>{
      const source=peer.querySelector('select[data-bundle-variant]');
      const selected=source.selectedOptions[0];
      return Array.from(source.options).filter(option=>option.dataset.raw===selected.dataset.raw&&option.dataset.lot===selected.dataset.lot)
        .map(option=>({id:option.value,size:option.dataset.size,available:!option.disabled}));
    });
  }

  syncCutMedia(style, {scroll = false} = {}) {
    if (this.dataset.productHandle !== 'faja-moldeadora-invisible-nuvel') return;
    if (!style) {
      const raw = this.querySelector('select')?.selectedOptions[0]?.dataset.raw || '';
      style = /\bt back\b/i.test(raw) ? 'Tanga' : /\btriangle\b/i.test(raw) ? 'Braguita' : '';
    }
    if (!style) return;
    const gallery = this.closest('product-component')?.querySelector('media-gallery');
    if (!gallery) return;
    if (scroll) {
      gallery.style.scrollMarginTop = 'calc(var(--header-height, 80px) + 16px)';
      gallery.scrollIntoView({behavior:'instant', block:'start'});
    }
    const thong = new Set(['nuvel-tanga-negro-frente.png', 'nuvel-modelo-tanga-frente.png', 'nuvel-corte-tanga-negro.png', 'nuvel-modelo-corte-tanga-negro.png']);
    const front = style === 'Tanga' ? 'nuvel-tanga-negro-frente.png' : 'producto-frente.jpg';
    const fileFor = node => node.querySelector('img[data-nuvel-file]')?.dataset.nuvelFile;
    const grid = gallery.querySelector('.media-gallery__grid');
    if (grid) {
      for (const item of grid.children) {
        const file = fileFor(item);
        if (file) item.style.order = (thong.has(file) === (style === 'Tanga')) ? '0' : '1';
      }
    }
    const slideshow = gallery.querySelector('slideshow-component');
    const visibleSlideshow = slideshow && slideshow.getClientRects().length > 0;
    const layout = visibleSlideshow ? 'carousel' : 'grid';
    const changed = gallery.dataset.nuvelCut !== style || gallery.dataset.nuvelCutLayout !== layout;
    gallery.dataset.nuvelCut = style;
    gallery.dataset.nuvelCutLayout = layout;
    if (visibleSlideshow && (changed || scroll)) {
      const slides = Array.from(slideshow.querySelectorAll('slideshow-slide'));
      const index = slides.findIndex(slide => fileFor(slide) === front);
      if (index >= 0) {
        this.cancelMediaReveal?.();
        const align = () => {
          if (!slideshow.isConnected || gallery.dataset.nuvelCut !== style) return;
          const scroller = slideshow.querySelector('slideshow-slides');
          const slide = slides[index];
          if (!scroller || !slide) return;
          const offset = slide.getBoundingClientRect().left - scroller.getBoundingClientRect().left;
          if (Math.abs(offset) > 1) scroller.scrollTo({left:scroller.scrollLeft + offset, behavior:'instant'});
        };
        const cancel = () => {
          clearTimeout(timer);
          gallery.removeEventListener('pointerdown', cancel);
        };
        const timer = setTimeout(() => { align(); cancel(); }, 600);
        this.cancelMediaReveal = cancel;
        gallery.addEventListener('pointerdown', cancel, {once:true});
        if (typeof slideshow.select === 'function') slideshow.select(index, undefined, {animate:scroll});
        else customElements.whenDefined('slideshow-component').then(() => {
          if (this.isConnected) slideshow.select(index, undefined, {animate:scroll});
        });
      }
    }
  }

  draw() {
    const select = this.querySelector('select');
    const ui = this.querySelector('[data-options-ui]');
    if (!select || !ui) return;
    const items = Array.from(select.options, option => {
      const raw = option.dataset.raw;
      const color = palette.find(entry => entry[2].test(raw));
      const lot = raw.match(/\b(\d+)\s*(?:sujetador(?:es)?|pcs?)\b/i);
      const style = /\bt back\b/i.test(raw) ? 'Tanga' : /\btriangle\b/i.test(raw) ? 'Braguita' : '';
      return {option, color:color?.[0] || raw, hex:color?.[1], style, size:option.dataset.size, lot:option.dataset.lot || lot?.[1] || '1'};
    });
    const peers=this.hasAttribute('data-bundle-unit') ? this.bundlePeers() : [this];
    const shared=peers.length>1;
    if(shared) {
      const common=sharedSizes(this.sizeGroups(peers));
      const firstSize=normalizeSize(peers[0].querySelector('select[data-bundle-variant]').selectedOptions[0]?.dataset.size);
      const size=common.includes(firstSize)?firstSize:common[0];
      if(size) variantsAtSize(this.sizeGroups(peers),size).forEach((id,index)=>{peers[index].querySelector('select[data-bundle-variant]').value=id;});
    }
    const current = items.find(item => item.option.selected) || items[0];
    if (!current) return;
    const productPeers=peers.filter(peer=>peer.dataset.productHandle===this.dataset.productHandle);
    const unit=this.closest('.nv-bundle-unit');
    if(unit) unit.hidden=productPeers[0]!==this;
    const focusKey = ui.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    ui.replaceChildren();
    this.querySelector('[data-fallback]').hidden = true;
    const group = (label, values, selected, match, colorGroup=false) => {
      if (this.hasAttribute('data-bundle-unit')) {
        if (label==='Talla' && peers[0]!==this) return;
        const common=sharedSizes(this.sizeGroups(peers));
        if (label==='Talla') {values=['S','M','L','XL','2XL'];selected=normalizeSize(selected);}
        const wrap = document.createElement('label');
        wrap.className = 'nv-bundle-axis';
        const name = document.createElement('span'); name.textContent = label==='Talla' && shared ? 'Talla para todo el bundle' : label;
        const field = document.createElement('select'); field.setAttribute('aria-label',label);
        for (const value of values) {
          const option = document.createElement('option'); option.value=value;option.textContent=value;option.selected=value===selected;
          option.disabled=label==='Talla' ? !common.includes(value) : !items.some(item=>match(item,value)&&!item.option.disabled&&(!shared||normalizeSize(item.size)===normalizeSize(current.size)));field.append(option);
        }
        field.addEventListener('change',event=>{
          event.stopPropagation();
          if (label==='Talla') {
            const ids=variantsAtSize(this.sizeGroups(peers),field.value);
            peers.forEach((peer,index)=>{peer.querySelector('select[data-bundle-variant]').value=ids[index];});
            peers.forEach(peer=>peer.draw());
            select.dispatchEvent(new Event('change',{bubbles:true}));return;
          }
          const candidates=items.filter(item=>match(item,field.value)&&!item.option.disabled&&(!shared||item.size===current.size));
          const next=candidates.find(item=>item.size===current.size&&item.style===current.style)
            || candidates.find(item=>item.size===current.size)||candidates[0];
          if(!next)return;
          productPeers.forEach(peer=>{peer.querySelector('select[data-bundle-variant]').value=next.option.value;});
          select.dispatchEvent(new Event('change',{bubbles:true}));peers.forEach(peer=>peer.draw());
          if(next.style!==current.style)this.syncCutMedia(next.style);
        });
        wrap.append(name,field);ui.append(wrap);return;
      }
      const box = document.createElement('div');
      box.className = 'nv-group';
      box.setAttribute('role','radiogroup');
      box.setAttribute('aria-label',label);
      const heading = document.createElement('div');
      heading.className = 'nv-heading';
      heading.textContent = label;
      if ((label === 'Talla' && current.color && !this.hasAttribute('data-hide-color')) || colorGroup) {
        const color = document.createElement('span');
        color.textContent = colorGroup ? current.color : 'Color: ' + current.color;
        heading.append(color);
      }
      box.append(heading);
      for (const value of values) {
        const candidates = items.filter(item => match(item,value) && !item.option.disabled);
        const next = candidates.find(item => item.size === current.size && item.color === current.color && item.style === current.style)
          || candidates.find(item => item.size === current.size && item.style === current.style)
          || candidates.find(item => item.size === current.size && item.color === current.color)
          || candidates.find(item => item.size === current.size) || candidates[0];
        const wrap = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = 'nuvel-' + this.instance + '-' + label;
        input.checked = value === selected;
        input.disabled = !next;
        input.dataset.key = label + '/' + value;
        input.setAttribute('aria-label',value);
        wrap.title = value;
        const face = document.createElement('span');
        face.className = 'nv-chip';
        const hex = colorGroup && items.find(item => item.color === value)?.hex;
        if (hex) { face.className = 'nv-swatch'; face.style.backgroundColor = hex; }
        else face.textContent = value;
        input.addEventListener('change', event => {
          event.stopPropagation();
          select.value = next.option.value;
          select.dispatchEvent(new Event('change',{bubbles:true}));
          this.draw();
          if (next.style !== current.style) this.syncCutMedia(next.style, {scroll:true});
        });
        wrap.append(input,face);
        box.append(wrap);
      }
      ui.append(box);
    };
    const lots = [...new Set(items.map(item => item.lot))];
    if (lots.length > 1) group('Unidades',lots,current.lot,(item,v) => item.lot === v);
    const subset = items.filter(item => item.lot === current.lot);
    const colors = [...new Set(subset.map(item => item.color))]
      .sort((a,b) => Number(b === 'Negro') - Number(a === 'Negro'));
    if (colors.length > 1) group('Color',colors,current.color,(item,v) => item.lot === current.lot && item.color === v,true);
    const colorItems = subset.filter(item => item.color === current.color);
    const styles = [...new Set(colorItems.map(item => item.style))].filter(Boolean);
    if (styles.length) group('Corte',styles,current.style,(item,v) => item.lot === current.lot && item.color === current.color && item.style === v);
    const sizes = [...new Set(colorItems.filter(item => item.style === current.style).map(item => item.size))].sort((a,b) => (sizeOrder.includes(a)?sizeOrder.indexOf(a):99)-(sizeOrder.includes(b)?sizeOrder.indexOf(b):99));
    group('Talla',sizes,current.size,(item,v) => item.lot === current.lot && item.color === current.color && item.style === current.style && item.size === v);
    if (focusKey) Array.from(ui.querySelectorAll('input')).find(el => el.dataset.key === focusKey)?.focus({preventScroll:true});
    if (!this.hasAttribute('data-bundle-unit')) this.syncCutMedia(current.style);
  }
}
if (!customElements.get('nuvel-product-options')) customElements.define('nuvel-product-options', NuvelProductOptions);

class NuvelPackAction extends HTMLElement {
  connectedCallback() {
    this.addEventListener('change', this.refresh);
    this.addEventListener('submit', this.submit);
    this.refresh();
  }
  disconnectedCallback() {
    this.removeEventListener('change', this.refresh);
    this.removeEventListener('submit', this.submit);
  }
  refresh = () => {
    const choice = this.querySelector('input[type=radio]:checked');
    if (!choice) return;
    const promo = choice.closest('[data-promo-pack]');
    if (promo) {
      const separate = Array.from(promo.querySelectorAll('select[data-bundle-variant]')).reduce((sum,select)=>sum+Number(select.selectedOptions[0].dataset.price),0);
      const quote = bundlePrice(Number(promo.dataset.price),separate);
      const money = new Intl.NumberFormat('es-ES',{style:'currency',currency:this.querySelector('form').dataset.currency || 'EUR'});
      promo.querySelector('.nv-save').textContent = 'Ahorras ' + money.format(quote.saving / 100);
    }
    const group = choice.closest('[data-component-pack]');
    if (group) {
      const cents = Array.from(group.querySelectorAll('select[data-bundle-variant]')).reduce((sum,s) => sum + Number(s.selectedOptions[0].dataset.price),0);
      const money = new Intl.NumberFormat('es-ES',{style:'currency',currency:this.querySelector('form').dataset.currency || 'EUR'});
      choice.dataset.price = money.format(cents / 100);
      group.querySelector('[data-unit]').textContent = choice.dataset.price;
    }
    const needsOptions = choice.hasAttribute('data-options');
    this.querySelector('label:has([name=quantity])').hidden = needsOptions || Boolean(promo);
    this.querySelector('button[type=submit]').textContent =
      (needsOptions ? 'Elegir opciones' : 'Añadir al carrito') + ' · ' + choice.dataset.price;
  };
  buyPromotionalPack = async (checkout = false) => {
    const choice = this.querySelector('input[type=radio]:checked');
    const group = choice?.closest('[data-promo-pack]');
    if (!group || this.buying) return;
    this.buying = true;
    const form = this.querySelector('form');
    const status = form.querySelector('[role=status]');
    status.textContent = 'Comprobando el precio y añadiendo tu pack…';
    try {
      const quantities = new Map();
      const fields=Array.from(group.querySelectorAll('select[data-bundle-variant]'));
      const size=bundleSize(fields.map(field=>field.selectedOptions[0].dataset.size));
      for (const select of fields) quantities.set(select.value,(quantities.get(select.value)||0)+1);
      await purchasePack({items:Array.from(quantities,([id,quantity])=>({id:Number(id),quantity,properties:{'Talla del bundle':size}})),expected:Number(group.dataset.price),code:group.dataset.code,label:group.dataset.label});
      location.assign(checkout ? (window.Shopify?.routes?.root || '/') + 'checkout' : form.dataset.cart);
    } catch (error) {status.textContent=error.message;this.buying=false;}
  };
  submit = async event => {
    const choice = this.querySelector('input[type=radio]:checked');
    if (choice?.hasAttribute('data-promotional')) {
      event.preventDefault();
      await this.buyPromotionalPack();
      return;
    }
    if (choice?.hasAttribute('data-component')) {
      event.preventDefault();
      const form = this.querySelector('form');
      const button = form.querySelector('button[type=submit]');
      if (button.disabled) return;
      button.disabled = true;
      const quantities = new Map();
      const fields=Array.from(choice.closest('[data-component-pack]').querySelectorAll('select[data-bundle-variant]'));
      for (const field of fields) {
        quantities.set(field.value,(quantities.get(field.value)||0)+Number(form.elements.quantity.value));
      }
      try {
        const size=bundleSize(fields.map(field=>field.selectedOptions[0].dataset.size));
        const response = await fetch(form.action+'.js',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({items:Array.from(quantities,([id,quantity])=>({id,quantity,properties:{'Talla del bundle':size}}))})});
        if (!response.ok) throw Error('Comprueba las tallas y la disponibilidad del pack.');
        location.assign(form.dataset.cart);
      } catch (error) {form.querySelector('[role=status]').textContent=error.message; button.disabled=false;}
      return;
    }
    if (choice?.hasAttribute('data-options')) {
      event.preventDefault();
      location.assign(choice.dataset.url);
    }
  };
}
if (!customElements.get('nuvel-pack-action')) customElements.define('nuvel-pack-action', NuvelPackAction);
