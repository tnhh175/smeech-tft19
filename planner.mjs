import {units,traits,possibleEmblems,seeds,size,names} from './engine.mjs';
import {role,parseLineup,encodeLineup} from './planner-core.mjs';
import {pivotHref} from './pivot-link.mjs';
const $=id=>document.getElementById(id);
const keys=Object.keys(units);
const h=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const flat=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').trim();
const modes={smeech:['Mở khóa Smeech','Lên cấp 9, kích ít nhất 9 tộc hệ không độc nhất. Smeech chưa được tính trong bàn mở khóa.',9],traits:['Thứ Hạng Tộc Hệ','Tìm bàn có nhiều tộc hệ nhất ở cấp đã chọn. Đặt mốc tối thiểu anh muốn đạt.',6],jazz:['Jazz','Giữ ít nhất Jazz 2 và kích thêm hệ để nhận Máu và Khuếch Đại Sát Thương.',6],collab:['Collab','Nhập nhóm Collab anh thấy trong trận, rồi chọn giữ mốc 3 hoặc 5.',5]};
const labels={carry:['Tướng gánh','Tướng anh muốn gánh đội'],pins:['Bắt buộc có','Tướng anh muốn giữ'],excluded:['Không dùng','Tướng cần loại trừ'],collab:['Bộ Collab của trận','Tướng có Collab trong trận']};
const defaultEx=['kobuko','lulu','tristana','teemo','janna','akali-k-da','akali-true-damage'];
const icon=k=>`<svg class="traitIcon" aria-hidden="true"><use href="./trait-icons.svg#${k}"></use></svg>`;
const defaults=(excluded=defaultEx)=>({mode:'smeech',level:9,minTraits:9,tank:3,dame:3,kda:2,availability:'all',bounds:{3:[0,10],4:[0,10],5:[0,10]},pins:[],carry:[],excluded:[...excluded],collab:[],collabMin:3,base:[],known:[],owned:false,stars:{},emblems:[],jazz:0});
let s=defaults(),worker=null,pick=null,req=0,shown=[];
try{const x=JSON.parse(localStorage.getItem('smeech-lab-planner-2'));if(x&&modes[x.mode])s={...s,...x};}catch{}
const save=()=>{try{localStorage.setItem('smeech-lab-planner-2',JSON.stringify(s))}catch{}};
const pic=id=>{const i=keys.indexOf(id);return `<span class="pic" aria-hidden="true" style="--pos:${(i%10)*100/9}% ${Math.floor(i/10)*100/9}%"></span>`};
const shownName=k=>traits[k]?.[0]??(k==='collab'?'Collab':k);
const say=(msg)=>{$('summary').textContent=msg};
const cleanup=()=>{worker?.terminate();worker=null;req++;shown=[];$('run').disabled=false;$('results').replaceChildren();say('');};
function selectionUi(){
 $('pickers').innerHTML=Object.entries(labels).map(([id,[label,placeholder]])=>`<div class="picker"><label>${label} ${s[id].length?`<small>${s[id].length}</small>`:''}</label><div class="pickBox">${s[id].map(u=>`<button type="button" class="mini" data-drop="${id}:${u}" aria-label="Bỏ ${h(units[u][0])} khỏi ${label}" title="${h(units[u][0])}">${pic(u)}<b>×</b></button>`).join('')}<button type="button" data-picker="${id}" aria-label="Chọn ${label}">${s[id].length?'+':placeholder}</button></div></div>`).join('');
}
function countHtml(key,n,min,max,title){
 return `<div class="counter"><button type="button" data-counter="${key}" data-step="-1" aria-label="Giảm ${title}" ${n<=min?'disabled':''}>−</button><output aria-label="${title}">${n}</output><button type="button" data-counter="${key}" data-step="1" aria-label="Tăng ${title}" ${n>=max?'disabled':''}>+</button></div>`;
}
function updateUI(){
 const floor=s.mode==='smeech'?9:0;
 $('modeHelp').textContent=modes[s.mode][1];
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===s.mode));
 selectionUi();
 $('prices').innerHTML=[3,4,5].map(n=>`<div class="priceRow"><strong>${n}${n===5?'+':''} vàng</strong><div class="priceControl">${countHtml(n+':0',s.bounds[n][0],0,s.bounds[n][1],n+' vàng tối thiểu')}<span aria-hidden="true">→</span>${countHtml(n+':1',s.bounds[n][1],s.bounds[n][0],10,n+' vàng tối đa')}</div></div>`).join('');
 const cells=[['minTraits','Tộc cần bật',floor,15],['tank','Tank ≥',0,10],['dame','Dame ≥',0,10]];
 $('requirements').innerHTML=cells.map(([k,name,min,max])=>`<div class="slot"><span>${name}</span>${countHtml(k,s[k],min,max,name)}</div>`).join('')+
 `<div class="slot"><span>K/DA mỗi tướng</span><div class="seg">${[1,2,3].map(n=>`<button type="button" data-kda="${n}" aria-label="K/DA ${n} sao" aria-pressed="${n===s.kda}">${n}★</button>`).join('')}</div></div><div class="slot wide"><span>Tướng mở khóa</span><div class="seg">${[['all','Tất cả'],['open','Có sẵn'],['locked','Cần mở']].map(([key,label])=>`<button type="button" data-availability="${key}" aria-pressed="${key===s.availability}">${label}</button>`).join('')}</div></div>`;
 $('emblems').innerHTML=possibleEmblems.map((k,i)=>`<button type="button" data-emblem="${k}" style="--h:${i*37%360}" aria-label="Ấn ${h(shownName(k))}" title="Ấn ${h(shownName(k))}" aria-pressed="${s.emblems.includes(k)}">${icon(k)}</button>`).join('');
 $('jazz').innerHTML=`<span>♫</span> ${s.jazz||''} Jazz`;
 $('jazz').setAttribute('aria-pressed',!!s.jazz);
 $('collabOptions').hidden=s.mode!=='collab';
 $('collabMin').value=s.collabMin;
 $('owned').checked=s.owned;
 $('levels').innerHTML=[5,6,7,8,9,10].map(n=>`<button type="button" data-level="${n}" ${s.mode==='smeech'&&n<9?'disabled':''} aria-pressed="${s.level===n}">Lv.${n}</button>`).join('');
 save();
}
function renderPicker(){
 const q=flat($('unitSearch').value);
 const matching=keys.filter(id=>!q||flat(units[id][0]+' '+units[id][2].map(k=>k+' '+shownName(k)).join(' ')).includes(q));
 $('units').innerHTML=matching.map(id=>`<button type="button" class="unitChoice" data-choose="${id}" aria-pressed="${s[pick].includes(id)}">${pic(id)}${h(units[id][0])}</button>`).join('')||'Không tìm thấy tướng.';
 $('pickerCount').textContent=`Đã chọn ${s[pick].length} · ${matching.length} tướng`;
}
function openPicker(key){
 pick=key;$('pickerName').textContent=labels[key][0];$('unitSearch').value='';renderPicker();$('pickerDialog').showModal();
 $('unitSearch').focus();
}
function addDrop(kind,id){
 const a=s[kind],at=a.indexOf(id);
 if(at<0&&kind==='collab'&&a.length>=6){$('pickerCount').textContent='Mỗi bộ Collab chọn tối đa 6 tướng.';return false;}
 if(at<0){
   a.push(id);
   if(kind==='excluded'){s.pins=s.pins.filter(x=>x!==id);s.carry=s.carry.filter(x=>x!==id);}
   if(kind==='pins'||kind==='carry')s.excluded=s.excluded.filter(x=>x!==id);
 }else a.splice(at,1);
 cleanup();selectionUi();save();return true;
}
function renderResults(data){
 if(data.error){say(data.error);return;}
 const near=!data.results.length;
 shown=near?data.near:data.results;
 if(!shown.length){say('Không tìm thấy đội phù hợp. Giảm yêu cầu tank/dame, mở rộng giá hoặc bỏ bớt tướng bắt buộc.');return;}
 say(near?`Chưa thấy đội đủ ${data.minimum} hệ. Dưới đây là ${shown.length} kết quả gần nhất.`:`${shown.length} đội hình · ${modes[s.mode][0]} · Lv.${data.goal} · ${s.base.length?'Ưu tiên ít đổi tướng':'Ưu tiên nhiều hệ'}`);
 $('results').innerHTML=shown.map((r,i)=>{
  const icons=r.board.map(id=>{
   const [name,cost,, ,lock]=units[id], rr=s.carry.includes(id)?'C':role(id);
   return `<div class="unit" data-cost="${cost}" title="${h(name+(r.assigned[id]?' · Ấn '+shownName(r.assigned[id]):''))}">${pic(id)}<b class="tag ${rr}">${rr}</b>${lock?'<b class="lock" title="Cần mở khóa">◈</b>':''}<span class="name">${h(name)}</span></div>`;
  }).join('');
  const t=r.traits.map(k=>`<span>${icon(k)}<strong>${k==='collab'?r.collab:r.counts[k]}${k==='k-da'?'★':''}</strong> ${h(shownName(k))}</span>`).join('');
  const stars=Object.fromEntries(r.board.map(id=>[id,s.stars[id]??s.kda]));
  const route=h(pivotHref(r.board,data.goal,stars,r.assigned));
  const holder=Object.entries(r.assigned).map(([id,k])=>h(units[id][0]+' → '+shownName(k))).join(' · ');
  return `<article class="team ${near?'near':''}"><div class="teamHead"><span class="idx">#${i+1}</span><span class="total">${r.traits.length} hệ</span>${!near&&s.mode==='smeech'?'<span class="chip ok">Đủ điều kiện Smeech</span>':''}<span class="chip">${r.tank} tank</span><span class="chip">${r.dame} dame</span><span class="chip">${r.gold} vàng</span>${r.locked?'<span class="chip">◈ '+r.locked+' cần mở</span>':''}<button class="copy" type="button" data-copy="${i}">▤ Copy mã</button></div><div class="portraits">${icons}</div><div class="traitPills">${t}</div><details><summary>Chi tiết đội &amp; cách xoay</summary>${s.base.length?`<p><b>Rút:</b> ${h(names(r.out))||'Không cần'} · <b>Thêm:</b> ${h(names(r.add))||'Không cần'}</p>`:''}${holder?`<p><b>Gắn ấn:</b> ${holder}</p>`:''}<p><a href="${route}">So với bài cuối trận</a></p><p><label>Mã Team Planner <input aria-label="Mã Team Planner" readonly value="${h(encodeLineup(r.board))}"></label></p></details></article>`;
 }).join('');
}
$('setup').addEventListener('submit',e=>{
 e.preventDefault();cleanup();
 if(s.tank+s.dame>s.level){say('Tổng Tank và Dame tối thiểu vượt số ô của đội hình.');return;}
 if(s.mode==='collab'&&s.collab.length<5){say('Chọn 5–6 tướng của bộ Collab đang có trong trận.');return;}
 const now=req;
 $('run').disabled=true;say('Đang tìm đội hình phù hợp…');
 const done=data=>{if(now!==req)return;worker?.terminate();worker=null;$('run').disabled=false;renderResults(data);};
 try{worker=new Worker(new URL('./planner-worker.mjs?v=2',import.meta.url),{type:'module'});worker.onmessage=e=>done(e.data);worker.onerror=()=>done({error:'Trình duyệt chưa chạy được bộ tìm. Anh thử tải lại trang.'});worker.postMessage(s);}
 catch{done({error:'Trình duyệt chưa chạy được bộ tìm.'});}
});
$('unitSearch').oninput=renderPicker;
$('closePicker').onclick=$('donePicker').onclick=()=>$('pickerDialog').close();
$('owned').onchange=e=>{cleanup();s.owned=e.target.checked;save()};
$('collabMin').onchange=e=>{cleanup();s.collabMin=+e.target.value;save()};
$('reset').onclick=()=>{cleanup();s=defaults([]);$('code').value='';updateUI()};
$('jazz').onclick=()=>{cleanup();s.jazz=({0:2,2:3,3:4,4:0})[s.jazz];updateUI()};
$('code').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('import').click();}});
$('import').onclick=()=>{
 const got=parseLineup($('code').value);
 if(got.error){say(got.error);return;}
 if(size(got.ids)>10){say('Đội đã nhập vượt 10 ô. Bỏ bớt tướng rồi thử lại.');return;}
 cleanup();s.base=got.ids;s.pins=[...got.ids];s.excluded=s.excluded.filter(id=>!got.ids.includes(id));s.level=Math.max(s.mode==='smeech'?9:5,size(got.ids),s.level);
 updateUI();say('Đã đưa '+got.ids.length+' tướng vào Bắt buộc có. Bỏ ghim tướng nếu anh muốn công cụ thử đổi bài.');
};
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.picker){openPicker(d.picker);return;}
 if(d.choose){const y=window.scrollY;if(addDrop(pick,d.choose)){const g=$('units'),dy=g.scrollTop;renderPicker();g.scrollTop=dy;document.querySelector(`[data-choose="${d.choose}"]`)?.focus({preventScroll:true});if(window.scrollY!==y)window.scrollTo(0,y);}return;}
 if(d.drop){const [kind,id]=d.drop.split(':');addDrop(kind,id);return;}
 if(d.copy!==undefined){const r=shown[Number(d.copy)];if(!r)return;try{await navigator.clipboard.writeText(encodeLineup(r.board));b.textContent='✓ Đã sao chép';}catch{b.closest('article').querySelector('details').open=true;b.closest('article').querySelector('input').select();}return;}
 if(d.mode){cleanup();s.mode=d.mode;s.minTraits=modes[s.mode][2];if(s.mode==='smeech')s.level=Math.max(9,s.level);updateUI();return;}
 if(d.level){cleanup();s.level=+d.level;updateUI();return;}
 if(d.kda){cleanup();s.kda=+d.kda;updateUI();return;}
 if(d.availability){cleanup();s.availability=d.availability;updateUI();return;}
 if(d.counter){cleanup();const [c,u]=d.counter.split(':');if(u===undefined)s[c]+=+d.step;else s.bounds[c][Number(u)]+=+d.step;updateUI();return;}
 if(d.emblem){const i=s.emblems.indexOf(d.emblem);if(i===-1&&s.emblems.length===3){say('Đã đủ 3 ấn. Bỏ một ấn rồi chọn thêm.');return;}cleanup();if(i>=0)s.emblems.splice(i,1);else s.emblems.push(d.emblem);updateUI();return;}
 if(d.example){
  const p=seeds[d.example];cleanup();s=defaults([]);s.level=9;s.base=[...p.ids];s.known=[...p.bench];s.stars=Object.fromEntries([...p.ids,...p.bench].map(id=>[id,p.stars[id]??1]));
  s.pins=[...p.ids];s.tank=d.example==='cheap'?2:3;s.dame=d.example==='cheap'?2:3;s.owned=true;updateUI();say(p.info);
 }
});
updateUI();
