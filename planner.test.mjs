import {test} from 'node:test';
import assert from 'node:assert/strict';
import {seeds,units,size,active,totals} from './engine.mjs';
import {search,stats,role,encodeLineup,parseLineup} from './planner-core.mjs';
import {pivotHref,readPivot} from './pivot-link.mjs';
test('Smeech default from empty returns twelve complete legal boards',()=>{
 const x=search();
 assert.equal(x.results.length,12);
 for(const row of x.results){
  assert.equal(size(row.board),9);assert(!row.board.includes('smeech'));assert(row.traits.length>=9);
  assert(row.board.filter(x=>role(x)==='T').length>=3);
  assert(row.board.filter(x=>role(x)==='D').length>=3);
 }
});
test('Ahri pivot still adds Neeko and opens Smeech',()=>{
 const p=seeds.ahri8;
 const r=search({base:p.ids,pins:p.ids,known:p.bench,owned:true,stars:Object.fromEntries([...p.ids,...p.bench].map(id=>[id,p.stars[id]||1]))}).results[0];
 assert.deepEqual(r.add,['neeko']);
});
test('Jazz, cost bands, tank and required / excluded apply together',()=>{
 const r=search({mode:'jazz',jazz:3,level:8,minTraits:5,bounds:{3:[1,3],4:[1,2],5:[0,1]},carry:['mel'],excluded:['smeech'],emblems:['jazz']});
 assert(r.results.length);
 for(const row of r.results){
  assert(row.board.includes('mel'));assert(!row.board.includes('smeech'));
  assert(row.counts.jazz>=3);assert.equal(Object.values(row.assigned)[0],'jazz');
  for(const [cost,min,max] of [[3,1,3],[4,1,2],[5,0,1]]){
   const n=row.board.filter(id=>Math.min(5,units[id][1])===cost).length;assert(n>=min&&n<=max);
  }
 }
});
test('Collab counts only in its mode and uses the supplied champions',()=>{
 const collab=['kayn','sett','neeko','leona','ziggs'];
 const r=search({mode:'collab',level:8,minTraits:5,collab});
 assert(r.results.length);
 for(const row of r.results){assert(row.collab>=3);assert(row.traits.includes('collab'))}
 assert(!stats(r.results[0].board,{mode:'smeech',collab}).a.includes('collab'));
});
test('Three emblems have distinct non-native holders; K/DA uses star totals',()=>{
 const who=['ahri','mel','k-sante','neeko','leona'];
 const r=stats(who,{emblems:['jazz','arcanist','k-da'],kda:2});
 assert.equal(r.emblemCount,3);assert.equal(r.t['k-da'],8);
 for(const [id,key] of Object.entries(r.emblems)) assert(!units[id][2].includes(key));
});
test('Import names and Riot code with verified independent example',()=>{
 const ids=['ahri','leona','k-sante'];
 assert.deepEqual(parseLineup("Ahri,Leona,K’Sante").ids,ids);
 assert.deepEqual(parseLineup(encodeLineup(ids)).ids,ids);
 const example='023f63fa40242043543743f442447000TFTSet19';
 assert.equal(encodeLineup(parseLineup(example).ids), example);
 assert.match(parseLineup(encodeLineup(ids).replace('19','18')).error,/mùa 18/);
 assert.match(parseLineup('020000000TFTSet19').error,/Team Planner/);
 for(const id of Object.keys(units))assert.deepEqual(parseLineup(encodeLineup([id])).ids,[id]);
});

test('Pivot link preserves the ninth trait from Leona’s second star',()=>{
 const board=['lulu','leona','galio','k-sante','garen','swain','mel','lucian','neeko'];
 const r=search({pins:board,level:9,kda:1,stars:{leona:2},tank:0,dame:0}).results[0];
 assert.equal(r.traits.length,9);
 const link=new URL(pivotHref(r.board,9,{leona:2},r.assigned),'https://example.com/');
 const route=readPivot(link.search);
 assert.deepEqual(route.board,r.board);
 assert.deepEqual(route.stars,{leona:2});
 assert.deepEqual(active(totals(route.board,route.stars,route.emblems)),r.traits);
 const old=readPivot('?board='+board.join(','));
 assert.equal(active(totals(old.board,old.stars,old.emblems)).length,8);
});

test('Pivot link preserves each assigned emblem, effective stars and the selected level',()=>{
 const board=['ahri','mel','k-sante','neeko','leona'];
 const r=stats(board,{emblems:['jazz','arcanist','k-da'],kda:2,stars:{leona:3}});
 const stars=Object.fromEntries(board.map(id=>[id,id==='leona'?3:2]));
 const link=new URL(pivotHref(board,7,stars,r.emblems),'https://example.com/');
 const route=readPivot(link.search);
 assert.deepEqual(route,{board,level:7,stars,emblems:r.emblems});
 assert.deepEqual(totals(route.board,route.stars,route.emblems),r.t);
 assert.notDeepEqual(totals(route.board,route.stars),r.t);
 assert.deepEqual(parseLineup(encodeLineup(board)).ids,board);
});

test('Pivot link validates board, star levels, emblem eligibility and capacity',()=>{
 const route=readPivot('?board=ahri,leona,leona,swain,galio,garen,__proto__&level=4&star=leona:9&star=ahri:3&star=mel:2&emblem=ahri:k-da&emblem=leona:jazz&emblem=swain:k-da&emblem=garen:arcanist&emblem=galio:rock');
 assert.deepEqual(route,{board:['ahri','leona','swain','galio','garen'],level:9,stars:{ahri:3},emblems:{leona:'jazz',swain:'k-da',garen:'arcanist'}});
 assert.equal(readPivot('?board=akali-k-da,akali-true-damage'),null);
 assert.equal(readPivot('?board=__proto__'),null);
});
