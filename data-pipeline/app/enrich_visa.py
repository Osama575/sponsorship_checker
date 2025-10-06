from typing import List, Dict
from datetime import datetime, timezone
from .schema import VisaEvidence
from .llm_client import extract_visa
from .evidence_fetch import fetch_text


async def run_visa_enrichment(companies: List[Dict[str, str]]) -> Dict[str, VisaEvidence]:
    results: Dict[str, VisaEvidence] = {}
    for row in companies:
        canonical = (row.get('company_name') or '').strip()
        if not canonical:
            continue
        url = (row.get('evidence_url') or '').strip() or None
        text = await fetch_text(url) if url else None
        if not text:
            ve = VisaEvidence(sponsors=None, regions=[], visas=[], evidence_url=url, snippet=None, last_checked=datetime.now(timezone.utc))
            results[canonical] = ve
            continue
        ve = await extract_visa(text)
        ve.evidence_url = url
        ve.last_checked = datetime.now(timezone.utc)
        results[canonical] = ve
    return results
