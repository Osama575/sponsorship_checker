import os
from dataclasses import dataclass
from dotenv import load_dotenv

load_dotenv()

@dataclass
class Settings:
    openai_api_key: str = os.getenv("OPENAI_API_KEY", "")
    openai_model: str = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
    openai_base_url: str = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1")
    http_timeout: int = int(os.getenv("HTTP_TIMEOUT", "60"))
    retries: int = int(os.getenv("RETRIES", "3"))
    cache_dir: str = os.getenv("CACHE_DIR", ".cache")
    max_companies_per_batch: int = int(os.getenv("MAX_COMPANIES_PER_BATCH", "50"))
    enable_evidence_fetch: bool = os.getenv("ENABLE_EVIDENCE_FETCH", "true").lower() == "true"
    output_dir: str = os.getenv("OUTPUT_DIR", "out")
    public_dir: str = os.getenv("PUBLIC_DIR", "../extension/public")

settings = Settings()
