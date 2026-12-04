import {search} from './planner-core.mjs';
self.onmessage=({data})=>{try{postMessage(search(data))}catch{postMessage({error:'Không chạy được phép ghép. Thử bỏ bớt điều kiện hoặc tải lại trang.'})}};
