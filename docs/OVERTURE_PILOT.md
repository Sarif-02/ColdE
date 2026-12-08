# Overture Places data-quality pilot

The [ten-market regional assessment](PRODUCTION_RECOVERY.md#business-directory-and-contact-feasibility) extends this five-city pilot with contact coverage by website evidence and staged database imports.

Release `2026-11-18.0`. Each sample covers a city-center box extending 0.008 degrees from the coordinates in `scripts/overture_pilot.py`. The five boxes have different physical areas. These counts measure records in those boxes. A national coverage rate would require a representative sample and an independent denominator.

| City | Place records | Categories incl. unclassified | Listed website | Email field present | Phone field present | Repeated name + rounded point |
|---|---:|---:|---:|---:|---:|---:|
| New York, US | 26,868 | 241 | 16,268 (60.5%) | 6,446 | 21,341 | 19 |
| Bristol, GB | 4,886 | 196 | 3,982 (81.5%) | 1,096 | 4,109 | 4 |
| Toronto, CA | 11,190 | 199 | 9,699 (86.7%) | 4,734 | 9,963 | 10 |
| Sydney, AU | 19,086 | 216 | 16,598 (87.0%) | 8,679 | 17,074 | 22 |
| Dubai, AE | 4,223 | 166 | 3,047 (72.2%) | 2,402 | 3,571 | 6 |

The full per-category counts are in `overture-pilot.json`. Across 66,253 records there were 61 excess rows sharing a basic category, normalized name and coordinates rounded to four decimals. This 0.092% figure is a candidate duplicate rate. Resolving entities across different names, brands or neighboring points needs independent review. No feature ID was duplicated within a category. Website counts include listed URLs of any type. Contact fields were counted within DuckDB, with no address export.

The final aggregate run took 111.79 seconds and read 55,460,867 bytes of Parquet ranges on this machine. STAC requests and HTTP overhead are additional. Runs used anonymous public reads and local compute. No cloud bill or nationwide cost estimate was measured. A transient remote read interruption during an earlier attempt led to bounded range retries in the script.

## Source freshness and existence

A separate deterministic snapshot took up to five records per selected taxonomy category and city, ordered by source ID. The resulting 172 records contained business metadata and source attribution. All 172 had at least one source update timestamp. Individual source updates ranged from 2014-11-22 to 2026-11-11. Release date and individual observation date serve different purposes. The application search adapter returned five attributed bakery records for each selected city from this real snapshot. Set OVERTURE_SNAPSHOT to a locally generated and approved extract to reproduce those searches.

For an existence spot check, select the first snapshot entry per city with a listed website outside the social and directory domains. These checks concern evidence of a business and city. They do not establish branch-coordinate accuracy, continuing operation of every branch, website ownership of every record, or a population accuracy rate.

| City | Selected record | Evidence |
|---|---|---|
| New York | Ole & Steen | The operator lists NYC bakeries. [Official site](https://oleandsteen.us/) |
| Toronto | Butter Baker | The operator advertises Toronto service and its Dundas café. [Official site](https://www.butter-baker.com/) |
| Sydney | Bourke Street Bakery | The supplied historic path was unavailable to the reviewer. The operator lists the Barangaroo branch at a newer URL. [Official branch page](https://www.bourkestreetbakery.com.au/location/barangaroo/) |
| Bristol | Great Bunnies Bakery | The listed site did not establish current operation. Directory listings alone were insufficient. Remains unconfirmed. |
| Dubai | Bake Your Cake | A branded online store was found. The sampled location was not independently established. [Store](https://www.bakeyourcake.ae/) |

The remaining five advertised countries have no measurements in this pilot. The open-data source licenses and deployment requirements are described in PROVIDER_COMPLIANCE.md.
