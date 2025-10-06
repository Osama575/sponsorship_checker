import json
import time
from pathlib import Path
from typing import Dict
import httpx
from .config import settings
from .schema import AliasEntry, VisaEvidence
from .normalize import normalize_company

CACHE_DIR = Path(settings.cache_dir)
CACHE_DIR.mkdir(parents=True, exist_ok=True)


def _cache_path(prefix: str, key: str) -> Path:
    return CACHE_DIR / f"{prefix}_{key}.json"


def _read_cache(prefix: str, key: str) -> Dict | None:
    p = _cache_path(prefix, key)
    if p.exists():
        try:
            return json.loads(p.read_text(encoding='utf-8'))
        except Exception:
            return None
    return None


def _write_cache(prefix: str, key: str, data: Dict) -> None:
    p = _cache_path(prefix, key)
    p.write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')


async def _post_openai(messages: list, temperature: float = 0.0) -> Dict:
    headers = {
        "Authorization": f"Bearer {settings.openai_api_key}",
        "Content-Type": "application/json"
    }
    
    payload = {
        "model": settings.openai_model,
        "messages": messages,
        "temperature": temperature,
        "response_format": {"type": "json_object"}
    }
    
    async with httpx.AsyncClient(timeout=settings.http_timeout) as client:
        for attempt in range(settings.retries):
            try:
                r = await client.post(
                    f"{settings.openai_base_url}/chat/completions",
                    headers=headers,
                    json=payload
                )
                r.raise_for_status()
                response = r.json()
                content = response["choices"][0]["message"]["content"]
                return json.loads(content)
            except Exception as e:
                if attempt == settings.retries - 1:
                    raise RuntimeError(f"OpenAI API request failed: {e}")
                time.sleep(2 ** attempt)
    raise RuntimeError("OpenAI API request failed")


async def generate_aliases(canonical: str) -> AliasEntry:
    norm = normalize_company(canonical)
    cache = _read_cache("aliases", norm)
    if cache:
        return AliasEntry(**cache)

    from .prompts import get_alias_prompt
    messages = get_alias_prompt(canonical)
    data = await _post_openai(messages)
    _write_cache("aliases", norm, data)
    return AliasEntry(**data)


async def extract_visa(evidence_text: str) -> VisaEvidence:
    key = str(abs(hash(evidence_text)))
    cache = _read_cache("visa", key)
    if cache:
        return VisaEvidence(**cache)

    from .prompts import get_visa_prompt
    messages = get_visa_prompt(evidence_text)
    data = await _post_openai(messages)
    _write_cache("visa", key, data)
    return VisaEvidence(**data)
