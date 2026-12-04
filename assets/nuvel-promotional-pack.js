// Shopify remains the source of truth for prices, eligibility and inventory.
export async function purchasePack({fetch: request = globalThis.fetch, items, expected, code, label,
  root = globalThis.Shopify?.routes?.root || '/', packId = globalThis.crypto.randomUUID()}) {
  const api = async (path, body) => {
    const response = await request(root + path, body === undefined ? undefined : {
      method:'POST', headers:{'Content-Type':'application/json',Accept:'application/json'}, body:JSON.stringify(body)
    });
    if (!response.ok) throw new Error('No se pudo añadir el pack. Comprueba las tallas y la disponibilidad.');
    return response.json();
  };
  const previous = await api('cart.js');
  if (previous.items.some(item=>item.properties?._nuvel_pack_id)) {
    throw new Error('Solo se puede usar un pack promocional por pedido. Revisa el pack que ya tienes en el carrito.');
  }
  const previousCodes = (previous.discount_codes || []).filter(d=>d.applicable).map(d=>d.code);
  let added = false;
  try {
    // Each component keeps its original variant ID, stock and fulfilment connection.
    added = true;
    await api('cart/add.js',{items:items.map(item=>({...item,properties:{...item.properties,Pack:label,_nuvel_pack_id:packId}}))});
    const cart = await api('cart/update.js',{discount:[...new Set([...previousCodes,code])].join(',')});
    const lines = cart.items.filter(item=>item.properties?._nuvel_pack_id === packId);
    const actual = lines.reduce((sum,item)=>sum+item.final_line_price,0);
    const units = lines.reduce((sum,item)=>sum+item.quantity,0);
    if (actual !== expected || units !== items.reduce((sum,item)=>sum+item.quantity,0)) {
      throw new Error('El descuento del pack no se ha podido aplicar. No se ha añadido el pack; tu carrito anterior se conserva.');
    }
    return cart;
  } catch (error) {
    if (added) {
      try {
        const cart = await api('cart.js');
        const updates = Object.fromEntries(cart.items.filter(item=>item.properties?._nuvel_pack_id === packId).map(item=>[item.key,0]));
        await api('cart/update.js',{updates,discount:previousCodes.join(',')});
      } catch {
        throw new Error('No se pudo confirmar el pack. Revisa el carrito antes de volver a intentarlo.');
      }
    }
    throw error;
  }
}
