SYSTEM_PROMPT = (
    "You are a deterministic information extraction assistant. Always return STRICT JSON matching the provided schema. Do not include commentary."
)

ALIASES_USER_PROMPT = (
    "Task: Given a company canonical name, produce common aliases and safe, case-insensitive regex patterns that match the company in text without matching unrelated contexts.\n\n"
    "Rules:\n"
    "- Include abbreviations, brand forms, common misspellings, punctuation variants.\n"
    "- Avoid generic words alone (e.g., \"apple\" fruit). Use word boundaries or qualifiers in regex.\n"
    "- Prefer anchored word boundaries: \\b, allow optional punctuation and spaces.\n"
    "- Keep regex RE2-compatible. No catastrophic backtracking.\n\n"
    "Input:\ncanonical: \"{CANONICAL}\"\n\n"
    "Output JSON schema:\n{\n  \"canonical\": \"string\",\n  \"aliases\": [\"string\", ...],\n  \"regexes\": [\"string\", ...]\n}\n"
)

VISA_USER_PROMPT = (
    "Task: Determine if the employer provides visa sponsorship based on the supplied evidence text (policy/careers page). Be conservative: if unclear, sponsors=null.\n\n"
    "Return strict JSON:\n{\n  \"sponsors\": true | false | null,\n  \"regions\": [\"US\" | \"UK\" | \"EU\" | \"CA\" | \"AU\" | \"Other\"...],\n  \"visas\": [\"H-1B\", \"TN\", \"O-1\", \"Skilled Worker\", ...],\n  \"snippet\": \"short evidence quote (<= 300 chars)\"\n}\n\n"
    "Notes:\n- Positive: visa sponsorship phrases or specific visas.\n- Negative: must be authorized without sponsorship, no sponsorship.\n- If region-specific, populate regions accordingly.\n"
)

def get_alias_prompt(canonical: str) -> list:
    return [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": ALIASES_USER_PROMPT.format(CANONICAL=canonical)}
    ]

def get_visa_prompt(evidence_text: str) -> list:
    return [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": f"{VISA_USER_PROMPT}\n\nEvidence text:\n{evidence_text}"}
    ]
