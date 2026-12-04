export const normalizeSize = size => String(size || '').trim().toUpperCase().replace(/^XXL$/,'2XL');

export function sharedSizes(groups) {
  if (!groups.length) return [];
  return [...new Set(groups[0].filter(v=>v.available).map(v=>normalizeSize(v.size)))]
    .filter(size=>groups.every(group=>group.some(v=>normalizeSize(v.size)===size&&v.available)));
}

export function variantsAtSize(groups, size) {
  return groups.map(group=>{
    const variant=group.find(v=>normalizeSize(v.size)===normalizeSize(size)&&v.available);
    if (!variant) throw new Error('Elige una talla disponible para todas las unidades.');
    return variant.id;
  });
}

export function bundleSize(sizes) {
  const values=[...new Set(sizes.map(normalizeSize))];
  if(values.length!==1||!values[0]) throw new Error('Selecciona una única talla disponible para todo el bundle.');
  return values[0];
}
