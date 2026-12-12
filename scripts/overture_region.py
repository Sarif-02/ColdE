"""Build bounded, release-pinned regional Places extracts. Contact values stay inside DuckDB."""
import argparse
import json
import math
import re
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urljoin

import duckdb
from overture_pilot import CatalogFiles, CITIES, RELEASE, get


MARKETS = {**CITIES, 'NZ/Auckland': (174.764, -36.849), 'DE/Berlin': (13.405, 52.520),
           'FR/Paris': (2.352, 48.857), 'SG/Singapore': (103.851, 1.289),
           'ZA/Cape Town': (18.424, -33.925)}
LABELS = {'bakery': 'Bakery', 'restaurant': 'Restaurant', 'coffee_shop': 'Cafe',
          'cafe': 'Cafe', 'dentist': 'Dentist', 'gym': 'Gym', 'hair_salon': 'Salon', 'florist': 'Florist'}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--market', metavar='CC/City', action='append', required=True)
    parser.add_argument('--center', type=float, nargs=2, metavar=('LONGITUDE', 'LATITUDE'),
                        help='Center of one new regional extract. The bounding box extends 0.008 degrees in each direction.')
    parser.add_argument('--bbox', type=float, nargs=4, metavar=('WEST','SOUTH','EAST','NORTH'),
                        help='Use a bounded custom region for one CC/City.')
    parser.add_argument('--release', default=RELEASE, help='Pinned Overture release YYYY-MM-DD.N')
    parser.add_argument('--import-origin', help='After extraction, import each market into this explicit Supabase origin using the operator environment.')
    parser.add_argument('--output-dir', type=Path, required=True)
    args = parser.parse_args()
    markets = dict(MARKETS)
    if args.center:
        if (len(args.market) != 1 or not re.fullmatch(r"[A-Z]{2}/[\w .,'’()-]{1,80}", args.market[0])
                or '..' in args.market[0] or not all(math.isfinite(n) for n in args.center)
                or abs(args.center[0]) > 179.992 or abs(args.center[1]) > 89.992):
            parser.error('Supply one CC/City and a valid longitude and latitude for its bounding box.')
        markets[args.market[0]] = args.center
    if not re.fullmatch(r'\d{4}-\d{2}-\d{2}[.]\d+',args.release):
        parser.error('Supply a valid release identifier')
    if args.bbox:
        w,s,e,n=args.bbox
        if (args.center or len(args.market)!=1 or not re.fullmatch(r"[A-Z]{2}/[\w .,'’()-]{1,80}",args.market[0])
                or '..' in args.market[0] or not (-180<=w<e<=180 and -90<=s<n<=90)
                or e-w>0.25 or n-s>0.25):
            parser.error('Supply one valid CC/City and a bounding box up to 0.25 degrees per side')
        markets[args.market[0]]=((w+e)/2,(s+n)/2)
    if any(m not in markets for m in args.market):
        parser.error('Supply --center LONGITUDE LATITUDE for a new city.')
    args.output_dir.mkdir(parents=True, exist_ok=True)
    url = f'https://stac.overturemaps.org/{args.release}/places/catalog.json'
    catalog = get(url)
    coll = urljoin(url, next(link['href'] for link in catalog['links'] if link['rel'] == 'child'))
    links = [urljoin(coll, link['href']) for link in get(coll)['links'] if link['rel'] == 'item']
    with ThreadPoolExecutor(max_workers=4) as pool:
        items = list(pool.map(get, links))
    for market in dict.fromkeys(args.market):
        country, city = market.split('/')
        x, y = markets[market]
        west, south, east, north = box = args.bbox or [x-.008, y-.008, x+.008, y+.008]
        assets = {str(i): item['assets']['aws'] for i, item in enumerate(items)
                  if item['bbox'][0] <= east and item['bbox'][2] >= west
                  and item['bbox'][1] <= north and item['bbox'][3] >= south}
        print(market, 'reading', len(assets), 'partitions', flush=True)
        fs = CatalogFiles(assets, skip_instance_cache=True)
        with duckdb.connect(config={'threads': 2, 'memory_limit': '500MB'}) as db:
            db.register_filesystem(fs)
            rows = db.execute("""
                SELECT id, names.primary, taxonomy.primary, bbox.xmin, bbox.ymin,
                       websites, socials, sources, coalesce(len(emails)>0,false), coalesce(len(phones)>0,false),
                       coalesce(len(list_filter(emails, lambda e: regexp_full_match(lower(trim(e)),
                         '(info|hello|contact|office|reception|bookings|reservations|support|sales|team|enquiries|inquiries)@[^ @]+[.][^ @]+')))>0,false)
                FROM read_parquet(?) WHERE bbox.xmin BETWEEN ? AND ? AND bbox.ymin BETWEEN ? AND ?
                  AND taxonomy.primary IN (SELECT unnest(?)) AND names.primary IS NOT NULL
                  AND operating_status IS DISTINCT FROM 'permanently_closed'
                QUALIFY row_number() OVER (PARTITION BY id ORDER BY version DESC) = 1
                ORDER BY id LIMIT 10001
            """, [['overture://'+key for key in assets], west, east, south, north, list(LABELS)]).fetchall()
        if not 0 < len(rows) <= 10000:
            raise ValueError('Market empty or exceeds the regional import limit')
        meta = dict(country=country, city=city, release=args.release, bbox=box, catalog=url)
        records = [dict(id=i, name=n, category=LABELS[c], lon=lon, lat=lat,
                        urls=(web or [])+(social or []), sources=src or [], email_field=em, phone_field=ph, role_field=role)
                   for i,n,c,lon,lat,web,social,src,em,ph,role in rows]
        dest = args.output_dir / (country+'-'+city.lower().replace(' ','-')+'-'+args.release+'.json')
        subprocess.run(['node', str(Path(__file__).with_name('overture-pack.mjs')), str(dest)],
                       input=json.dumps(dict(meta=meta, records=records), default=str).encode(), check=True)
        print(market, len(rows), 'places;', fs.bytes_read, 'source bytes', flush=True)
        if args.import_origin:
            subprocess.run(['node', str(Path(__file__).with_name('import-overture.mjs')),
                            str(dest), args.import_origin], check=True, timeout=180)


if __name__ == '__main__':
    main()
