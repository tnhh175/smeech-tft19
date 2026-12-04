import {units,size,possibleEmblems} from './engine.mjs';

export function pivotHref(board,level,stars,emblems){
 const params=new URLSearchParams({board:board.join(','),level:String(level)});
 for(const id of board){
  if(stars[id]>1)params.append('star',id+':'+stars[id]);
  if(emblems[id])params.append('emblem',id+':'+emblems[id]);
 }
 return './xoay-bai.html?'+params.toString()+'#xoay';
}

export function readPivot(search){
 const params=new URLSearchParams(search);
 const board=[...new Set((params.get('board')||'').split(',').filter(id=>Object.hasOwn(units,id)))];
 const used=size(board);
 if(!used||used>10||board.filter(id=>id.startsWith('akali-')).length>1)return null;
 const requested=Number(params.get('level'));
 const level=[5,6,7,8,9,10].includes(requested)&&requested>=used?requested:Math.max(9,used);
 const stars={},emblems={},legalIds=new Set(board);
 for(const pair of params.getAll('star')){
  const [id,n,extra]=pair.split(':');
  if(legalIds.has(id)&&extra===undefined&&(n==='2'||n==='3'))stars[id]=Number(n);
 }
 for(const pair of params.getAll('emblem')){
  const [id,key,extra]=pair.split(':');
  if(Object.keys(emblems).length>=3)break;
  if(legalIds.has(id)&&extra===undefined&&!emblems[id]&&possibleEmblems.includes(key)&&!units[id][2].includes(key))emblems[id]=key;
 }
 return {board,level,stars,emblems};
}
