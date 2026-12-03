import test from 'node:test';
import assert from 'node:assert/strict';
import { bundleItems } from '../assets/nuvel-inline-offer.js';
test('keeps different variants for the two garments',()=>assert.deepEqual(bundleItems(['101','202']),[{id:101,quantity:1},{id:202,quantity:1}]));
test('combines matching variants without losing a garment',()=>assert.deepEqual(bundleItems(['101','101','202']),[{id:101,quantity:2},{id:202,quantity:1}]));
test('refuses an empty or invalid choice instead of buying the wrong variant',()=>{for(const values of [[],[''],['101','on'],['-1']])assert.throws(()=>bundleItems(values));});
