import test from 'node:test';
import assert from 'node:assert/strict';
import { sharedSizes, variantsAtSize } from '../assets/nuvel-bundle-sizes.js';
const groups = [
  [{id:'11',size:'S',available:true},{id:'12',size:'M',available:true}],
  [{id:'21',size:'S',available:false},{id:'22',size:'M',available:true}],
];
test('offers only sizes available for every garment of the same product',()=>assert.deepEqual(sharedSizes(groups),['M']));
test('one size selection resolves every unit without changing its colour or cut',()=>assert.deepEqual(variantsAtSize(groups,'M'),['12','22']));
test('refuses a shared size when one garment is unavailable',()=>assert.throws(()=>variantsAtSize(groups,'S')));
