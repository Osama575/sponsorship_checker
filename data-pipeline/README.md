# Data Pipeline

Daily batch pipeline to ingest the UK sponsors CSV, enrich with LLM-generated aliases and visa tagging, and emit timestamped JSON artifacts. All times are UTC.

Run:

uv run -m app.main ingest --csv path/to/companies.csv
