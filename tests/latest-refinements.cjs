const fs=require("node:fs");
const assert=require("node:assert/strict");
const c=fs.readFileSync("index.html","utf8");
const sc=c.match(/<script>([\s\S]*?)<\/script>/)[1];
const core=sc.slice(sc.indexOf("const catalog="),sc.indexOf("let meds=[];"))+sc.slice(sc.indexOf("const norm="),sc.indexOf("const FAMILY_KEY="))+sc.slice(sc.indexOf("function pilotClinical("),sc.indexOf("function pilotCG("));
const a=new Function(core+";return {catalog,prescriptionMatches,review,pilotClinical,components};")();
const p={age:14,weight:45,allergy:"",pregnant:"no",lactating:"no",egfr:null};
const cases=[
["Panadol 15mg/kg TID\nAdol 15mg/kg TID",{age:14,weight:45},"ct-ped-para-high","severe","4050"],
["Panadol 15mg/kg TID\nAdol",{age:5,weight:18},"ct-ped-para-partial","caution"],
["Panadol\nAdol",{age:5,weight:18},"!ct-ped-para-partial"],
["Panadol 15mg/kg TID\nAdol 15mg/kg TID",{age:5,weight:18},"ct-ped-para-high","severe","1620"],
["Panadol 15mg/kg TID",{age:14,weight:45},"!ct-ped-para-high"],
["Spironolactone\nPotassium chloride",{age:55,pilotK:5.8},"pilot-sp-k","severe","5.8 mmol/L"],
["Spironolactone\nPotassium chloride",{age:55,pilotK:4.2},"!pilot-sp-k"],
["Spironolactone",{age:55,pilotHighK:true},"pilot-sp-k","severe","marked high"],
["Panadol 15mg/kg TID\nAdol",{age:14,weight:null},"ct-ped-para-partial","caution"],
["Sotalol",{age:55,pilotK:3.2},"pilot-sot-k","severe"],
["Sotalol",{age:55,pilotK:4.2},"!pilot-sot-k"],
["Gabapentin",{age:55,pilotCrcl:25},"pilot-gaba-crcl","caution"],
["Metoclopramide",{age:55,pilotParkinson:true},"pilot-met-pd","severe"]
];
for(const [line,profile,id,level,fragment] of cases){
const ds=line.split("\n").map(n=>{const m=a.prescriptionMatches(n);assert.ok(!m.fuzzy&&m.items.length===1,n);return {...m.items[0],original:n};});
const alerts=[...a.review(ds,{...p,...profile}),...a.pilotClinical(ds,{...p,...profile},a.components)];
const match=alerts.find(x=>x.id===id.replace(/^!/,""));
assert.equal(!!match,!id.startsWith("!"),line+" "+id);
if(level)assert.equal(match.level,level);if(fragment)assert.ok(match.risk.includes(fragment),match.risk);
}
const e=require("../clinical/evidence-matcher.js");
assert.equal(e.hasAvoidanceSignal({labels:{avoid_drug_exposure:2}}),true);
assert.equal(e.hasAvoidanceSignal({labels:{contraindication:1}}),true);
assert.equal(e.hasAvoidanceSignal({labels:{monitor:100}}),false);
assert.equal(e.hasAvoidanceSignal({}),false);
assert.ok(c.includes('id="catalogCoverage"'));
assert.ok(!c.includes("923 catalog entries"));
console.log("REFINEMENTS_REPORT "+JSON.stringify({checks:cases.length+6,passed:cases.length+6,catalog:a.catalog.length}));
