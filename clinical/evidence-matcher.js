/* Supplementary evidence matching, not a validated clinical alert database. */
(function(root){
"use strict";
const DOI="https://doi.org/10.5281/zenodo.24099425";
function norm(s){return String(s||"").trim().toLowerCase().replace(/\s+/g," ");}
const synonyms={"paracetamol":"acetaminophen","rifampicin":"rifampin","adrenaline":"epinephrine","noradrenaline":"norepinephrine"};
function identity(db,name){
 const n=norm(name),direct=db.aliases[n],alternate=synonyms[n]&&db.aliases[synonyms[n]];
 if(direct&&direct.length!==1||alternate&&alternate.length!==1)return null;
 if(direct&&alternate&&direct[0]!==alternate[0])return null;
 const ids=direct||alternate;
 return ids&&ids.length===1?ids[0]:null;
}
function validate(db){
 if(!db||db.schema!==1||db.doi!==DOI||db.license!=="CC BY 4.0"||!Number.isInteger(db.rows)||db.rows<140000||db.rows>170000||!db.aliases||!db.pairs||!Number.isInteger(db.pair_count)||Object.keys(db.pairs).length!==db.pair_count||db.pair_count<5000||db.pair_count>7500)throw Error("Unexpected evidence dataset");
 for(const [k,v] of Object.entries(db.aliases)){if(!k||!Array.isArray(v)||!v.length||v.some(c=>!/^[1-9]\d{0,11}$/.test(c)))throw Error("Invalid identity index");}
 let rowCount=0;
 for(const [k,v] of Object.entries(db.pairs)){if(!/^[1-9]\d{0,11}\|[1-9]\d{0,11}$/.test(k)||!v||!Number.isInteger(v.n)||v.n<1||!v.labels||!Array.isArray(v.example)||v.example.length!==3||v.example.some(x=>typeof x!=="string")||Object.values(v.labels).some(n=>!Number.isInteger(n)||n<1)||Object.values(v.labels).reduce((s,n)=>s+n,0)!==v.n)throw Error("Invalid evidence pair");rowCount+=v.n;}
 if(!Number.isInteger(db.skipped)||db.skipped<0||rowCount+db.skipped!==db.rows)throw Error("Evidence row count mismatch");
 return db;
}
function match(db,all){
 const entries=all.filter(x=>x&&!x.unknown&&!x.classOnly&&x.ingredient).map((d,i)=>({i,name:d.name,components:String(d.ingredient).split(" + ").map(name=>({name,cid:identity(db,name)}))}));
 const missing=[...new Set(entries.flatMap(x=>x.components.filter(c=>!c.cid).map(c=>c.name)))].sort();
 const unresolved=all.filter(x=>x.unknown||x.classOnly||!x.ingredient).map(x=>x.name);
 const found=new Map();
 let examined=0;
 for(let i=0;i<entries.length;i++)for(let j=i+1;j<entries.length;j++){
 const a=entries[i],b=entries[j];
 for(const x of a.components)for(const y of b.components){
 if(!x.cid||!y.cid||x.cid===y.cid)continue;
 examined++;
 const key=[x.cid,y.cid].sort().join("|"),row=db.pairs[key];
 if(!row)continue;
 const hit=found.get(key)||{key,ingredients:[x.name,y.name],n:row.n,labels:row.labels,example:row.example,products:[]};
 const products=a.name+" + "+b.name;if(!hit.products.includes(products))hit.products.push(products);
 found.set(key,hit);
 }}
 return {hits:[...found.values()].sort((a,b)=>a.key.localeCompare(b.key)),missing,unresolved,examined};
}
let pending=null;
function load(fetcher=fetch){
 if(!pending)pending=(async()=>{const r=await fetcher("clinical/evidence-index.json",{credentials:"omit"});if(!r.ok)throw Error("HTTP "+r.status);return validate(await r.json());})().catch(e=>{pending=null;throw e;});
 return pending;
}
function pairKey(s){const p=String(s||"").split(" + ");return p.length===2?p.map(norm).sort().join("|"):null;}
function withLocalCoverage(hits,alerts=[]){
 const known=new Set(alerts.flatMap(a=>[a.title,...(a.affectedTitles||[])]).map(pairKey).filter(Boolean));
 return hits.map(h=>({...h,localMatch:h.products.some(p=>known.has(pairKey(p)))})).sort((a,b)=>Number(a.localMatch)-Number(b.localMatch)||a.key.localeCompare(b.key));
}
function hasAvoidanceSignal(h){return Object.keys(h.labels||{}).some(k=>k==="avoid_drug_exposure"||k==="contraindication");}
function render(out,all,alerts=[]){
 const e=(tag,t,cls)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;if(cls)n.className=cls;return n;};
 const panel=e("details",undefined,"meta"),summary=e("summary","Additional label evidence — loading…");
 panel.append(summary,e("p","Supplemental computational evidence, not an assessed interaction severity or a safety clearance. Original labeling and pharmacist judgment are required."));
 const body=e("div");panel.append(body);out.append(panel);
 load().then(db=>{
 if(!panel.isConnected)return;
 const m=match(db,all),hits=withLocalCoverage(m.hits,alerts),uncovered=hits.filter(h=>!h.localMatch).sort((a,b)=>Number(hasAvoidanceSignal(b))-Number(hasAvoidanceSignal(a)));
 summary.textContent="Additional label evidence — "+m.hits.length+" candidate pair(s)"+(uncovered.length?" · "+uncovered.length+" not matched to a local pair alert":"");
 if(uncovered.length){
  const notice=e("div",undefined,"notice");notice.setAttribute("role","status");
  const empty=out.querySelector(".noAlertsResult"),flagged=uncovered.filter(hasAvoidanceSignal);
  notice.append(e("strong",empty?"No matched local alerts — additional evidence requires review":"Review additional evidence — clinical significance not confirmed"),e("p",uncovered.length+" research candidate pair(s): "+uncovered.slice(0,3).map(h=>h.ingredients.join(" + ")).join("; ")+(uncovered.length>3?" · more in details":"")),e("p","These matches are not confirmed clinical interactions or severity ratings. Review the original label and use a validated reference."));
  if(flagged.length)notice.append(e("p",flagged.length+" candidate(s) have an avoidance/contraindication research label — prioritize source verification; not a clinical determination."));
  const b=e("button","Open evidence details","secondary");b.type="button";b.onclick=()=>{panel.open=true;panel.scrollIntoView({block:"nearest"});};notice.append(b);
  if(empty){out.insertBefore(notice,empty);empty.remove();}else out.insertBefore(notice,panel);
 }
 if(m.missing.length||m.unresolved.length)summary.textContent+=" · coverage incomplete";
 body.append(e("p",db.pair_count.toLocaleString()+" indexed chemical pairs · "+(db.rows-db.skipped).toLocaleString()+" indexed evidence records. "+m.examined+" cross-product ingredient comparisons made."));
 if(m.missing.length||m.unresolved.length)body.append(e("p","Not mapped / not identified: "+[...m.missing,...m.unresolved].join(", ")+". No external evidence check for these entries."));
 if(!m.hits.length)body.append(e("p","No matching candidate in this dataset. This does not rule out interactions."));
 for(const h of hits){const row=e("details"),title=e("summary",h.ingredients.join(" + ")+" — "+h.n+" evidence record(s)");row.append(title,e("p",h.localMatch?"An exact product-pair alert already appears above; evidence is supplemental.":"No exact local pair alert — pharmacist reference review needed."),e("p","Products: "+h.products.join(" / ")),e("p","Research labels (not severity): "+Object.keys(h.labels).join(", ")),e("p","Example source excerpt (may be incomplete or context-dependent): "+h.example[2]),e("p","Source record: "+h.example[0]+" · SPL file: "+h.example[1]));
 for(const name of h.ingredients){const a=e("a","Find current label: "+name);a.href="https://dailymed.nlm.nih.gov/dailymed/search.cfm?query="+encodeURIComponent(name);a.target="_blank";a.rel="noopener noreferrer";const p=e("p");p.append(a);row.append(p);}body.append(row);}
 const p=e("p","Source: "+db.source+". Adapted as an exact-identity candidate index. ");const a=e("a","Dataset and full evidence");a.href=DOI;a.target="_blank";a.rel="noopener noreferrer";p.append(a);body.append(p);
 const lic=e("a","CC BY 4.0");lic.href="https://creativecommons.org/licenses/by/4.0/";lic.target="_blank";lic.rel="noopener noreferrer";body.append(lic);
 }).catch(()=>{if(panel.isConnected){summary.textContent="Additional label evidence — unavailable";body.replaceChildren(e("p","External dataset unavailable. Only the existing local rules were checked; no additional evidence clearance."));}});
}
const api={norm,identity,validate,match,withLocalCoverage,hasAvoidanceSignal,load,render};
if(typeof module==="object"&&module.exports)module.exports=api;else{root.rxguardEvidence=api;load().catch(()=>{});}
})(typeof globalThis!=="undefined"?globalThis:this);
