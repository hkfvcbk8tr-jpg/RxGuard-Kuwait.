/* Free official-reference lookup. Not a clinical interaction database. */
(function(root){
"use strict";
const sources=Object.freeze({
 rx:"https://rxnav.nlm.nih.gov/REST/rxcui.json",
 dm:"https://dailymed.nlm.nih.gov/dailymed/services/v2/spls.json",
 fda:"https://api.fda.gov/drug/label.json"
});
function ingredientName(x){const n=String(x||"").trim();if(!/^[A-Za-z][A-Za-z0-9 ()'.,-]{0,100}$/.test(n))return "";return /^paracetamol$/i.test(n)?"acetaminophen":n;}
function urls(name){
 const n=ingredientName(name);if(!n)throw Error("Select a recognized catalog ingredient");
 const q=encodeURIComponent(n);
 return {rx:sources.rx+"?search=0&name="+q,dm:sources.dm+"?drug_name="+q+"&pagesize=5",fda:sources.fda+"?search="+encodeURIComponent('openfda.generic_name:"'+n+'"')+"&limit=5",lact:"https://www.ncbi.nlm.nih.gov/books/?term="+encodeURIComponent(n+" LactMed"),daily:"https://dailymed.nlm.nih.gov/dailymed/search.cfm?query="+q,dd:"https://ddinter2.scbdd.com/",rxHome:"https://lhncbc.nlm.nih.gov/RxNav/"};
}
function parseRx(data){if(!data||!data.idGroup||typeof data.idGroup!=="object")throw Error("Unexpected RxNorm response");return (Array.isArray(data.idGroup.rxnormId)?data.idGroup.rxnormId:[]).filter(x=>/^\d+$/.test(String(x))).map(String);}
function parseDaily(data){if(!data||!Array.isArray(data.data))throw Error("Unexpected DailyMed response");return data.data.filter(x=>typeof x.title==="string"&&/^[0-9a-f-]{36}$/i.test(x.setid||"")).map(x=>({title:x.title,setid:x.setid,published:String(x.published_date||"")}));}
const fields={drug_interactions:"Drug interactions",contraindications:"Contraindications",warnings_and_cautions:"Warnings and precautions",boxed_warning:"Boxed warning",dosage_and_administration:"Dosage and administration",pregnancy:"Pregnancy",nursing_mothers:"Nursing mothers",pediatric_use:"Pediatric use",geriatric_use:"Geriatric use",use_in_specific_populations:"Specific populations"};
function parseFDA(data){if(!data||!Array.isArray(data.results))throw Error("Unexpected openFDA response");return data.results.filter(x=>/^[0-9a-f-]{36}$/i.test(x.set_id||"")).map(x=>({setid:x.set_id,date:String(x.effective_time||""),name:(x.openfda?.brand_name||x.openfda?.generic_name||[]).join(" / ")||"Label record",sections:Object.entries(fields).filter(([k])=>Array.isArray(x[k])&&x[k].some(y=>typeof y==="string"&&y.trim())).map(([k,v])=>({key:k,title:v,preview:x[k].filter(y=>typeof y==="string").join("\n").slice(0,1200)}))}));}
async function load(url,parser,fetcher,source){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),7000);
 try{const res=await fetcher(url,{signal:ctrl.signal,credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store"});if(res.status===404&&source==="fda")return {state:"not-found",items:[]};if(!res.ok)throw Error("HTTP "+res.status);const items=parser(await res.json());return {state:items.length?"found":"not-found",items};}catch(e){return {state:"unavailable",items:[],error:String(e.message||e)};}finally{clearTimeout(timer);}
}
async function lookup(name,fetcher=fetch){const u=urls(name);const [rx,dm,fda]=await Promise.all([load(u.rx,parseRx,fetcher,"rx"),load(u.dm,parseDaily,fetcher,"dm"),load(u.fda,parseFDA,fetcher,"fda")]);return {name:ingredientName(name),rx,dm,fda};}
function render(out,all){
 const names=[...new Set(all.filter(d=>!d.unknown&&!d.classOnly&&d.ingredient).flatMap(d=>d.ingredient.split(" + ")).map(ingredientName).filter(Boolean))].sort();
 if(!names.length)return;
 const e=(tag,t,cls)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;if(cls)n.className=cls;return n;};
 const link=(title,url)=>{const a=e("a",title);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a;};
 const box=e("details",undefined,"meta");box.append(e("summary","Official reference lookup (optional)"),e("p","Reference search only — not an automated clinical check. Select an ingredient to search US sources. Verify product, formulation and Kuwait labeling. No patient details are sent; only the selected ingredient name is sent to public APIs."));
 const sel=e("select");sel.setAttribute("aria-label","Ingredient for official reference search");for(const n of names){const o=e("option",n);o.value=n;sel.append(o);}
 const btn=e("button","Look up official sources","secondary");btn.type="button";const result=e("div");box.append(sel,btn,result);out.append(box);
 let generation=0;
 function links(n){const u=urls(n);result.append(e("p","Manual reference links:"));for(const [label,url] of [["DailyMed labels",u.daily],["LactMed search",u.lact],["RxNorm",u.rxHome],["DDInter (external reference; license restrictions apply)",u.dd]]){const p=e("p");p.append(link(label,url));result.append(p);}}
 sel.onchange=()=>{generation++;btn.disabled=false;result.replaceChildren();links(sel.value);};
 links(sel.value);
 btn.onclick=async()=>{const g=++generation,n=sel.value;btn.disabled=true;result.replaceChildren(e("p","Searching sources…"));try{const data=await lookup(n);if(g!==generation||!box.isConnected)return;result.replaceChildren();const state=(label,r)=>result.append(e("p",label+": "+(r.state==="found"?"records found":r.state==="not-found"?"no records returned — not a clinical clearance":"unavailable — use manual source link")));
 state("RxNorm exact name",data.rx);if(data.rx.items.length)result.append(e("p","RxCUI candidate(s): "+data.rx.items.join(", ")+" — not automatically assigned to a product."));
 state("DailyMed label index",data.dm);for(const x of data.dm.items){const p=e("p");p.append(link(x.title,"https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid="+x.setid));if(x.published)p.append(e("small"," "+x.published));result.append(p);}
 state("openFDA label index",data.fda);for(const x of data.fda.items){const p=e("p");p.append(link(x.name,"https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid="+x.setid));p.append(e("small"," "+x.date+" · available sections: "+(x.sections.map(y=>y.title).join(", ")||"not returned")));result.append(p);if(x.sections.length){const detail=e("details");detail.append(e("summary","Preview label sections (not clinical recommendations)"));for(const y of x.sections){detail.append(e("strong",y.title),e("p",y.preview+(y.preview.length===1200?"…":"")));}detail.append(e("p","Read the full current product label using the link above; excerpts may omit qualifications."));result.append(detail);}}
 result.append(e("p","openFDA is a reference index only; FDA advises against relying on it for medical care decisions. No record or section establishes safety."));
 links(n);
 }catch(err){if(g===generation&&box.isConnected){result.replaceChildren(e("p","Reference lookup failed; use manual links."));links(n);}}finally{if(g===generation)btn.disabled=false;}};
}
const api={ingredientName,urls,parseRx,parseDaily,parseFDA,lookup,render};
if(typeof module==="object"&&module.exports)module.exports=api;else root.rxguardOfficialRefs=api;
})(typeof globalThis!=="undefined"?globalThis:this);
