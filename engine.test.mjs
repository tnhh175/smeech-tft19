import {test} from 'node:test';
import assert from 'node:assert/strict';
import {units,seeds,builds,slots,size,totals,active,solve,diff} from './engine.mjs';
test('94 champs, valid keys and hex placement',()=>{
 assert.equal(Object.keys(units).length,94);
 for(const b of Object.values(builds)){
  assert.equal(size(b.ids),9);
  assert.equal(new Set(Object.values(b.layout)).size,9);
  assert(b.ids.every(id=>units[id]&&Number.isInteger(b.layout[id])));
 }
 assert.equal(slots('baron-nashor'),2);
});
for(const p of Object.values(seeds)) test(p.label,()=>{
 const {solutions}=solve({board:p.ids,bench:p.bench,stars:p.stars,availableOnly:true});
 assert(solutions.length);
 assert.deepEqual(solutions[0].add,[p.bench[0]]);
 assert.equal(solutions[0].out.length,0);
 assert.equal(solutions[0].enabled.length,9);
});
test('Ahri pivot: use Neeko temporarily, then replace Lucian and Neeko',()=>{
 const p=seeds.ahri8;
 const from=[...p.ids,'neeko'];
 assert.deepEqual(diff(from,builds.ap.ids),{out:['lucian','neeko'],add:['viego','smeech']});
});
test('K/DA star weighting; unique and Collab ignored',()=>{
 assert(!active(totals(['ahri','leona'])).includes('k-da'));
 assert(active(totals(['ahri','leona'],{leona:2})).includes('k-da'));
 assert(!active(totals(['garen','sona','baron-nashor'])).length);
});
test('emblem activates valid traits but not a natural duplicate',()=>{
 assert(active(totals(['ahri','mel'],{}, {mel:'choreographer'})).includes('choreographer'));
 assert(!active(totals(['ahri','mel'],{}, {ahri:'choreographer'})).includes('choreographer'));
});
test('one real swap honors pins, exclusions, price, unlocks and bench',()=>{
 const p=seeds.cheap;
 const out=solve({board:[...p.ids,'taric'],bench:['camille'],pins:['kayn'],stars:p.stars,availableOnly:true,cap:2});
 assert.deepEqual(out.solutions[0].out,['taric']);
 assert.deepEqual(out.solutions[0].add,['camille']);
 const none=solve({board:[...p.ids,'taric'],bench:['camille'],excluded:['camille'],pins:['kayn'],stars:p.stars,availableOnly:true,cap:2});
 assert.equal(none.solutions.length,0);
});
test('full roster solution excludes Smeech before unlocking',()=>{
 const p=seeds.ahri8;
 const results=solve({board:p.ids,bench:p.bench,stars:p.stars});
 assert(results.solutions.every(r=>!r.ids.includes('smeech')&&r.enabled.length>=9&&size(r.ids)<=9));
});
