"""Aggregate a release-pinned sample. No contact values or business addresses leave DuckDB."""
import argparse
from datetime import datetime, timezone
from concurrent.futures import ThreadPoolExecutor
import json
import time
import urllib.error
import urllib.request
from urllib.parse import urljoin

import duckdb
from fsspec.spec import AbstractFileSystem, AbstractBufferedFile


class RangeFile(AbstractBufferedFile):
    def _fetch_range(self, start, end):
        request = urllib.request.Request(self.fs.assets[self.path]['href'], headers={'Range': f'bytes={start}-{end-1}'})
        for attempt in range(3):
            if self.fs.bytes_read + end-start > 384 * 1024**2:
                raise RuntimeError('Pilot exceeded the 384 MiB transfer budget')
            try:
                with urllib.request.urlopen(request, timeout=25) as response:
                    if response.status != 206 or not response.headers['Content-Range'].startswith(f'bytes {start}-{end-1}/'):
                        raise RuntimeError('Source did not honor requested file range')
                    chunk = response.read(end-start)
                    self.fs.bytes_read += len(chunk)
                    if len(chunk) != end-start:
                        raise OSError('Incomplete range response')
                    return chunk
            except (urllib.error.URLError, OSError):
                if attempt == 2:
                    raise
                time.sleep(1+attempt)


class CatalogFiles(AbstractFileSystem):
    protocol = 'overture'
    def __init__(self, assets):
        super().__init__()
        self.assets = assets
        self.bytes_read = 0

    def modified(self, path):
        return datetime.strptime(RELEASE[:10], '%Y-%m-%d').replace(tzinfo=timezone.utc)

    def info(self, path, **kwargs):
        path = self._strip_protocol(path)
        return {'name':path, 'size':self.assets[path]['file:size'], 'type':'file'}

    def _open(self, path, mode='rb', **kwargs):
        return RangeFile(self,path,mode=mode,size=self.info(path)['size'],block_size=0,cache_type='none')


RELEASE = "2026-11-18.0"
# One small city-center bounding box in each market, not nationwide coverage.
CITIES = {"US/New York": (-74.006, 40.714), "GB/Bristol": (-2.594, 51.454),
          "CA/Toronto": (-79.383, 43.653), "AU/Sydney": (151.209, -33.868),
          "AE/Dubai": (55.271, 25.205)}

def get(url):
    with urllib.request.urlopen(url, timeout=25) as response:
        return json.load(response)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", required=True)
    parser.add_argument("--snapshot", help="Optional local sample of five places per category and city")
    args = parser.parse_args()
    snapshot = []
    started = time.monotonic()
    url = f"https://stac.overturemaps.org/{RELEASE}/places/catalog.json"
    theme = get(url)
    collection_url = urljoin(url,next(x["href"] for x in theme["links"] if x["rel"] == "child"))
    collection = get(collection_url)
    links = [urljoin(collection_url,x["href"]) for x in collection["links"] if x["rel"] == "item"]
    with ThreadPoolExecutor(max_workers=5) as pool:
        items = list(pool.map(get,links))
    db = duckdb.connect(config={"threads":2, "memory_limit":"500MB"})
    assets = {str(i):item["assets"]["aws"] for i,item in enumerate(items)}
    fs = CatalogFiles(assets)
    db.register_filesystem(fs)
    report = {"release":RELEASE, "half_width_degrees":0.008, "city_samples":{}}
    for place, (x,y) in CITIES.items():
        left,bottom,right,top = x-.008,y-.008,x+.008,y+.008
        urls = ["overture://"+str(n) for n,i in enumerate(items) if i["bbox"][0]<=right and i["bbox"][2]>=left and i["bbox"][1]<=top and i["bbox"][3]>=bottom]
        print(place, "reading", len(urls), "partitions", flush=True)
        result = db.execute("""
            SELECT coalesce(basic_category,'unclassified') category, count(*) records,
                count(distinct id) distinct_ids, count_if(len(websites)>0) with_website,
                count_if(len(emails)>0) with_email_field, count_if(len(phones)>0) with_phone_field,
                count(distinct lower(names.primary)) distinct_names,
                count(distinct (lower(names.primary),round(bbox.xmin,4),round(bbox.ymin,4))) name_coordinate_keys
            FROM read_parquet(?) WHERE bbox.xmin between ? and ? and bbox.ymin between ? and ?
            GROUP BY 1 ORDER BY 2 desc,1""",[urls,left,right,bottom,top]).fetchall()
        report["city_samples"][place] = [dict(zip(["category","records","ids","websites","email_fields","phone_fields","names","name_coordinate_keys"],r)) for r in result]
        if args.snapshot:
            sample = db.execute("""
                WITH places AS (SELECT id,names.primary AS name,taxonomy.primary AS category, websites, sources
                  FROM read_parquet(?) WHERE bbox.xmin BETWEEN ? AND ? AND bbox.ymin BETWEEN ? AND ?)
                SELECT * FROM places WHERE category IN ('bakery','restaurant','cafe','coffee_shop','dentist','gym','hair_salon','florist') AND name IS NOT NULL
                QUALIFY row_number() OVER (PARTITION BY category ORDER BY id) <= 5 ORDER BY category,id""",[urls,left,right,bottom,top]).fetchall()
            labels = {'bakery':'Bakery','restaurant':'Restaurant','coffee_shop':'Cafe','cafe':'Cafe','dentist':'Dentist','gym':'Gym','hair_salon':'Salon','florist':'Florist'}
            country, city = place.split('/')
            for record_id,name,category,websites,sources in sample:
                attribution = sorted({s['dataset'] for s in (sources or []) if s.get('dataset')})
                snapshot.append(dict(id=record_id,name=name,category=labels[category],country=country,city=city,
                                     websites=websites or [],release=RELEASE,attribution='Overture Maps · '+', '.join(attribution),sources=sources))
            with open(args.snapshot,'w',encoding='utf-8') as f:
                json.dump(snapshot,f,default=str)
        report["transferred_bytes"] = fs.bytes_read
        report["elapsed_seconds"] = round(time.monotonic()-started,2)
        with open(args.output,"w",encoding="utf-8") as f:
            json.dump(report,f,indent=2)
        print(place,sum(r[1] for r in result),flush=True)

if __name__ == "__main__":
    main()
