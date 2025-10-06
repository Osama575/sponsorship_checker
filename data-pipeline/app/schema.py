from pydantic import BaseModel, HttpUrl
from typing import List, Optional
from datetime import datetime

class AliasEntry(BaseModel):
    canonical: str
    normalized: str
    aliases: List[str] = []
    regexes: List[str] = []

class VisaEvidence(BaseModel):
    sponsors: Optional[bool]
    regions: List[str] = []
    visas: List[str] = []
    evidence_url: Optional[HttpUrl] = None
    snippet: Optional[str] = None
    last_checked: datetime

class CompanyRecord(BaseModel):
    canonical: str
    normalized: str
    aliases: List[str] = []
    regexes: List[str] = []
    visa: VisaEvidence

class SponsorshipList(BaseModel):
    version: str
    generated_at: datetime
    companies: List[CompanyRecord]
