const assert=require("node:assert/strict"),fs=require("node:fs"),api=require("../clinical/rxnorm-matcher.js");
const data=JSON.parse(fs.readFileSync(require("node:path").join(__dirname,"../clinical/rxnorm-index.json"),"utf8")),db=api.build(data);
let n=0;for(const row of data.entries){const m=api.search(db,row[2],row[2]);assert.ok(m.exact);assert.ok(m.rows.some(r=>r.id===row[0]));n++;}
assert.equal(api.search(db,"fictional_unknown_qz123","fictional_unknown_qz123").rows.length,0);
const brand=api.search(db,"Tylenol","Tylenol").rows.find(r=>r.type==="BN");assert.ok(brand);
const partial=api.search(db,"Tylenol 500 mg","Tylenol");assert.equal(partial.exact,false);assert.ok(partial.rows.some(r=>r.id===brand.id));
const generic=api.search(db,"acetaminophen","acetaminophen").rows.find(r=>r.type==="IN");assert.ok(generic);
const cat=[{id:0,name:"Paracetamol",ingredient:"Paracetamol",group:"Analgesic"},{id:1,name:"Local alias",ingredient:"Paracetamol",group:"Other",localReference:true},{id:2,name:"Combination",ingredient:"Paracetamol + Caffeine",group:"Combo"}];assert.deepEqual(api.options(generic,cat).map(x=>x.id),[0]);
assert.deepEqual(api.options({type:"BN",ingredients:["acetaminophen","caffeine"]},cat),[]);
assert.deepEqual(api.options({type:"SBD",ingredients:["acetaminophen"]},cat),[]);
console.log("RXNORM_REPORT "+JSON.stringify({total:n,counts:db.counts,brand,partial:partial.rows.length,brandsWithLinks:data.entries.filter(x=>x[1]==="BN"&&x[3].length).length}));
