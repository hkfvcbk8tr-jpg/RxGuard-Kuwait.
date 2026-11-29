const assert=require("node:assert/strict"),api=require("../clinical/official-references.js");
(async()=>{
let count=0;const test=(x)=>{assert.ok(x);count++};
test(api.ingredientName("Paracetamol")==="acetaminophen");test(api.ingredientName("unknown\npatient")==="");test(api.urls("Paracetamol").rx.includes("search=0&name=acetaminophen"));test(api.urls("Warfarin").lact.includes("Warfarin%20LactMed"));test(api.parseRx({idGroup:{rxnormId:["123","invalid"]}}).join()==="123");test(api.parseRx({idGroup:{}}).length===0);
const id="12345678-1234-1234-1234-123456789abc";
test(api.parseDaily({data:[{title:"EXAMPLE LABEL",setid:id,published_date:"2026-01-01"}]}).length===1);
test(api.parseDaily({data:[{title:"BAD",setid:"javascript:alert(1)"}]}).length===0);
test(api.parseFDA({results:[{set_id:id,openfda:{generic_name:["EXAMPLE"]},drug_interactions:["example"],dosage_and_administration:["example"]}]} )[0].sections.length===2);
let sent=[];const response=async url=>{sent.push(url);return {ok:true,status:200,json:async()=>url.includes("rxnav")?{idGroup:{rxnormId:["123"]}}:url.includes("dailymed")?{data:[{title:"LABEL",setid:id}]}:{results:[{set_id:id,openfda:{generic_name:["EXAMPLE"]}}]}}};
let x=await api.lookup("Paracetamol",response);test(x.rx.state==="found"&&x.dm.state==="found"&&x.fda.state==="found");test(sent.length===3&&sent.every(u=>u.includes("acetaminophen")));test(sent.every(u=>!u.includes("patient")));
x=await api.lookup("Warfarin",async()=>{throw Error("network")});test([x.rx,x.dm,x.fda].every(y=>y.state==="unavailable"));
x=await api.lookup("Warfarin",async()=>({ok:false,status:404}));test(x.fda.state==="not-found"&&x.dm.state==="unavailable");
x=await api.lookup("Warfarin",async()=>({ok:true,status:200,json:async()=>({unexpected:true})}));test([x.rx,x.dm,x.fda].every(y=>y.state==="unavailable"));
console.log(JSON.stringify({total:count,fail:[]}));
})().catch(e=>{console.error(e);process.exit(1)});
