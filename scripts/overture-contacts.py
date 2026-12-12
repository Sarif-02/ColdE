"""Prepare general-role candidates for a reviewed extract. Write SQL only to the operator-selected file."""
import argparse
import json
import re
from pathlib import Path
from urllib.parse import urljoin
from concurrent.futures import ThreadPoolExecutor
import duckdb
from overture_pilot import CatalogFiles, get


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("region", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--category", required=True)
    parser.add_argument("--extended",action="store_true",help="Include additional general and multilingual aliases for review on migration 21+")
    args = parser.parse_args()
    aliases="info|hello|contact|office|reception|bookings|reservations|support|sales|team|enquiries|inquiries"
    if args.extended:
        aliases+="|booking|reservation|events|catering|restaurant|dining|general|enquiry|inquiry|customer[.]?service|service|kontakt|bonjour|accueil|resa|reservierung|hallo|enquire|contactus|mail"

    if args.output.suffix != '.sql' or args.region.resolve() == args.output.resolve():
        parser.error('Use a separate private .sql output file')
    region = json.loads(args.region.read_bytes())
    release = region["release"]
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}\.\d+", release):
        parser.error("Invalid regional release")
    places = {p["id"]: p for p in region["places"] if p["category"] == args.category}
    if not 0 < len(places) <= 10000:
        parser.error("Choose a category from a bounded region")
    box = region["bbox"]
    catalog = f"https://stac.overturemaps.org/{release}/places/catalog.json"
    collection = urljoin(catalog, next(l["href"] for l in get(catalog)["links"] if l["rel"] == "child"))
    links = [urljoin(collection,l["href"]) for l in get(collection)["links"] if l["rel"] == "item"]
    with ThreadPoolExecutor(max_workers=4) as pool:
        items = list(pool.map(get,links))
    assets = {str(i): obj["assets"]["aws"] for i,obj in enumerate(items)
              if obj["bbox"][0] <= box[2] and obj["bbox"][2] >= box[0]
              and obj["bbox"][1] <= box[3] and obj["bbox"][3] >= box[1]}
    fs = CatalogFiles(assets,skip_instance_cache=True)
    with duckdb.connect(config={"threads":2,"memory_limit":"500MB"}) as db:
        db.register_filesystem(fs)
        rows = db.execute("""select id,names.primary,sources,len(emails)>0,
          list_filter(emails, lambda e: regexp_full_match(lower(trim(e)),
          ?))
          from read_parquet(?) where id in (select unnest(?)) and bbox.xmin between ? and ? and bbox.ymin between ? and ?
          qualify row_number() over(partition by id order by version desc)=1""",
          ["("+aliases+")@[a-z0-9.-]+[.][a-z]{2,}",["overture://"+k for k in assets],list(places),box[0],box[2],box[1],box[3]]).fetchall()
    candidates = []
    flags = []
    for ident,name,sources,has_email,roles in rows:
        if name != places[ident]["name"]:
            continue
        flags.append({"id":ident,"email_field":bool(has_email),"role_field":bool(roles)})
        # With multiple field sources the per-address attribution is ambiguous.
        overrides = [s for s in sources if 'email' in (s.get('property') or '').lower()]
        attribution = overrides or [s for s in sources if s.get('property') == '']
        if len(attribution)!=1:
            continue
        source=attribution[0]
        if (source.get("property") not in ("","/emails") or source.get("dataset")!="meta"
                or source.get("license")!="CDLA-Permissive-2.0" or not source.get("record_id")):
            continue
        for address in sorted(set(e.lower().strip() for e in roles or [])):
            if len(address)>254 or address.split("@")[1] in {"gmail.com","yahoo.com","outlook.com","hotmail.com","icloud.com"}:
                continue
            if ".." in address or any(not part or part.startswith("-") or part.endswith("-") for part in address.split("@")[1].split(".")):
                continue
            candidates.append(dict(id=ident,name=name,email=address,country=region["country"],
                city_key=region["city"].lower(),release=release,category=args.category,dataset="meta",
                license=source["license"],source_record=str(source["record_id"]),source_date=source.get("update_time")))
    payload=json.dumps(candidates,default=str,ensure_ascii=False).replace("'","''")
    sql="""set standard_conforming_strings=on;
insert into public.colde_overture_contacts(country,city_key,release,id,email,dataset,license,source_record,source_date)
select p.country,p.city_key,p.release,p.id,c.email,c.dataset,c.license,c.source_record,c.source_date
from jsonb_to_recordset('"""+payload+"""'::jsonb) c(country text,city_key text,release text,id text,name text,category text,email text,dataset text,license text,source_record text,source_date timestamptz)
join public.colde_overture_places p using(country,city_key,release,id)
where p.name=c.name and p.category=c.category and exists(select from jsonb_array_elements(p.sources) s
where s->>'dataset'=c.dataset and s->>'license'=c.license and s->>'record_id'=c.source_record)
on conflict do nothing;"""
    args.output.write_text(sql,encoding="utf-8")
    args.output.with_suffix(".coverage.json").write_text(json.dumps(flags),encoding="utf-8")
    print(len(rows),"matched records,",len(candidates),"sourced role addresses")


if __name__ == "__main__":
    main()
