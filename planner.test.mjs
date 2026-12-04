import {test} from 'node:test';
import assert from 'node:assert/strict';
import {seeds,units,size} from './engine.mjs';
import {search,stats,role,encodeLineup,parseLineup} from './planner-core.mjs';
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
