import {units,traits,possibleEmblems,seeds,slots,size,totals,active,diff} from './engine.mjs';
import codes from './team-ids.mjs';
const decode=Object.fromEntries(Object.entries(codes).map(([id,n])=>[n,id]));
export const limits=[3,4,5];
export const role=id=>/Tank/.test(units[id][3])?'T':/Fighter/.test(units[id][3])?'F':'D';
export const group=id=>Math.min(5,units[id][1]);
const cmp=(a,b)=>b.rank-a.rank;
export function stats(ids,{stars={},kda=2,emblems=[],collab=[],mode='smeech',jazz=0}={}){
 const ss=Object.fromEntries(ids.map(id=>[id,stars[id]??kda]));
 const desired=emblems.filter(e=>possibleEmblems.includes(e)).slice(0,3);
 const plans=desired.map(e=>({e,c:ids.filter(id=>!units[id][2].includes(e)).sort((a,b)=>e==='k-da'?ss[b]-ss[a]:0)})).sort((a,b)=>(b.e==='k-da')-(a.e==='k-da')||a.c.length-b.c.length);
 const carries={};
 let best=null;
 function finish(n){
  const t=totals(ids,ss,carries);const ct=ids.filter(id=>collab.includes(id)).length;
  const a=active(t);if(mode==='collab'&&ct>=3)a.push('collab');
  const val=n*1000+(jazz&&t.jazz>=jazz?100:0)+a.length*10+Math.min(2,(t['k-da']||0)/3);
  if(!best||val>best.val)best={t,a,ct,val,emblems:{...carries},emblemCount:n};
 }
 function assign(i,n){
  if(i===plans.length){finish(n);return;}
  // For non-K/DA holders, eligibility is all that matters. Backtrack only if a holder conflicts.
  const {e,c}=plans[i];
  for(const id of c)if(!carries[id]){
   carries[id]=e;assign(i+1,n+1);delete carries[id];
   if(best.emblemCount===desired.length)return;
  }
  if(!best||best.emblemCount<desired.length)assign(i+1,n);
 }
 if(plans.length) assign(0,0);else finish(0);
 return best;
}
export function search(input={}){
 const {mode='smeech',level=9,minTraits=9,tank=3,dame=3,kda=2,availability='all',
   bounds={},pins=[],carry=[],excluded=[],base=[],known=[],owned=false,emblems=[],collab=[],collabMin=3,stars={},jazz=0}=input;
 const goal=mode==='smeech'?Math.max(9,level):level;
 const force=[...new Set([...pins,...carry])].filter(id=>units[id]);
 const minimum=mode==='smeech'?Math.max(9,minTraits):minTraits;
 const forceJazz=Math.max(jazz,mode==='jazz'?2:0);
 const forceCollab=mode==='collab'?collabMin:0;
 const have=new Set([...base,...known,...force]);
 const allowed=id=>units[id]&&!(mode==='smeech'&&id==='smeech')&&!excluded.includes(id)&&(!owned||have.has(id))&&(availability==='all'||(availability==='open'?!units[id][4]:units[id][4]||force.includes(id)));
 const pool=Object.keys(units).filter(allowed);
 if(force.some(id=>!allowed(id)))return {error:'Tướng bắt buộc đang bị bộ lọc loại trừ hoặc là Smeech chưa mở. Bỏ điều kiện mâu thuẫn rồi thử lại.'};
 if(size(force)>goal)return {error:'Số ô của tướng bắt buộc vượt cấp đã chọn.'};
 if(forceJazz===4&&!emblems.includes('jazz')&&mode==='smeech')return {error:'Mở Smeech chưa tính Smeech trên bàn: Jazz 4 cần có Ấn Jazz.'};
 if(forceCollab&&collab.length<forceCollab)return {error:'Chọn đủ tướng trong bộ Collab của trận trước khi ghép.'};
 const seen=new Set(), full=[], partial=[];
 function grade(board){
  const sizeUsed=size(board);
  if(sizeUsed>goal||(['akali-k-da','akali-true-damage'].every(id=>board.includes(id))))return;
  const sig=board.slice().sort().join('/');
  if(seen.has(sig))return;
  seen.add(sig);
  const counts={3:0,4:0,5:0};let t=0,d=0,gold=0,locked=0;
  for(const id of board){counts[group(id)]++;if(role(id)==='T')t++;if(role(id)==='D')d++;gold+=units[id][1];if(units[id][4])locked++;}
  const room=goal-sizeUsed;
  if(limits.some(c=>counts[c]>(bounds[c]?.[1]??goal)||counts[c]+room<(bounds[c]?.[0]??0))||t+room<tank||d+room<dame)return;
  const st=stats(board,{stars,kda,emblems,collab,mode,jazz:forceJazz});
  if((st.t.jazz||0)+room+(emblems.length-st.emblemCount)<forceJazz||st.ct+room<forceCollab)return;
  const changes=diff(base,board);
  const moved=base.length?changes.out.length+changes.add.length:0;
  const missing=changes.add.filter(id=>!have.has(id));
  const weight=Object.entries(st.t).reduce((p,[k,v])=>p+Math.min(1,v/traits[k][1]),0);
  const rank=st.a.length*22+weight*4+Math.min(t,tank)*4+Math.min(d,dame)*4+Math.min(st.ct,forceCollab)*14+Math.min(st.t.jazz||0,forceJazz)*12+st.emblemCount*4+sizeUsed*3-moved*(base.length?3:0)+gold*.17;
  const item={board,traits:st.a,counts:st.t,collab:st.ct,tank:t,dame:d,gold,locked,assigned:st.emblems,missing,...changes,moved,rank};
  if(!room){
   if(t>=tank&&d>=dame&&st.emblemCount===emblems.length&&st.ct>=forceCollab&&(st.t.jazz||0)>=forceJazz){if(st.a.length>=minimum)full.push(item);else partial.push(item);}
  }
  return item;
 }
 // Exact evaluation of the starting lineup, plus curated ways to reach level 9.
 const initial=[...force]; for(const id of base.filter(allowed))if(!initial.includes(id)&&size(initial)+slots(id)<=goal)initial.push(id);
 const fast=grade(initial);
 for(const p of Object.values(seeds)){
  const b=[...p.ids,p.bench[0]];if(b.every(allowed)&&force.every(x=>b.includes(x)))grade(b);
 }
 let beam=[fast].filter(Boolean);
 for(let i=0;i<3&&beam.length&&base.length;i++){
  const next=[];
  for(const p of beam)for(const id of pool)if(!p.board.includes(id)){
   const a=grade([...p.board,id]);if(a)next.push(a);
   for(const drop of p.board)if(!force.includes(drop)){const v=grade([...p.board.filter(x=>x!==drop),id]);if(v)next.push(v);}
  }
  beam=next.sort(cmp).slice(0,24);
  if(full.length>=24)break;
 }
 // Build from scratch too, retaining different compositions at each step.
 if(full.length<16){
  let fresh=[{board:force}];grade(force);
  for(let i=force.length;i<goal&&fresh.length;i++){
   const next=[];
   for(const p of fresh)for(const id of pool)if(!p.board.includes(id)){
    const sel=grade([...p.board,id]);if(sel&&size(sel.board)<goal)next.push(sel);
   }
   const leaders=new Map();
   fresh=next.sort(cmp).filter(p=>{const key=p.board.slice().sort().slice(0,2).join('/');const n=leaders.get(key)||0;leaders.set(key,n+1);return n<6;}).slice(0,52);
  }
 }
 const sort=(a,b)=>(base.length?a.moved-b.moved||a.missing.length-b.missing.length:0)||b.traits.length-a.traits.length||cmp(a,b);
 return {goal,minimum,checked:seen.size,results:full.sort(sort).slice(0,12),near:partial.sort((a,b)=>b.traits.length-a.traits.length||sort(a,b)).slice(0,4)};
}
const simple=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
export function parseLineup(str){
 const raw=str.trim();
 if(/TFTSet/i.test(raw)){
  const match=/^02([a-f0-9]{30})TFTSet(\d+)$/i.exec(raw.replace(/\s+/g,''));
  if(!match)return {error:'Mã Team Planner không đúng định dạng.'};
  if(match[2]!=='19')return {error:'Mã thuộc mùa '+match[2]+'. Web này chỉ nhận mã Mùa 19.'};
  const ns=match[1].match(/.{3}/g).map(x=>parseInt(x,16)).filter(Boolean);
  if(!ns.length)return {error:'Mã Team Planner không có tướng.'};
  if(ns.some(n=>!decode[n]))return {error:'Mã chứa tướng chưa có trong bộ dữ liệu Mùa 19.'};
  return {ids:[...new Set(ns.map(n=>decode[n]))]};
 }
 const tokens=raw.replace(/^SL19:/i,'').split(/[\n,;|]+/g).map(s=>s.trim()).filter(Boolean);
 const found=[],missing=[];
 for(const token of tokens){
   const exact=Object.keys(units).find(id=>simple(id)===simple(token)||simple(units[id][0])===simple(token));
   if(exact){if(!found.includes(exact))found.push(exact);}
   else missing.push(token);
 }
 if(!found.length||missing.length)return {error:missing.length?'Không nhận ra: '+missing.join(', '):'Nhập mã Team Planner hoặc danh sách tướng, ngăn bằng dấu phẩy.'};
 return {ids:found};
}
export const encodeLineup=ids=>{
 const valid=[...new Set(ids)].filter(id=>codes[id]);
 if(!valid.length||valid.length>10)return '';
 return '02'+valid.map(id=>codes[id].toString(16).padStart(3,'0')).join('').padEnd(30,'0')+'TFTSet19';
};
