// Display the native Shopify bundle price; discounts are never simulated here.
export function bundlePrice(price, separate) {
  if (![price, separate].every(value => Number.isSafeInteger(value) && value >= 0)) {
    throw new RangeError('Los importes deben ser céntimos válidos.');
  }
  return { price, separate, saving: Math.max(0, separate - price) };
}
