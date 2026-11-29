"""Build an exact-identity candidate evidence index from the pinned CC BY 4.0 dataset."""
import csv, hashlib, io, json, pathlib, re, sys, zipfile
from collections import Counter, defaultdict
URL="https://zenodo.org/records/24099425/files/DDI_2026_final_data_files.zip?download=1"
MD5="38495f16b8a7ef5b9bc3c82005cde2e1"
DOI="https://doi.org/10.5281/zenodo.24099425"
def norm(s):
    return " ".join(s.strip().lower().split())
def main(archive, output):
    raw=pathlib.Path(archive).read_bytes()
    if hashlib.md5(raw).hexdigest()!=MD5:
        raise ValueError("Unexpected archive checksum")
    aliases=defaultdict(set)
    pairs={}
    n=0
    skipped=0
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        files=[x for x in z.namelist() if x.endswith("/ddi_pubchem_resolved_qc_with_atc.csv")]
        if len(files)!=1:
            raise ValueError("Unexpected archive structure")
        with z.open(files[0]) as stream:
            reader=csv.DictReader(io.TextIOWrapper(stream,encoding="utf-8-sig",newline=""))
            required={"drug1_ingredient","drug2_ingredient","drug1_standardized_name","drug2_standardized_name","drug1_cid","drug2_cid","interaction_label","source_interaction_id","sentence","zip_entry"}
            if not required.issubset(reader.fieldnames):
                raise ValueError("Unexpected CSV schema")
            for row in reader:
                n+=1
                ids=[row["drug1_cid"].strip(),row["drug2_cid"].strip()]
                if not all(re.fullmatch(r"[1-9]\d{0,11}",c) for c in ids):
                    skipped+=1
                    continue
                for i,c in enumerate(ids,1):
                    # Do not infer salt, route or product equivalence; keep only exact names in source.
                    for key in (f"drug{i}_ingredient", f"drug{i}_standardized_name"):
                        name=norm(row[key])
                        if name and len(name)<=180:
                            aliases[name].add(c)
                if ids[0]==ids[1]:
                    skipped+=1
                    continue
                pair="|".join(sorted(ids))
                item=pairs.setdefault(pair,{"n":0,"labels":Counter(),"example":[]})
                item["n"]+=1
                label=row["interaction_label"].strip() or "unspecified"
                item["labels"][label]+=1
                # Keep a small traceable example per pair; all rows count toward the index.
                if not item["example"]:
                    item["example"]=[row["source_interaction_id"],row["zip_entry"],row["sentence"][:700]]
    if not (140000<=n<=170000 and 5000<=len(pairs)<=7500):
        raise ValueError(f"Unexpected dataset coverage: rows={n}, pairs={len(pairs)}")
    mapping={k:sorted(v) for k,v in sorted(aliases.items())}
    result={"schema":1,"source":"Marwan Abu Taha, Alaa — Drug-Drug Interaction Dataset Derived from FDA 2026 DailyMed Drug Labels, v4 (2026-11-10)","doi":DOI,"license":"CC BY 4.0","archive_sha256":hashlib.sha256(raw).hexdigest(),"rows":n,"skipped":skipped,"pair_count":len(pairs),"aliases":mapping,"pairs":pairs}
    path=pathlib.Path(output); path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(result,ensure_ascii=False,separators=(",",":"),sort_keys=True),encoding="utf-8")
    print(json.dumps({k:result[k] for k in ["rows","skipped","pair_count","archive_sha256"]}|{"aliases":len(mapping),"ambiguous_aliases":sum(len(x)>1 for x in mapping.values()),"bytes":path.stat().st_size}))
if __name__=="__main__":
    main(*sys.argv[1:])
