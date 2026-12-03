import test from 'node:test';
import assert from 'node:assert/strict';
import { createBuyReminder } from '../assets/nuvel-buy-reminder.js';
function setup(overrides={}) {
 let callback, returns=0, count=0;
 const reminder=createBuyReminder({delay:5000,readCount:()=>count,writeCount:n=>count=n,
 setTimer:fn=>(callback=fn,1),clearTimer:()=>callback=null,canReturn:()=>true,onReturn:()=>returns++,...overrides});
 return {reminder,tick:()=>callback?.(),returns:()=>returns,count:()=>count};
}
test('returns once after leaving the buy area, never in a loop',()=>{const x=setup();x.reminder.enter();x.reminder.leave();x.tick();x.reminder.enter();x.reminder.leave();x.tick();assert.equal(x.returns(),1);assert.equal(x.count(),1);});
test('interaction cancels this departure and does not rearm while reading',()=>{const x=setup();x.reminder.enter();x.reminder.leave();x.reminder.cancel();x.reminder.leave();x.tick();assert.equal(x.returns(),0);});
test('does not move on restored scroll or while cart/form is active',()=>{const x=setup();x.reminder.leave();x.tick();assert.equal(x.returns(),0);const y=setup({canReturn:()=>false});y.reminder.enter();y.reminder.leave();y.tick();assert.equal(y.returns(),0);});
test('respects a count already stored for this visit',()=>{const x=setup({readCount:()=>1});x.reminder.enter();x.reminder.leave();x.tick();assert.equal(x.returns(),0);});
