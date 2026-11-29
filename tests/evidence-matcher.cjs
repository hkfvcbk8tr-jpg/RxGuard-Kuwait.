const assert=require("node:assert/strict"), fs=require("node:fs"), api=require("../clinical/evidence-matcher.js");
const db=api.validate(JSON.parse(fs.readFileSync(require("node:path").join(__dirname,"../clinical/evidence-index.json"),"utf8")));
assert.equal(db.rows,155238);assert.equal(db.skipped,0);assert.equal(db.pair_count,5909);assert.equal(Object.keys(db.aliases).length,1542);
const reverse=new Map();for(const [n,ids] of Object.entries(db.aliases))if(ids.length===1&&!reverse.has(ids[0]))reverse.set(ids[0],n);
let checked=0;for(const [key,v] of Object.entries(db.pairs)){const [a,b]=key.split("|");if(!reverse.has(a)||!reverse.has(b))continue;const x={name:"A",ingredient:reverse.get(a)},y={name:"B",ingredient:reverse.get(b)};const m=api.match(db,[x,y]);assert.equal(m.hits.length,1);assert.equal(m.hits[0].key,key);assert.equal(m.hits[0].n,v.n);checked++;}
assert.equal(checked,db.pair_count);
const unknown={name:"unconfirmed",unknown:true},missing={name:"Unknown ingredient",ingredient:"unmapped xyz"};
assert.equal(api.match(db,[unknown,missing]).hits.length,0);assert.deepEqual(api.match(db,[unknown,missing]).unresolved,["unconfirmed"]);assert.deepEqual(api.match(db,[unknown,missing]).missing,["unmapped xyz"]);
assert.equal(api.identity({aliases:{"a":["1","2"]}},"a"),null);assert.equal(api.identity({aliases:{"paracetamol":["1"],"acetaminophen":["2"]}},"paracetamol"),null);
const examples=[["Warfarin","Sulfamethoxazole + Trimethoprim"],["Simvastatin","Clarithromycin"],["Dofetilide","Verapamil"],["Ciprofloxacin","Duloxetine"],["Paracetamol","Ibuprofen"],["Rivaroxaban","Phenytoin"]].map(([a,b])=>{const m=api.match(db,[{name:a,ingredient:a},{name:b,ingredient:b}]);return {a,b,hits:m.hits.map(h=>({ingredients:h.ingredients,n:h.n})),missing:m.missing};});
console.log(JSON.stringify({rows:db.rows,indexedPairs:db.pair_count,identityTests:checked,examples}));
