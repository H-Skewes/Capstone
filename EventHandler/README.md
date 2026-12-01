# Event Handler

Phishing Spot - AI Phishing Agent

## Purpose

The inbox event handler is responsible for processing
reported phishing emails, extracting relevant security
information, and converting the extracted data into JSON
for the next component in the analysis pipeline.

## Implemented Features

- Extract email message ID, sender, subject, body,
  and received timestamp.
- Normalize sender email addresses.
- Extract sender domains.
- Convert HTML email bodies into plain text.
- Extract embedded and plain-text URLs.
- Remove duplicate URLs.
- Extract attachment metadata.
- Extract email headers.
- Handle missing email fields.
- Reject invalid event input types.
- Convert extracted email data into JSON.

## Component Structure

- src/models/email.py
  - Defines the structure of extracted email data.
- src/utils/email_utils.py
  - Contains email extraction and processing functions.
- src/handlers/inbox_event_handler.py
  - Processes incoming email data and returns JSON.
- tests/test_inbox_event_handler.py
  - Contains automated unit tests.
- tests/test_phising_email.json
  - Contains simulated phishing email data.
- requirements-dev.txt
  - Contains development and testing dependencies.

## Environment Setup

Python 3.12 was used during development and testing.

From the EventHandler directory, run:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-dev.txt
```

The extraction and JSON conversion functionality uses
Python's standard library and does not require external
runtime dependencies.

## Running Tests

From the EventHandler directory, run:

```bash
python -m pytest tests/ -v --cov=src.utils.email_utils --cov=src.models.email --cov=src.handlers.inbox_event_handler --cov-report=term-missing --cov-fail-under=80
```

## Test Results

Testing completed on December 1, 2026.

| Module | Statements | Coverage |
|---|---:|---:|
| email.py | 14 | 100% |
| email_utils.py | 61 | 100% |
| inbox_event_handler.py | 9 | 100% |
| Total | 84 | 100% |

- Total tests: 18
- Passed: 18
- Failed: 0
- Required coverage: 80%
- Achieved statement coverage: 100%

## JSON Output and Data Handoff

The handle_inbox_event() function accepts a Microsoft
Graph-style email dictionary and returns a JSON string.

The output contains the following fields:

- message_id
- sender
- subject
- body
- received_time
- sender_domain
- urls
- has_attachments
- attachments
- headers

Example usage:

```python
import json
from pathlib import Path
from src.handlers.inbox_event_handler import handle_inbox_event

email_data = json.loads(
    Path("tests/test_phising_email.json").read_text()
)

result = handle_inbox_event(email_data)

print(json.dumps(json.loads(result), indent=4))
```

The resulting JSON is intended to be passed to the
Event Hub component for further processing.

## Current Limitations

- Testing has been performed using simulated email data.
- Live Microsoft Graph email retrieval has not been
  verified by this component.
- Attachment metadata is extracted, but attachment
  contents are not scanned.
- The component returns JSON but does not directly
  transmit data to Azure Event Hubs.
- Compatibility with the downstream component requires
  integration testing.

## Future Development

Threat intelligence API integrations are planned for
the second semester of the capstone project.

These include:

- VirusTotal
- WhoisXML
- Microsoft Defender

The extracted email information will support these
integrations during future development.

