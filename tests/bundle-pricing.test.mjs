import test from 'node:test';
import assert from 'node:assert/strict';
import { bundlePrice } from '../assets/nuvel-bundle-pricing.js';

test('savings match native bundle prices in integer cents', () => {
  assert.deepEqual(bundlePrice(7980,11970),{price:7980,separate:11970,saving:3990});
  assert.deepEqual(bundlePrice(8490,9970),{price:8490,separate:9970,saving:1480});
  assert.deepEqual(bundlePrice(11990,15960),{price:11990,separate:15960,saving:3970});
});
test('never advertises negative savings or trusts invalid money', () => {
  assert.equal(bundlePrice(13000,11970).saving,0);
  for (const invalid of [NaN,Infinity,-1,79.8,'7980']) assert.throws(()=>bundlePrice(invalid,11970));
});
