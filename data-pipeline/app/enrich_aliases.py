from typing import List, Dict
from .normalize import normalize_company
from .llm_client import generate_aliases
from .schema import AliasEntry


async def run_alias_enrichment(companies: List[Dict[str, str]]) -> List[AliasEntry]:
    results: List[AliasEntry] = []
    seen = set()
    for row in companies:
        canonical = (row.get('company_name') or '').strip()
        if not canonical:
            continue
        normalized = normalize_company(canonical)
        if normalized in seen:
            continue
        seen.add(normalized)
        entry = await generate_aliases(canonical)
        # normalize outputs minimally
        entry.normalized = normalized
        entry.aliases = sorted(set(entry.aliases))
        entry.regexes = sorted(set(entry.regexes))
        results.append(entry)
    return results
