/* NLM RxNorm terminology: identification assistance, not independent clinical coverage. */
(function(root){
"use strict";
const norm=s=>String(s||"").trim().toLowerCase().replace(/\s+/g," ");
function build(data){
 if(!data||data.schema!==1||data.release!=="2026-11-02"||!Array.isArray(data.entries)||data.entries.length<15000)throw Error("Invalid terminology release");
 const byId=new Map(),byName=new Map(),counts={};
 for(const a of data.entries){
 if(!Array.isArray(a)||a.length!==4||!/^\d+$/.test(a[0])||!["IN","PIN","MIN","BN","SCD","SBD","GPCK","BPCK"].includes(a[1])||typeof a[2]!=="string"||!Array.isArray(a[3])||byId.has(a[0]))throw Error("Invalid terminology record");
 byId.set(a[0],a);const k=norm(a[2]);if(!byName.has(k))byName.set(k,[]);byName.get(k).push(a);counts[a[1]]=(counts[a[1]]||0)+1;
 }
 for(const a of byId.values())for(const id of a[3])if(!["IN","PIN"].includes(byId.get(id)?.[1]))throw Error("Invalid ingredient relation");
 for(const [k,v] of Object.entries(counts))if(data.counts[k]!==v)throw Error("Count mismatch");
 return {byId,byName,counts,total:byId.size};
}
function search(db,raw,base){
 const exact=db.byName.get(norm(raw))||[];
 // A stripped dosage/strength name is a candidate, not an exact product match.
 const fallback=(!exact.length&&norm(base)!==norm(raw))?db.byName.get(norm(base))||[]:[];
 return {exact:!!exact.length,rows:(exact.length?exact:fallback).map(a=>({id:a[0],type:a[1],name:a[2],ingredients:a[1]==="IN"?[a[2]]:a[3].map(id=>db.byId.get(id)[2])}))};
}
const synonyms={"acetaminophen":"paracetamol","rifampin":"rifampicin","epinephrine":"adrenaline","norepinephrine":"noradrenaline"};
function options(row,catalog){
 if(!["IN","BN"].includes(row.type)||row.ingredients.length!==1)return [];
 const n=norm(row.ingredients[0]),names=[n,synonyms[n]].filter(Boolean);
 const result=new Map();
 for(const d of catalog){if(d.localReference||!names.includes(norm(d.ingredient)))continue;const key=d.ingredient+"|"+d.group;if(!result.has(key)||norm(d.name)===norm(d.ingredient))result.set(key,d);}
 return [...result.values()];
}
let pending;
function load(){
 if(!pending)pending=fetch("clinical/rxnorm-index.json",{credentials:"omit",referrerPolicy:"no-referrer"}).then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.json()}).then(build).catch(e=>{pending=null;throw e});
 return pending;
}
function render(box,line,base,catalog,choose){
 const make=(tag,t)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;return n;};
 const panel=make("div");box.append(panel);
 load().then(db=>{
 if(!panel.isConnected)return;
 const m=search(db,line,base);
 if(!m.rows.length){panel.append(make("small","No exact name in the NLM terminology index; confirm the package."));return;}
 panel.append(make("strong","NLM RxNorm — "+(m.exact?"exact name":"base-name candidate")));
 for(const row of m.rows.slice(0,8)){
 const entry=make("div");entry.className="previewrow";
 entry.append(make("strong",row.name+" · "+row.type),make("small","RxCUI "+row.id+" · "+(row.ingredients.length?"Linked ingredient candidate(s): "+row.ingredients.join(" + "):"No explicit ingredient link in this index")));
 const link=make("a","View NLM record");link.href="https://rxnav.nlm.nih.gov/REST/rxcui/"+encodeURIComponent(row.id)+"/allrelated.json";link.target="_blank";link.rel="noopener noreferrer";entry.append(link);
 // User selects a known local ingredient and must verify strength, route, release and full formulation independently.
 // Never auto-confirm or extend clinical rules to an unverified drug.
 const addOptions=(candidate,target)=>{for(const d of options(candidate,catalog)){const b=make("button","Verify and use "+d.ingredient+" · "+d.group);b.type="button";b.className="secondary";b.onclick=()=>choose(d.id);target.append(b);}};
 addOptions(row,entry);
 if(row.type==="BN"&&!row.ingredients.length){
 const b=make("button","Check linked ingredients at NLM");b.type="button";b.className="secondary";
 const result=make("div");b.onclick=async()=>{b.disabled=true;result.textContent="Loading linked concepts…";const c=new AbortController(),timer=setTimeout(()=>c.abort(),7000);try{
 const r=await fetch("https://rxnav.nlm.nih.gov/REST/rxcui/"+encodeURIComponent(row.id)+"/related.json?rela=tradename_of+has_precise_ingredient",{signal:c.signal,credentials:"omit",referrerPolicy:"no-referrer"});
 if(!r.ok)throw Error("HTTP "+r.status);
 const j=await r.json(),g=j.relatedGroup?.conceptGroup;if(!Array.isArray(g))throw Error("Invalid response");
 const ing=[...new Set(g.filter(x=>x.tty==="IN").flatMap(x=>Array.isArray(x.conceptProperties)?x.conceptProperties:[]).filter(x=>typeof x.name==="string"&&/^\d+$/.test(x.rxcui)).map(x=>x.name))];
 const precise=[...new Set(g.filter(x=>x.tty==="PIN").flatMap(x=>Array.isArray(x.conceptProperties)?x.conceptProperties:[]).filter(x=>typeof x.name==="string").map(x=>x.name))];
 result.replaceChildren(make("small","NLM linked ingredient candidates: "+(ing.join(" + ")||"none")+(precise.length?" · precise ingredients: "+precise.join(" + "):"")+". Verify all ingredients and route against the actual label; relation lookup may be incomplete."));
 // No automatic or direct clinical selection from an incomplete live relation lookup.
 }catch(e){result.textContent="Linked ingredient lookup unavailable; verify package or NLM record manually.";}finally{clearTimeout(timer);b.disabled=false;}};
 entry.append(b,result);
 }
 panel.append(entry);
 }
 if(m.rows.length>8)panel.append(make("small","Additional matches exist; verify the exact product in NLM."));
 panel.append(make("small","US terminology only; not evidence of Kuwait registration or clinical validation. Verify formulation, route and active ingredients. A brand may have multiple formulations. Unselected entries remain unassessed."));
 }).catch(()=>{if(panel.isConnected)panel.append(make("small","NLM terminology unavailable. Existing screening rules are unchanged."));});
}
const api={build,search,options,load,render};
if(typeof module==="object"&&module.exports)module.exports=api;else root.rxguardRxNorm=api;
})(typeof globalThis!=="undefined"?globalThis:this);
