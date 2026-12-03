# Dashboard Event Hubs extractor

Consumes **analyzed phishing results**, not raw inbox emails. Python 3.10+.
The schema below is a proposed dashboard contract; confirm the analysis producer
uses these field names before connecting a live hub.

```json
{
  "event_id": "analysis-17",
  "type": "analysis.completed",
  "timestamp": "2026-12-02T10:00:00Z",
  "data": {
    "case": {
      "message_id": "mail-4",
      "verdict": "phishing",
      "risk_score": 92,
      "reasons": ["SPF failed"]
    }
  }
}
```

Required: stable nonempty `event_id`; ISO 8601 `timestamp` (or `occurred_at`)
with timezone; `case_id`, `id` or `message_id` in the result; `verdict` of
`phishing`, `suspicious` or `safe`; numeric `risk_score` from 0 to 100.
The result can be flat, inside `data`/`payload`, or inside its `case` object.
All result fields, including analysis evidence, are retained in `event.data`.

From `Dashboard/backend`:

```powershell
python -m pip install -r requirements.txt
python -B -m unittest discover -s tests -v
```

Configure process environment variables using `.env.example`; this module does
not load `.env` automatically. Set the Event Hub connection string and hub name.
Use a dedicated dashboard consumer group. Durable Blob checkpoints are optional:
set both storage settings or leave both unset. Without durable checkpoints,
restarts replay retained events from the beginning.

## Persistence integration

The repository's case service is empty and database connector is unfinished.
This extractor therefore accepts an explicit handler and does not automatically
start inside FastAPI. Wire it to the real persistence service when available:

```python
import asyncio
from app.services.event_hub_extractor import EventHubExtractor

# persist_analysis must be supplied by your case/database service.
# It accepts a PhishingEvent, commits the write, and raises on failure.
asyncio.run(EventHubExtractor().run(persist_analysis))
```

Handlers may be synchronous or asynchronous and must deduplicate using `event_id`.
A batch is checkpointed only after all its results have been validated and all
handlers have succeeded. Invalid results or persistence failures block that
partition for the rest of the consumer run, preventing later batches from
checkpointing past a failure. Fix the cause and restart the consumer to replay.
Other partitions continue independently. Result bodies are never logged.

Tests use local payloads and mocked checkpoint calls, without Azure credentials.
Live Azure connectivity and database persistence are not verified by these tests.
