
# Event Handler

Phishing Spot - AI Phishing Agent

## Purpose

The purpose of the inbox event handler is to process reported phishing emails and extract information that can be used during the phishing analysis. Once the information is extracted, it is converted into JSON so it can be passed to the next component of the project.

## Implemented Features

- Extract email message ID, sender, subject, body, and received time.
- Normalize sender email addresses.
- Extract sender domains.
- Convert HTML email bodies to plain text.
- Extract URLs from the email body.
- Remove duplicate URLs.
- Extract attachment metadata.
- Extract email headers.
- Handle missing email fields and invalid input types.
- Convert extracted email data to JSON.

## Component Structure

- src/models/email.py - Defines the structure of the extracted email data.
- src/utils/email_utils.py - Contains the functions used to extract and process email information.
- src/handlers/inbox_event_handler.py - Receives email data and converts the extracted information into JSON.
- tests/test_inbox_event_handler.py - Contains the unit tests for the event handler.
- tests/test_phising_email.json - Contains the mock phishing email used for testing.
- requirements-dev.txt - Contains the dependencies needed to run the tests.

## Environment Setup

Python 3.12 was used to develop and test the event handler.

Run the following commands from the EventHandler directory to set up the testing environment.

    python3 -m venv .venv
    source .venv/bin/activate
    python -m pip install -r requirements-dev.txt

The event handler itself uses Python's standard library. The additional dependencies are only needed for testing.

## Running Tests

Run the following command from the EventHandler directory.

    python -m pytest tests/ -v --cov=src.utils.email_utils --cov=src.models.email --cov=src.handlers.inbox_event_handler --cov-report=term-missing --cov-fail-under=80

## Test Results

Testing was completed on December 1, 2026. All 18 tests passed and the three modules tested reached 100% statement coverage, exceeding the 80% coverage requirement.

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

The handle_inbox_event() function takes in a Microsoft Graph-style email dictionary and returns a JSON string containing the extracted email information.

Below is an example of the JSON output structure using the mock phishing email.

    {
        "message_id": "mock-phishing-001",
        "sender": "it-support@fake-company.example",
        "subject": "URGENT: Your Account Will Be Disabled",
        "body": "Your company account has been flagged for suspicious activity. Please verify your login immediately. Verify Account Contact support at https://support.fake-company.example/help",
        "received_time": "2026-11-07T14:30:00Z",
        "sender_domain": "fake-company.example",
        "urls": [
            "https://login.fake-company.example/verify",
            "https://support.fake-company.example/help"
        ],
        "has_attachments": true,
        "attachments": [
            {
                "id": "attachment-001",
                "name": "Account_Verification.pdf",
                "content_type": "application/pdf",
                "size": 24576,
                "is_inline": false
            }
        ],
        "headers": [
            {
                "name": "Authentication-Results",
                "value": "spf=fail; dkim=fail; dmarc=fail"
            }
        ]
    }

The URLs, attachments, and headers are stored in arrays since an email can contain multiple entries for each. Attachment size is measured in bytes. The received_time field can also be null if the timestamp is missing.

The example above only shows one email header. The handler returns the available headers provided in the incoming email data.

## Testing the JSON Output

To generate the JSON output using the mock phishing email, run the following Python code from the EventHandler directory.

    import json
    from pathlib import Path
    from src.handlers.inbox_event_handler import handle_inbox_event

    email_data = json.loads(
        Path("tests/test_phising_email.json").read_text()
    )

    result = handle_inbox_event(email_data)

    print(json.dumps(json.loads(result), indent=4))

The result variable contains the JSON string that can be passed to the Event Hub component.

If the receiving component needs to access individual fields as a Python dictionary, it can convert the JSON string using:

    email_payload = json.loads(result)

The event handler is only responsible for extracting the email information and converting it to JSON. It does not directly send the data to Azure Event Hubs.

## Current Limitations

- Testing has been done using simulated phishing emails.
- Live email retrieval through Microsoft Graph has not been tested by this component.
- Attachment metadata is extracted, but the actual attachment contents are not scanned.
- The event handler does not directly send data to Azure Event Hubs.
- Integration with the next component still needs to be tested.

## Future Development

During the second semester of the capstone project, we plan to integrate the following threat intelligence APIs.

- VirusTotal
- WhoisXML
- Microsoft Defender

The information collected by the email extractor will be used by these integrations to gather additional information about potentially malicious emails, domains, URLs, and attachments.

