const { chromium } = require("playwright");
const assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({headless:true});
 const results=[],errors=[],network=[],started=Date.now();
 const cases=[
 ["Warfarin","Bactrim",{},"HIGH / URGENT"],
 ["Simvastatin","Clarithromycin",{},"HIGH / URGENT","Simvastatin + Clarithromycin"],
 ["","Dofetilide+Verapamil",{},"HIGH / URGENT","Dofetilide + Verapamil"],
 ["","Ciprofloxacin+Duloxetine",{},"HIGH / URGENT","Ciprofloxacin + Duloxetine"],
 ["","Rivaroxaban+Phenytoin",{},"HIGH / URGENT","Rivaroxaban + Phenytoin"],
 ["","Panadol Brufen",{},"No matched alerts"],
 ["","Crestor",{pregnant:"yes"},"HIGH / URGENT"],
 ["","Panadol",{age:"5",weight:"18"},"No matched alerts"],
 ["","Dapsone",{g6pd:true},"HIGH / URGENT"],
 ["","Augmentin",{allergy:"penicillin"},"HIGH / URGENT"],
 ["","Augmentin",{},"No matched alerts"],
 ["","Panadol 2g BID",{},"HIGH / URGENT"],
 ["","Panadol 15mg/kg TID",{age:"4",weight:"15"},"225 mg"],
 ["","Panadol 15mg/kg TID + Adol 15mg/kg TID",{age:"5",weight:"18"},"HIGH / URGENT"],
 ["","Amoxicillin",{allergy:"amoxicillin throat swelling"},"HIGH / URGENT"],
 ["","Warfarin،Bactrim",{},"HIGH / URGENT"],
 ["","Losartan+HCTZ+Ibuprofen",{},"HIGH / URGENT"],
 ["","Adol+Fevadol",{},"Duplicate active ingredient"],
 ["","Panadol Cold & Flu+Panadol",{},"Incomplete medication identification"],
 ["","Jardiance",{lactating:"yes"},"HIGH / URGENT"],
 ["","Methotrexate 10mg daily",{},"HIGH / URGENT"],
 ["","Panadol 500mg BID or TID",{},"Conflicting frequency"],
 ["","Cefuroxime",{allergy:"penicillin SJS"},"HIGH / URGENT"],
 ["","Doxycycline",{age:"4"},"Doxycycline"],
 ["","Nitrofurantoin",{pregnant:"yes",weeks:"39"},"HIGH / URGENT"],
 ["","Warfarin+Bactrim+unknownmed",{},"HIGH / URGENT"],
 ["","Cefuroxime",{allergy:"penicillin nausea"},"Allergy not identified"],
 ["","Panadol+Loratadine",{},"No matched alerts"],
 ["","Panadol 1g TID+Tylenol 500mg TID",{},"HIGH / URGENT"],
 ["","Apixaban+Phenytoin",{},"HIGH / URGENT"],
 ["","Paracetamol 1g TID",{},"No matched alerts"],
 ["","Paxlovid+Amiodarone",{},"HIGH / URGENT"],
 ["","Retin-A",{pregnant:"yes"},"HIGH / URGENT"],
 ["","Tarka+Bisoprolol",{},"HIGH / URGENT"],
 ["","Cefuroxime",{allergy:"penicillin throat swelling"},"Cefuroxime"],
 ["","Warfarin.Bactrim",{},"HIGH / URGENT"],
 ["","Panadol 1g QID",{age:"76",weight:"42"},"Low body weight"],
 ["","Panadol 15mg/kg/dose TID",{age:"4",weight:"15"},"225 mg"],
 ["","Amoxicillin 25mg/kg BID",{age:"4",weight:"16"},"Dose"],
 ["","Metformin",{ckd:true,egfr:"22"},"HIGH / URGENT"],
 ["","Panadol 500mg ½ tablet TID",{},"Dose verification"],
 ["","Panadol 500mg twice daily TID",{},"Conflicting frequency"],
 ["","Augmentin",{"allergy":"allergic to penicillin (anaphylaxis)"},"HIGH / URGENT"],
 ["","Amoxicillin",{"allergy":"amoxicillin: skin peeling"},"HIGH / URGENT"],
 ["","Augmentin",{"allergy":"حساسية من بنسلين تورم الحلق"},"HIGH / URGENT"],
 ["","Calpol+Adol",{},"Duplicate active ingredient"],
 ["","Klavox",{"allergy":"penicillin"},"HIGH / URGENT"],
 ["","Megamox",{"allergy":"amoxicillin throat swelling"},"HIGH / URGENT"],
 ["","Panadol+Brufen",{},"Review additional evidence"],
 ["","Panadol 15mg/kg/day",{"age":"4","weight":"15"},"Confirm whether mg/kg"],
 ["Warfarin","Flagyl",{},"HIGH / URGENT"],
 ["Warfarin","Brufen",{},"HIGH / URGENT"],
 ["Warfarin","Aspirin",{},"HIGH / URGENT"],
 ["Warfarin","Fluconazole",{},"HIGH / URGENT"],
 ["Methotrexate","Bactrim",{},"HIGH / URGENT"],
 ["Lithium","Brufen",{},"HIGH / URGENT"],
 ["Lithium","Ramipril",{},"HIGH / URGENT"],
 ["Lithium","Hydrochlorothiazide",{},"HIGH / URGENT"],
 ["Digoxin","Amiodarone",{},"CAUTION"],
 ["Citalopram","Clarithromycin",{},"HIGH / URGENT"],
 ["Domperidone","Clarithromycin",{},"HIGH / URGENT"],
 ["Spironolactone","Bactrim",{},"HIGH / URGENT"],
 ["Ramipril","Losartan",{},"CAUTION"],
 ["Clopidogrel","Omeprazole",{},"CAUTION"],
 ["Levothyroxine","Calcium carbonate",{},"CAUTION"],
 ["Levothyroxine","Ferrous sulfate",{},"CAUTION"],
 ["Doxycycline","Calcium carbonate",{},"CAUTION"],
 ["Ciprofloxacin","Ferrous sulfate",{},"CAUTION"],
 ["Seroquel","Clarithromycin",{},"HIGH / URGENT"],
 ["Tacrolimus","Clarithromycin",{},"HIGH / URGENT"],
 ["","Ciprofloxacin+Tizanidine",{},"HIGH / URGENT"],
 ["","Eliquis+Brufen",{},"HIGH / URGENT"],
 ["","Lantus+Toujeo",{},"CAUTION"],
 ["","Morphine+Lyrica",{},"HIGH / URGENT"],
 ["","Warfarin",{"pregnant":"yes"},"HIGH / URGENT"],
 ["","Roaccutane",{"pregnant":"yes"},"HIGH / URGENT"],
 ["","Finasteride",{"pregnant":"yes"},"HIGH / URGENT"],
 ["","Metoclopramide",{"age":"0.5"},"HIGH / URGENT"],
 ["","Loperamide",{"age":"1"},"HIGH / URGENT"],
 ["","Bactrim",{"age":"0.05"},"HIGH / URGENT"],
 ["","Forxiga",{"pregnant":"yes"},"HIGH / URGENT"],
 ["","Nitrofurantoin",{"ckd":true,"egfr":"20"},"HIGH / URGENT"],
 ["","Propranolol",{"asthma":true},"HIGH / URGENT"],
 ["","Depakine+Meropenem",{},"HIGH / URGENT"],
 ["","Ondansetron+Amiodarone",{},"HIGH / URGENT"],
 ["","Zocor+Ritonavir",{},"HIGH / URGENT"],
 ["","Panadol | 1000 mg x 3/day oral",{"age":"4","weight":"16"},"HIGH / URGENT"],
 ["","Bactrim",{"allergy":"sulfa"},"HIGH / URGENT"],
 ["","Promethazine",{"age":"1"},"HIGH / URGENT"],
 ["","Timolol eye drops",{"asthma":true},"HIGH / URGENT"],
 ["","Brufen | 600 mg x 3/day oral",{"age":"4","weight":"16"},"HIGH / URGENT"],
 ["","Methotrexate 10mg weekly",{},"No matched alerts"],
 ["","Panadol 15mg/kg TID",{"age":"4","weight":"15"},"225 mg"],
 ["","Crestor",{"pregnant":"no"},"No matched alerts"],
 ["","Jardiance",{"lactating":"no"},"No matched alerts"],
 ["","Panadol 500mg 1/2 tablet TID",{},"Dose verification"],
 ["","Xyzal",{},"No matched alerts"],
 ["","Pariet",{},"No matched alerts"],
 ["","Galvus Met+Metformin",{},"Duplicate active ingredient"],
 ["","Galvusmet",{},"No matched alerts"]
 ];
 for(const mobile of [false,true]){
 const context=await browser.newContext(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}:{viewport:{width:1366,height:900}});
 // Block all telemetry submissions from this fictional test, do not pollute production analytics.
 await context.route("https://script.google.com/**",r=>r.abort());
 const page=await context.newPage();
 page.setDefaultTimeout(6000);
 page.on("pageerror",e=>errors.push({mobile,error:e.message}));
 page.on("response",r=>{if(r.url().includes("evidence-index.json"))network.push({mobile,url:r.url(),status:r.status()});});
 await page.goto("https://rxguard-kuwait.onrender.com/",{waitUntil:"domcontentloaded",timeout:60000});
 await page.waitForFunction(()=>!!window.rxguardEvidence,{timeout:20000});
 await page.locator("#previewRx").waitFor({state:"visible"});
 for(const [current,rx,p,expected,pair] of cases){
 try{
 await page.locator("#clear").click();
 const clean=await page.evaluate(()=>["age","weight","allergy","weeks","egfr","currentText","rxText"].every(id=>document.getElementById(id).value==="")&&["pregnant","lactating"].every(id=>document.getElementById(id).value==="unknown")&&["g6pd","crohn","htn","diabetes","ckd","hf","asthma"].every(id=>!document.getElementById(id).checked)&&document.getElementById("results").hidden);
 await page.locator("#currentText").fill(current);
 await page.locator("#rxText").fill(rx);
 for(const [k,v] of Object.entries(p)){
 if(["weight","egfr","g6pd","ckd","crohn","htn","diabetes","hf","asthma"].includes(k)&&!(await page.locator("#healthDetails").getAttribute("open")!==null))await page.locator("#healthDetails > summary").click();
 const l=page.locator("#"+k);if(typeof v==="boolean")await l.setChecked(v);else if(["pregnant","lactating"].includes(k))await l.selectOption(v);else await l.fill(v);
 }
 const t=Date.now();
 if(!mobile&&results.length%2===0)await page.locator("#rxText").press("Control+Enter");else await page.locator("#previewRx").click();
 await page.locator("#results").waitFor({state:"visible",timeout:5000});
 const checkMs=Date.now()-t;
 const panel=page.locator("#results details").filter({has:page.locator("summary", {hasText:/Additional label evidence/})}).first();
 await page.waitForFunction(()=>Array.from(document.querySelectorAll("#results summary")).some(x=>/^Additional label evidence — (?:\d+ candidate|unavailable)/.test(x.textContent)),{timeout:12000});
 const evidenceMs=Date.now()-t;
 const top=await panel.locator("summary").first().textContent();
 const body=await page.locator("#results").textContent();
 const evidenceBody=await panel.textContent();const candidateOk=!pair||evidenceBody.toLowerCase().includes(pair.toLowerCase());
 results.push({mobile,rx,current,clean,expected,pass:body.toLowerCase().includes(expected.toLowerCase())&&candidateOk,checkMs,evidenceMs,evidence:top,body:body.slice(0,750)});
 }catch(e){results.push({mobile,rx,current,error:e.message.slice(0,400)});}
 }
 await page.screenshot({path:mobile?"rxguard-mobile.png":"rxguard-desktop.png",fullPage:true});
 await context.close();
 }
 await browser.close();
 const by=[false,true].map(mobile=>{const r=results.filter(x=>x.mobile===mobile),ms=r.filter(x=>x.checkMs!==undefined).map(x=>x.checkMs).sort((a,b)=>a-b);return {mobile,total:r.length,passed:r.filter(x=>x.pass).length,resetPassed:r.filter(x=>x.clean).length,medianMs:ms[Math.floor(ms.length/2)],p95Ms:ms[Math.floor(ms.length*.95)],evidenceAvailable:r.filter(x=>x.evidence&&!x.evidence.includes("unavailable")).length};});
 const report={by,errors,network,failures:results.filter(x=>!x.pass||!x.clean),examples:results.filter(x=>!x.mobile).slice(0,6),elapsed:Date.now()-started};
 require("node:fs").writeFileSync("browser-report.json",JSON.stringify({report,results},null,2));
 console.log("BROWSER_REPORT "+JSON.stringify(report));
})().catch(e=>{console.error(e);process.exit(1)});
