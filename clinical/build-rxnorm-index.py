"""Import public-domain RxNorm current prescribable names, with explicit source relations."""
import csv, zipfile, hashlib, json, pathlib, sys
from collections import defaultdict, Counter
MD5="cd240fc9655dcd2cb54b1e185f3d8702"
path=pathlib.Path(sys.argv[1])
if hashlib.md5(path.read_bytes()).hexdigest()!=MD5: raise SystemExit("RxNorm archive checksum mismatch")
def get(z,filename):
    names=[n for n in z.namelist() if n.rsplit("/",1)[-1]==filename]
    if len(names)!=1: raise ValueError(f"Expected exactly one {filename}: {names}")
    return z.open(names[0])
import io
def rows(z,filename):
    with get(z,filename) as raw:
        yield from csv.reader(io.TextIOWrapper(raw,encoding="utf-8"),delimiter="|")
concepts={}
with zipfile.ZipFile(path) as z:
    for r in rows(z,"RXNCONSO.RRF"):
        if len(r)<18: raise ValueError("Unexpected CONSO schema")
        if r[11]!="RXNORM" or r[16]!="N" or r[1]!="ENG": continue
        if r[12] not in {"IN","PIN","MIN","BN","SCD","SBD","GPCK","BPCK"}: continue
        entry=(r[12],r[14])
        if r[0] in concepts and concepts[r[0]]!=entry: raise ValueError("Conflicting normalized concept name")
        concepts[r[0]]=entry
    links=defaultdict(set)
    for r in rows(z,"RXNREL.RRF"):
        if len(r)<16: raise ValueError("Unexpected REL schema")
        # Prescribable subset REL SUPPRESS is blank for unsuppressed source relations; endpoints are separately active-filtered.
        if r[10]!="RXNORM" or r[14] not in ("N",""): continue
        a,b,rel=r[0],r[4],r[7] # relation direction RXCUI2 -> RXCUI1
        if a not in concepts or b not in concepts: continue
        at,bt=concepts[a][0],concepts[b][0]
        if bt=="BN" and at=="IN" and rel=="tradename_of": links[b].add(a)
        if at=="BN" and bt=="IN" and rel=="has_tradename": links[a].add(b)
        if bt=="BN" and at=="PIN" and rel=="has_precise_ingredient": links[b].add(a)
        if at=="BN" and bt=="PIN" and rel=="precise_ingredient_of": links[a].add(b)
        if bt=="MIN" and at in ("IN","PIN") and rel=="has_part": links[b].add(a)
        if at=="MIN" and bt in ("IN","PIN") and rel=="part_of": links[a].add(b)
entries=sorted([[c,t,n,sorted(links[c])] for c,(t,n) in concepts.items()],key=lambda x:(x[2].casefold(),x[0]))
counts=Counter(x[1] for x in entries)
assert len(entries)>15000 and counts["IN"]>1000 and counts["BN"]>1000,(len(entries),counts)
assert any(x[1]=="BN" and x[2].casefold()=="tylenol" and "161" in x[3] for x in entries), "Expected NLM brand-ingredient relation absent"
assert sum(x[1]=="BN" and bool(x[3]) for x in entries)>1000, "Unexpected brand coverage"
result={"schema":1,"release":"2026-11-02","source":"https://www.nlm.nih.gov/research/umls/rxnorm/docs/prescribe.html","archive_md5":MD5,"counts":dict(counts),"entries":entries}
output=pathlib.Path(sys.argv[2]);output.parent.mkdir(parents=True,exist_ok=True)
output.write_text(json.dumps(result,ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")
print(json.dumps({"total":len(entries),"counts":dict(counts),"brands_with_explicit_links":sum(x[1]=="BN" and bool(x[3]) for x in entries),"sample":[x for x in entries if x[2].casefold() in ("tylenol","acetaminophen","warfarin","eliquis","advil")],"bytes":output.stat().st_size}))
