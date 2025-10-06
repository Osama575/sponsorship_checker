import re
import unicodedata

SUFFIX_RE = re.compile(r"\b(inc|llc|ltd|plc|gmbh|s\.a\.|s\.p\.a\.|oy|ab|kk|pty ltd|corp|co|company|holdings?)\b", re.I)
GENERIC_RE = re.compile(r"\b(the|and|international|group)\b", re.I)


def normalize_company(name: str) -> str:
    if not name:
        return ""
    # lowercase, strip diacritics
    s = unicodedata.normalize('NFKD', name).encode('ascii', 'ignore').decode('ascii')
    s = s.lower()
    # remove punctuation except &
    s = re.sub(r"[^\w\s&]", " ", s)
    # drop corporate suffixes and generic words
    s = SUFFIX_RE.sub(" ", s)
    s = GENERIC_RE.sub(" ", s)
    # collapse spaces
    s = re.sub(r"\s+", " ", s).strip()
    return s
