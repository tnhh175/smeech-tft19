import roster from './roster.mjs';
export const units=roster;
export const traits={
 'heartsteel':['Heartsteel',1],'r-and-b':['R&B',1],arcanist:['Pháp Sư',2],bodyguard:['Vệ Sĩ',2],choreographer:['Biên Đạo',2],classical:['Cổ Điển',2],edm:['EDM',2],encore:['Tái Diễn',2],frontman:['Hát Chính',2],'gu-feng':['Gu Feng',2],hitmaker:['Hitmaker',2],hyperpop:['Hyperpop',2],illbeats:['Illbeats',2],jazz:['Jazz',2],juggernaut:['Dũng Sĩ',2],manager:['Quản Lý',2],prodigy:['Phi Thường',2],renegade:['Ngoại Đạo',2],slayer:['Đồ Tể',2],swiftstriker:['Tốc Kích',2],trickshot:['Thiện Xạ',2],'beach-pop':['Beach Pop',3],'ionic-spark':['Ionic Spark',3],'k-da':['K/DA',3],pentakill:['Pentakill',3],rock:['Rock',3],'true-damage':['True Damage',3]
};
export const slots=id=>id==='baron-nashor'?2:1;
export const size=ids=>ids.reduce((s,id)=>s+slots(id),0);
export const names=ids=>ids.map(id=>units[id][0]).join(', ');
export const builds={
 ap:{name:'Jazz Ahri',pill:'Đồ phép · ổn định từ cấp 8',ids:['galio','k-sante','garen','leona','swain','viego','smeech','ahri','mel'],layout:{'galio':2,'k-sante':0,garen:3,leona:4,swain:6,viego:7,smeech:9,ahri:23,mel:26},note:'Ahri cầm đồ phép, Leona hoặc Garen chịu đòn. Viego bật Đồ Tể với Smeech. Xếp Smeech ở hàng 2 để tank nhận đòn trước.',when:'Đã có Ahri và đồ phép',source:'https://mobalytics.gg/tft/comps-guide/choreo-queens-3MgjdkPOPhxQejh5m5EGhZueab5',carry:'ahri',items:['smeech','ahri','leona','mel']},
 ad:{name:'Jazz Zeri · Vladimir',pill:'Đồ vật lý · đội hình Fast 9',ids:['smeech','rell','vladimir','zeri','bard','galio','k-sante','swain','nasus'],layout:{rell:0,vladimir:2,galio:3,'k-sante':4,swain:5,nasus:6,smeech:10,zeri:22,bard:26},note:'Zeri cầm đồ hồi năng lượng và sát thương; Vladimir và tuyến trước câu giờ. Chỉ xoay hẳn nếu đã có Zeri và đủ tướng chủ chốt; Vladimir, Galio và Nasus cần mở riêng.',when:'Đã có Zeri, đồ sát thương và hồi năng lượng',source:'https://www.metatft.com/pro-comps',carry:'zeri',items:['smeech','zeri','vladimir','rell']}
};
export const seeds={
 ahri8:{label:'Mẫu: Jazz Ahri cấp 8',level:8,ids:['ahri','leona','galio','k-sante','garen','swain','mel','lucian'],stars:{ahri:2,leona:2},bench:['neeko','viego'],info:'Lên cấp 9, thêm Neeko để bật Tái Diễn với Lucian. Khi đã có Smeech, thay Lucian và Neeko bằng Smeech và Viego.'},
 cheap:{label:'Mẫu: mở bằng tướng rẻ',level:9,ids:['kayn','neeko','olaf','varus','yunara','ziggs','annie','lux'],stars:{},bench:['camille'],info:'Thêm Camille để bật Đồ Tể với Kayn và hoàn thành mốc Rock với Olaf, Varus. 9 tướng giá tổng 12 vàng ở 1★, chưa tính tiền lên cấp.'},
 hyper:{label:'Mẫu: Hyperpop mở khóa',level:9,ids:['kobuko','neeko','olaf','sett','varus','yunara','ziggs','annie'],stars:{},bench:['lux'],info:'Thêm Lux để hoàn thiện bàn 9 hệ. Chỉ dùng mẫu này nếu đã mở Kobuko.'}
};
export const possibleEmblems=['arcanist','beach-pop','bodyguard','choreographer','classical','frontman','heartsteel','hitmaker','hyperpop','illbeats','ionic-spark','jazz','juggernaut','k-da','manager','pentakill','prodigy','renegade','rock','slayer','swiftstriker','true-damage'];
export const keys=Object.keys(traits);
export function totals(ids, stars={}, emblems={}) {
 const t={};
 for(const id of new Set(ids)){
   const n=stars[id]||1;
   for(const k of units[id][2]) if(traits[k]) t[k]=(t[k]||0)+(k==='k-da'?n:1);
   const e=emblems[id];
   if(e && possibleEmblems.includes(e) && !units[id][2].includes(e)) t[e]=(t[e]||0)+(e==='k-da'?n:1);
 }
 return t;
}
export const active=t=>keys.filter(k=>(t[k]||0)>=traits[k][1]);
export const diff=(before,after)=>({out:before.filter(id=>!after.includes(id)),add:after.filter(id=>!before.includes(id))});
export function solve({board,bench=[],stars={},emblems={},pins=[],excluded=[],cap=5,availableOnly=false,unlocks=false, target=9}){
 const base=board.filter(id=>id!=='smeech');
 const known=new Set([...base,...bench]);
 const pool=Object.keys(units).filter(id=>id!=='smeech'&&!excluded.includes(id)&&(base.includes(id)||(units[id][1]<=cap&&(!availableOnly||known.has(id))&&(unlocks||!units[id][4]||known.has(id)))));
 const seen=new Set();
 const near=[], good=[];
 const starting=base.filter(id=>pool.includes(id));
 const legal=ids=>size(ids)<=target && !(['akali-k-da','akali-true-damage'].every(id=>ids.includes(id)));
 function score(ids){
   const total=totals(ids,stars,emblems), enabled=active(total);
   const {out,add}=diff(base,ids);
   const missing=add.filter(id=>!known.has(id));
   const closeness=keys.reduce((s,k)=>s+Math.min(1,(total[k]||0)/traits[k][1]),0);
   const moveCost=out.length+add.length;
   const strength=ids.filter(id=>/Tank/.test(units[id][3])).length;
   const buy=missing.reduce((s,id)=>s+units[id][1],0);
   return {ids,enabled,out,add,missing,moveCost,score:enabled.length*100+closeness*2-moveCost*2-missing.length*2+Math.min(3,strength)*.6-buy*.1};
 }
 function check(ids){
   if(!legal(ids)||pins.some(id=>!ids.includes(id)))return;
   const hash=ids.slice().sort().join('/');
   if(seen.has(hash))return;
   seen.add(hash);
   const r=score(ids);
   if(r.enabled.length>=9)good.push(r);
   return r;
 }
 const initial=check(starting);
 let beam=initial?[initial]:[];
 near.push(...beam);
 for(let step=0;step<3;step++){
   const next=[];
   for(const {ids} of beam){
     const set=new Set(ids);
     for(const id of pool){
       if(set.has(id)) continue;
       if(size(ids)+slots(id)<=target){const s=check([...ids,id]);if(s)next.push(s);}
       for(const old of ids) if(!pins.includes(old)){
          const s=check([...ids.filter(x=>x!==old),id]);if(s)next.push(s);
       }
     }
   }
   next.sort((a,b)=>b.score-a.score);
   beam=next.slice(0,24);
   near.push(...beam);
   if(good.length>=18)break;
 }
 // Fallback known legal pivot boards. These are not assumed to be available.
 for(const board of [...Object.values(seeds).map(s=>[...s.ids,...s.bench.slice(0,1)])]){
   if(board.every(id=>pool.includes(id))) {const r=check(board);if(r)near.push(r);}
 }
 const sortGood=(a,b)=>a.moveCost-b.moveCost||a.missing.length-b.missing.length||b.score-a.score;
 return {solutions:good.sort(sortGood).slice(0,8),near:near.sort((a,b)=>b.score-a.score).slice(0,3),checked:seen.size};
}
