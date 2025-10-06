import csv
import json
from pathlib import Path
from datetime import datetime, timezone
from typing import Any, List, Dict


def timestamp_suffix_utc() -> str:
    now = datetime.now(timezone.utc)
    return now.strftime("%Y%m%d_%H%M")


def load_csv(path: str) -> List[Dict[str, str]]:
    with open(path, newline='', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        return list(reader)


def save_json(obj: Any, path: str) -> None:
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=2, default=str)
