import test from 'node:test';
import assert from 'node:assert/strict';
import { purchasePack } from '../assets/nuvel-promotional-pack.js';
function mockShop({price=7980,existingPack=false}={}) {
 const requests=[];const old={key:'old',properties:existingPack?{_nuvel_pack_id:'previous'}:{},quantity:1,final_line_price:3990};
 let cart={items:[old],discount_codes:[]};
 const fetch=async(url,options)=>{const body=options?JSON.parse(options.body):{};requests.push([url,body]);
  if(url.endsWith('cart/add.js')){cart.items.push({key:'new',quantity:body.items.reduce((n,i)=>n+i.quantity,0),properties:body.items[0].properties,final_line_price:price});return{ok:true,json:async()=>({items:[]})};}
  if(body.updates?.new===0)cart.items=cart.items.filter(i=>i.key!=='new');
  if('discount'in body)cart.discount_codes=body.discount?[{code:body.discount,applicable:true}]:[];
  return{ok:true,json:async()=>structuredClone(cart)};};
 return{fetch,requests,getCart:()=>cart};
}
test('adds all four garments at the quoted price and preserves the pre-existing cart',async()=>{const m=mockShop();await purchasePack({fetch:m.fetch,items:[{id:123,quantity:4}],expected:7980,code:'NUVEL3FAJAS',label:'3 fajas + 1 faja gratis',packId:'test'});assert.equal(m.getCart().items[0].key,'old');assert.equal(m.getCart().items[1].quantity,4);assert.equal(m.getCart().items[1].properties.Pack,'3 fajas + 1 faja gratis');assert.equal(m.getCart().items[1].final_line_price,7980);});
test('rolls back only the new pack if Shopify does not honour the quote',async()=>{const m=mockShop({price:11970});await assert.rejects(()=>purchasePack({fetch:m.fetch,items:[{id:123,quantity:3}],expected:7980,code:'NUVEL3',label:'3 fajas',packId:'test'}));assert.deepEqual(m.getCart().items.map(i=>i.key),['old']);assert.deepEqual(m.getCart().discount_codes,[]);});
test('does not add a second promotional pack',async()=>{const m=mockShop({existingPack:true});await assert.rejects(()=>purchasePack({fetch:m.fetch,items:[{id:123,quantity:3}],expected:7980,code:'NUVEL3',label:'3 fajas'}));assert.equal(m.requests.length,1);});
