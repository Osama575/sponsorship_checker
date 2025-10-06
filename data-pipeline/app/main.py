import asyncio
import argparse
from pathlib import Path
from .io import load_csv, save_json, timestamp_suffix_utc
from .enrich_aliases import run_alias_enrichment
from .enrich_visa import run_visa_enrichment
from .bake_json import bake


async def ingest(csv_path: str):
    rows = load_csv(csv_path)
    aliases = await run_alias_enrichment(rows)
    visa_map = await run_visa_enrichment(rows)

    ts = timestamp_suffix_utc()
    out_dir = Path('data-pipeline/out')
    out_dir.mkdir(parents=True, exist_ok=True)

    save_json([a.model_dump() for a in aliases], out_dir / f"companies_aliases_{ts}.json")
    save_json({k: v.model_dump() for k, v in visa_map.items()}, out_dir / f"companies_visa_{ts}.json")

    bake(rows, aliases, visa_map)


def main():
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest='cmd')
    p_ingest = sub.add_parser('ingest')
    p_ingest.add_argument('--csv', required=True)
    args = parser.parse_args()

    if args.cmd == 'ingest':
        asyncio.run(ingest(args.csv))
    else:
        parser.print_help()


if __name__ == '__main__':
    main()
