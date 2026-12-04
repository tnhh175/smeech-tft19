import {units,traits,builds,seeds,possibleEmblems,slots,size,names,totals,active,diff} from './engine.mjs';
const $=id=>document.getElementById(id), ids=Object.keys(units);
const fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
const money=id=>units[id][1];
const tr=k=>traits[k]?.[0]??({synthwave:'Synthwave',goth:'Goth','record-mogul':'Ông Bầu','8-bit':'8-Bit',collab:'Collab','beat-master':'Beat Master'}[k]||k.replace(/-/g,' '));
const h=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const component={sword:'Kiếm B.F.',vest:'Giáp Lưới',cloak:'Áo Choàng Bạc',belt:'Đai Khổng Lồ',bow:'Cung Gỗ',tear:'Nước Mắt',rod:'Gậy Quá Khổ',glove:'Găng Đấu Tập'};
const items={
 smeech:[['Huyết Kiếm','sword','cloak','Hồi phục và sống lâu hơn'],['Móng Vuốt Sterak','sword','belt','Thêm sức mạnh và chống sốc sát thương'],['Quyền Năng Khổng Lồ','vest','bow','Dành cho giao tranh kéo dài'],['Áo Choàng Bóng Tối','sword','vest','Thay thế khi Smeech dễ bị dồn sát thương'],['Bàn Tay Công Lý','tear','glove','Phương án hồi phục linh hoạt'],['Găng Đạo Tặc','glove','glove','Dùng riêng, chiếm cả ba ô trang bị']],
 ahri:[['Ngọn Giáo Shojin','sword','tear','Hồi năng lượng'],['Găng Bảo Thạch','rod','glove','Kỹ năng chí mạng'],['Mũ Phù Thủy Rabadon','rod','rod','Tăng sát thương phép']],
 leona:[['Thú Tượng Thạch Giáp','vest','cloak','Tốt khi bị nhiều địch nhắm'],['Giáp Máu Warmog','belt','belt','Tăng máu'],['Vương Miện Hoàng Gia','vest','rod','Lá chắn đầu giao tranh']],
 mel:[['Ngọn Giáo Shojin','sword','tear','Ra chiêu sớm'],['Quỷ Thư Morello','rod','belt','Đốt và giảm hồi phục'],['Trượng Hư Vô','tear','bow','Giảm kháng phép']],
 zeri:[['Ngọn Giáo Shojin','sword','tear','Dùng kỹ năng thường xuyên hơn'],['Vô Cực Kiếm','sword','glove','Sát thương chí mạng'],['Cung Xanh','bow','glove','Giảm giáp cho đội']],
 vladimir:[['Găng Bảo Thạch','rod','glove','Sát thương phép'],['Bàn Tay Công Lý','tear','glove','Hồi phục và sát thương'],['Móng Vuốt Sterak','sword','belt','Không ưu tiên: giữ cho Smeech']],
 rell:[['Thú Tượng Thạch Giáp','vest','cloak','Chống chịu'],['Giáp Máu Warmog','belt','belt','Tăng máu']]
};
items.vladimir.pop();
const blank=()=>({board:[],bench:[],excluded:[],stars:{},emblems:{},pins:[],level:9,comp:'ap',parts:{}});
const picklist=arr=>Array.isArray(arr)?[...new Set(arr.filter(id=>ids.includes(id)))]:[];
let s=blank();
try{const x=JSON.parse(localStorage.getItem('smeech-lab-v1'));if(x&&typeof x==='object'){Object.assign(s,x);s.board=picklist(s.board);s.bench=picklist(s.bench).filter(id=>!s.board.includes(id));s.excluded=picklist(s.excluded).filter(id=>!s.board.includes(id)&&!s.bench.includes(id));s.pins=picklist(s.pins).filter(id=>s.board.includes(id));s.level=[5,6,7,8,9,10].includes(s.level)?s.level:9;s.comp=builds[s.comp]?s.comp:'ap';}}
catch{}
const routeBoard=picklist((new URLSearchParams(location.search).get('board')||'').split(','));
if(routeBoard.length&&size(routeBoard)<=10){s={...blank(),comp:routeBoard.includes('zeri')?'ad':'ap',board:routeBoard,level:Math.max(9,size(routeBoard)),parts:s.parts};}
let mode='board',filter='all',picked=null,chosen=null,candidate=[],worker=null,run=0;
const save=()=>{if(routeBoard.length)return;try{localStorage.setItem('smeech-lab-v1',JSON.stringify(s))}catch{}};
const note=t=>{$('feedback').textContent=t};
const star=id=>s.stars[id]||1;
const badges=(total,all=false)=>{
 const sorted=Object.keys(total).filter(k=>traits[k]&&(all||total[k]>=traits[k][1])).sort((a,b)=>+(total[b]>=traits[b][1])-+(total[a]>=traits[a][1])||tr(a).localeCompare(tr(b),'vi'));
 return sorted.map(k=>`<span class="chip ${total[k]>=traits[k][1]?'on':''}">${h(tr(k))} <b>${k==='k-da'?total[k]+'★':total[k]}/${traits[k][1]}</b></span>`).join('');
};
const art=id=>{const i=ids.indexOf(id);return `<span class="art spr" style="--spritepos:${(i%10)*100/9}% ${Math.floor(i/10)*100/9}%" aria-hidden="true"></span>`};
const fieldOrder=[3,2,4,1,5,0,6,10,9,11,8,12,7,13],backOrder=[24,22,26,21,25,23,27,17,15,19,14,18,16,20];
function formation(board,editable,layout={},stars=s.stars){
 const grid=new Array(28).fill(null);
 for(const id of board){
  const role=units[id][3], row=(id==='smeech'?[9,8,11,12,10,...fieldOrder]:/Tank|Fighter|Assassin/.test(role)?fieldOrder:backOrder);
  const pos=Object.hasOwn(layout,id)?layout[id]:row.find(n=>!grid[n]);
  if(pos!==undefined)grid[pos]=id;
 }
 return grid.map((id,i)=>{
  if(!id)return `<div class="vacant" aria-hidden="true">${[3,10,17,24].includes(i)?'·':''}</div>`;
  const n=h(units[id][0]), st=stars[id]||1, d=`${art(id)}<span class="star">${st}★${editable&&s.pins.includes(id)?' •':''}</span><span class="unitlabel">${n}</span>`;
  return editable?`<button type="button" class="tile ${id==='smeech'?'smeech':''}" data-cost="${money(id)}" data-edit="${id}" title="${n}" aria-label="Chỉnh ${n}">${d}</button>`:`<div class="tile ${id==='smeech'?'smeech':''}" data-cost="${money(id)}" title="${n}">${d}</div>`;
 }).join('');
}
function clearResult(){
 if(worker){worker.terminate();worker=null}
 run++;candidate=[];chosen=null;$('results').replaceChildren();$('solve').disabled=false;note('');
}
function renderOwn(){
 $('level').value=s.level;
 const before=s.board.filter(id=>id!=='smeech'), t=totals(s.board,s.stars,s.emblems), eligible=active(totals(before,s.stars,s.emblems)).length;
 const msg=s.board.includes('smeech')?'Không tính Smeech khi xét mở khóa':size(s.board)>s.level?'Bàn vượt số ô của cấp hiện tại':s.level<9?'Chưa cấp 9 · có thể tìm bàn trước':eligible>=9?'Đủ điều kiện trên bàn':'Còn thiếu '+(9-eligible)+' hệ';
 $('boardStatus').innerHTML=`<strong>${eligible}/9 hệ mở khóa</strong><span>${size(s.board)}/${s.level} ô · ${msg}</span>`;
 $('field').innerHTML=formation(s.board,true);
 for(const key of ['bench','excluded']){
  const title=key==='bench'?'Hàng chờ':'Không dùng'; 
  $(key).innerHTML=`<span class="subtle">${title}:</span> ${s[key].map(id=>`<button type="button" data-${key}="${id}" title="${key==='bench'?'Đưa lên sân':'Bỏ loại trừ'}">${h(units[id][0])} ${key==='bench'?'+':'×'}</button>`).join('')||'<span class="subtle">Trống</span>'}`;
 }
 $('ownTraits').innerHTML=badges(t,true);
}
function renderRoster(){
 const q=fold($('query').value.trim());
 const match=ids.filter(id=>(filter==='all'||(filter==='5+'?money(id)>=5:money(id)===Number(filter)))&&(!q||fold(units[id][0]+' '+units[id][2].map(k=>k+' '+tr(k)).join(' ')).includes(q)));
 $('count').textContent=`${match.length}/${ids.length} tướng`;
 $('roster').innerHTML=match.map(id=>`<button class="pick" type="button" data-pick="${id}" aria-pressed="${s[mode].includes(id)}" aria-label="${h(units[id][0])}" title="${h(units[id][0]+' · '+units[id][2].map(tr).join(' / '))}">${art(id)}<span class="price">${money(id)}${units[id][4]?' · ◈':''}</span><span class="unitlabel">${h(units[id][0])}</span></button>`).join('')||'<span class="subtle">Không tìm thấy.</span>';
}
function toggleUnit(id,to){
 const already=s[to].includes(id);
 if(!already&&to==='board'&&size(s.board)+slots(id)>10){note('Đã đủ 10 ô. Bỏ một tướng trước anh nhé.');return}
 if(!already&&to==='board'&&id.startsWith('akali-')&&s.board.some(i=>i.startsWith('akali-'))){note('Chỉ dùng một biến thể Akali trên bàn.');return}
 for(const k of ['board','bench','excluded'])s[k]=s[k].filter(x=>x!==id);
 if(!already)s[to].push(id);
 if(!s.board.includes(id))s.pins=s.pins.filter(x=>x!==id);
 clearResult();render();
}
function openUnit(id){
 picked=id;
 $('unitName').textContent=units[id][0]+' · '+money(id)+' vàng';
 $('unitTraits').textContent=units[id][2].map(tr).join(' · ')+(units[id][4]?' · Tướng cần mở':'');
 $('stars').value=star(id);$('pin').checked=s.pins.includes(id);
 const em=s.emblems[id]||'';
 $('emblem').innerHTML='<option value="">Không có ấn</option>'+possibleEmblems.filter(k=>!units[id][2].includes(k)).map(k=>`<option value="${k}">${h(tr(k))}</option>`).join('');
 $('emblem').value=em;
 $('settings').showModal();
}
function editUnit(){
 const e=$('emblem').value,used=Object.keys(s.emblems).filter(id=>id!==picked&&s.board.includes(id)&&s.emblems[id]).length;
 if(e&&used>=3){$('emblem').value=s.emblems[picked]||'';$('unitTraits').textContent='Tối đa 3 ấn trên bàn trong công cụ này.';return}
 s.stars[picked]=Number($('stars').value);
 if(e)s.emblems[picked]=e;else delete s.emblems[picked];
 s.pins=s.pins.filter(id=>id!==picked);if($('pin').checked)s.pins.push(picked);
 clearResult();render();
}
function deltaText(base,after,opts={}){
 const {out,add}=diff(base,after);
 const namesOr=arr=>arr.length?h(names(arr)):'Không cần';
 return `<div class="delta"><div><b class="out">Rút:</b> ${namesOr(out)}</div><div><b>Thêm:</b> ${namesOr(add)}</div>${opts.missing?.length?`<div><b>Cần tìm mua:</b> ${namesOr(opts.missing)}</div>`:''}</div>`;
}
function renderResults(result){
 const {solutions,near}=result;
 candidate=solutions.length?solutions:near.filter(n=>n.enabled.length>0);
 note(solutions.length?`Tìm thấy ${solutions.length} phương án đủ 9 hệ. Xếp ưu tiên ít đổi tướng, rồi ít tướng phải mua.`:'Chưa thấy bàn đủ 9 hệ với bộ lọc và phạm vi tìm hiện tại. Thử thêm tướng hàng chờ, mở rộng giá hoặc bỏ ghim.');
 $('results').innerHTML=candidate.map((r,i)=>`<article class="card result"><div class="resulthead"><h3>${r.enabled.length>=9?'Đủ hệ':'Gần nhất'} · ${r.enabled.length}/9 <small>· ${size(r.ids)} ô</small></h3>${r.enabled.length>=9?`<button type="button" data-pivot="${i}">So với bài cuối trận</button>`:''}</div>${deltaText(s.board.filter(id=>id!=='smeech'),r.ids,{missing:r.missing})}
 <div class="traits">${badges(totals(r.ids,s.stars,s.emblems))}</div><details ${i===0?'open':''}><summary>Xem bàn đề xuất</summary><div class="formation">${formation(r.ids,false)}</div></details></article>`).join('');
}
function renderComp(){
 const b=builds[s.comp];const before=chosen?.ids??s.board;
 $('branches').querySelectorAll('button').forEach(n=>n.setAttribute('aria-pressed',n.dataset.comp===s.comp));
 const st=Object.fromEntries(b.ids.map(id=>[id,2]));
 const t=totals(b.ids,st);
 $('comp').innerHTML=`<div class="compgrid"><div><div class="formation" aria-label="Bàn cuối trận">${formation(b.ids,false,b.layout,st)}</div><div class="traits">${badges(t)}</div><p class="subtle">Tướng trên bàn minh họa 2★ · hàng địch ở phía trên.</p></div><div><p class="eyebrow">${h(b.pill)}</p><h3>${h(b.name)}</h3><p>${h(b.note)}</p><p class="subtle"><b>Khi nên chọn:</b> ${h(b.when)}.</p>
 ${before.length?`<p><b>So với ${chosen?'bàn mở khóa đã chọn':'bàn hiện tại'}:</b></p>${deltaText(before,b.ids)}`:'<p class="subtle">Chọn tướng anh đang có hoặc thử một bàn mẫu để xem cần thay ai.</p>'}<p><a href="${b.source}">Xem hướng dẫn tham khảo</a></p></div></div>`;
}
function renderItems(){
 $('parts').innerHTML=Object.entries(component).map(([id,n])=>`<div class="part"><button type="button" data-part="${id}" aria-label="Thêm ${n}">${n} · ${s.parts[id]||0}</button><button type="button" data-less="${id}" aria-label="Bớt ${n}">−</button></div>`).join('');
 $('items').innerHTML=builds[s.comp].items.map(id=>`<div class="itemgroup"><h3>${h(units[id][0])}</h3>`+items[id].map(([n,a,b,d])=>{
 const yes=a===b?(s.parts[a]||0)>=2:s.parts[a]>0&&s.parts[b]>0;
 return `<div class="item ${yes?'ready':''}"><b>${n}</b><small>${component[a]} + ${component[b]}</small><br><small>${d}</small>${yes?'<span>✓ GHÉP ĐƯỢC</span>':''}</div>`;
 }).join('')+'</div>').join('');
}
function render(){save();renderOwn();renderRoster();renderComp();renderItems();}
$('samples').innerHTML=Object.entries(seeds).map(([k,p])=>`<button type="button" data-sample="${k}">${p.label}</button>`).join('');
$('costs').innerHTML=['all','1','2','3','4','5+'].map(k=>`<button type="button" aria-pressed="${k==='all'}" data-filter="${k}">${k==='all'?'Mọi giá':k+' vàng'}</button>`).join('');
$('query').addEventListener('input',renderRoster);
$('level').addEventListener('change',()=>{s.level=+$('level').value;clearResult();render()});
for(const id of ['cap','owned','locks'])$(id).addEventListener('change',()=>{clearResult();renderComp()});
$('options').addEventListener('submit',e=>{
 e.preventDefault();clearResult();renderComp();
 if(s.pins.includes('smeech')){note('Bỏ ghim Smeech để tìm bàn trước khi mở khóa.');return}
 if(size(s.board.filter(id=>id!=='smeech'))>Math.max(9,s.level)){note('Bàn vượt cấp mục tiêu. Bỏ bớt tướng rồi thử lại.');return}
 const target=Math.max(9,s.level);
 const input={board:s.board,bench:s.bench,excluded:s.excluded,stars:s.stars,emblems:s.emblems,pins:s.pins,unlocks:$('locks').checked,availableOnly:$('owned').checked,cap:+$('cap').value,target};
 const req=run;
 $('solve').disabled=true;note(s.level<9?`Đang tìm bàn khi anh lên cấp ${target}…`:'Đang thử các cách thêm và đổi tướng…');
 try{
  worker=new Worker(new URL('./search.mjs',import.meta.url),{type:'module'});
  const done=result=>{if(req!==run)return;worker?.terminate();worker=null;$('solve').disabled=false;result?renderResults(result):note('Không chạy được bộ tìm kiếm. Anh thử tải lại trang nhé.')};
  worker.onmessage=e=>done(e.data.result);worker.onerror=()=>done();
  worker.postMessage(input);
 }catch{$('solve').disabled=false;note('Trình duyệt này chưa chạy được bộ tìm kiếm. Anh thử mở bằng Chrome hoặc Safari.')}
});
for(const id of ['stars','emblem','pin'])$(id).addEventListener('change',editUnit);
$('close').onclick=()=>$('settings').close();
$('remove').onclick=()=>{const id=picked;$('settings').close();toggleUnit(id,'bench')};
$('clear').onclick=()=>{const {parts,comp,level}=s;s={...blank(),parts,comp,level};$('samplehint').textContent='';clearResult();render()};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.mode){mode=d.mode;document.querySelectorAll('[data-mode]').forEach(n=>n.setAttribute('aria-pressed',n===b));renderRoster();}
 if(d.filter){filter=d.filter;document.querySelectorAll('[data-filter]').forEach(n=>n.setAttribute('aria-pressed',n===b));renderRoster();}
 if(d.pick)toggleUnit(d.pick,mode);
 if(d.bench)toggleUnit(d.bench,'board');
 if(d.excluded)toggleUnit(d.excluded,'excluded');
 if(d.edit)openUnit(d.edit);
 if(d.sample){const p=seeds[d.sample],{comp,parts}=s;s={...blank(),comp,parts,board:[...p.ids],bench:[...p.bench],stars:{...p.stars},level:p.level};$('samplehint').textContent=p.info;clearResult();render()}
 if(d.comp){s.comp=d.comp;save();renderComp();renderItems()}
 if(d.part||d.less){const c=d.part||d.less;s.parts[c]=Math.max(0,Math.min(12,(s.parts[c]||0)+(d.part?1:-1)));save();renderItems()}
 if(d.pivot!==undefined){chosen=candidate[Number(d.pivot)];s.comp=chosen?.ids.includes('zeri')?'ad':'ap';save();renderComp();renderItems();$('xoay').scrollIntoView();}
});
render();
