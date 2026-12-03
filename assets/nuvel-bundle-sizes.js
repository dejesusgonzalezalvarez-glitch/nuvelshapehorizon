export function sharedSizes(groups) {
  if (!groups.length) return [];
  return [...new Set(groups[0].filter(v=>v.available).map(v=>v.size))]
    .filter(size=>groups.every(group=>group.some(v=>v.size===size&&v.available)));
}

export function variantsAtSize(groups, size) {
  return groups.map(group=>{
    const variant=group.find(v=>v.size===size&&v.available);
    if (!variant) throw new Error('Elige una talla disponible para todas las unidades.');
    return variant.id;
  });
}
