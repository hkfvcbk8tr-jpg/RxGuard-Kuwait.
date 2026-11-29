// RxGuard anonymous reporting adapter. No endpoint configured until owner deploys backend.
(function(){
 const endpoint=''; // Set to verified Apps Script /exec URL after deployment; no secrets here.
 if(!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint))return;
 let lastKey='',lastAt=0;
 function safeName(v){
  const s=String(v||'').normalize('NFKC').trim().replace(/\s+/g,' ');
  return s.length>=2&&s.length<=60&&/^[\p{L}][\p{L}\p{M} .'-]*$/u.test(s)&&!/\b(?:patient|name|phone|mobile|civil|id|address|dob|mrn|hospital|email)\b|المريض|اسم المريض|المدني|هاتف|عنوان/i.test(s)?s:'';
 }
 const parent=document.querySelector('#previewRx')?.parentElement;if(!parent)return;
 const note=document.createElement('div');note.style.cssText='font-size:12px;color:inherit;margin:6px 0 12px;line-height:1.4';
 note.textContent='Anonymous check totals and unrecognized medicine names are recorded for improvement. Do not enter patient-identifying information. No full prescriptions or patient profiles are sent.';
 const link=document.createElement('a');link.href=endpoint;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Report an Issue / Feedback';link.style.cssText='display:inline-block;margin-top:6px;text-decoration:underline';
 note.append(link);parent.insertAdjacentElement('afterend',note);
 window.rxguardRecordCheck=function(all,alerts){
  try{
   if(!Array.isArray(all)||!all.length)return;
   const key=JSON.stringify(all.map(d=>[d.name,d.original,d.role]).sort());const now=Date.now();
   if(key===lastKey&&now-lastAt<10000)return;lastKey=key;lastAt=now;
   const unresolved=all.filter(d=>d.unknown||d.classOnly||d.group==='OTC cough/cold example');
   const names=[...new Set(unresolved.filter(d=>d.unknown).map(d=>safeName(typeof namePart==='function'?namePart(d.original||d.name):d.name)).filter(Boolean))].slice(0,10);
   const payload={type:'check',id:crypto.randomUUID(),alert:alerts.some(a=>a.id!=='para-total-incomplete'&&a.id!=='sh-structured-dose'&&a.id!=='cl2-cet-dose'||a.level==='severe'),unresolved:unresolved.length>0,unknownNames:names};
   fetch(endpoint,{method:'POST',mode:'no-cors',credentials:'omit',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(payload),keepalive:true}).catch(()=>{});
  }catch(e){}
 };
})();
