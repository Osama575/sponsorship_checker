from typing import List, Dict
from datetime import datetime, timezone
from pathlib import Path
import subprocess
from .schema import CompanyRecord, SponsorshipList, AliasEntry, VisaEvidence
from .normalize import normalize_company
from .io import save_json, timestamp_suffix_utc


def short_git_sha() -> str:
    try:
        sha = subprocess.check_output(["git", "rev-parse", "--short", "HEAD"], text=True).strip()
        return sha
    except Exception:
        return "nogit"


def bake(companies: List[Dict[str, str]], aliases: List[AliasEntry], visa_map: Dict[str, VisaEvidence]) -> SponsorshipList:
    alias_by_canonical = {a.canonical: a for a in aliases}
    records: List[CompanyRecord] = []
    for row in companies:
        canonical = (row.get('company_name') or '').strip()
        if not canonical:
            continue
        alias = alias_by_canonical.get(canonical)
        normalized = normalize_company(canonical)
        ve = visa_map.get(canonical)
        if not alias or not ve:
            continue
        records.append(CompanyRecord(
            canonical=canonical,
            normalized=normalized,
            aliases=alias.aliases,
            regexes=alias.regexes,
            visa=ve
        ))

    sl = SponsorshipList(
        version=short_git_sha(),
        generated_at=datetime.now(timezone.utc),
        companies=records
    )

    ts = timestamp_suffix_utc()
    out_dir = Path('data-pipeline/out')
    out_dir.mkdir(parents=True, exist_ok=True)
    save_json(sl.model_dump(), out_dir / f"sponsorshipList_{ts}.json")
    save_json(sl.model_dump(), 'extension/public/sponsorshipList.json')
    return sl
