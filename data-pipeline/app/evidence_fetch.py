from typing import Optional
import httpx
import trafilatura


async def fetch_text(url: str, timeout: int = 30) -> Optional[str]:
    try:
        async with httpx.AsyncClient(timeout=timeout, follow_redirects=True) as client:
            r = await client.get(url)
            r.raise_for_status()
            return trafilatura.extract(r.text)
    except Exception:
        return None
