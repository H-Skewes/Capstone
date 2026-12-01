
"""
Inbox Event Handler Tests
AI Phishing Agent

Tests email extraction, normalization, HTML parsing,
URL extraction, attachment metadata, and error handling.
"""

import json
import unittest
from pathlib import Path

from src.utils.email_utils import (
    normalize_email_address,
    extract_sender_domain,
    extract_urls,
    extract_attachments,
    extract_email
)


class TestEmailExtraction(unittest.TestCase):

    def test_mock_phishing_email(self):
        mock_file = (
            Path(__file__).parent
            / "test_phising_email.json"
        )

        with open(mock_file, "r", encoding="utf-8") as file:
            email_data = json.load(file)

        result = extract_email(email_data)

        self.assertEqual(
            result.message_id,
            "mock-phishing-001"
        )
        self.assertEqual(
            result.sender,
            "it-support@fake-company.example"
        )
        self.assertEqual(
            result.sender_domain,
            "fake-company.example"
        )
        self.assertEqual(
            result.subject,
            "URGENT: Your Account Will Be Disabled"
        )
        self.assertEqual(
            result.received_time,
            "2026-11-07T14:30:00Z"
        )
        self.assertIn("verify your login", result.body)
        self.assertNotIn("<html>", result.body)

        self.assertEqual(len(result.urls), 2)
        self.assertIn(
            "https://login.fake-company.example/verify",
            result.urls
        )
        self.assertIn(
            "https://support.fake-company.example/help",
            result.urls
        )

        self.assertTrue(result.has_attachments)
        self.assertEqual(len(result.attachments), 1)
        self.assertEqual(
            result.attachments[0]["name"],
            "Account_Verification.pdf"
        )
        self.assertEqual(
            result.attachments[0]["size"],
            24576
        )

        self.assertEqual(len(result.headers), 3)
        self.assertEqual(
            result.headers[0]["name"],
            "Authentication-Results"
        )

    def test_normalize_email_address(self):
        self.assertEqual(
            normalize_email_address("  USER@Example.COM  "),
            "user@example.com"
        )

    def test_empty_email_address(self):
        self.assertEqual(normalize_email_address(""), "")
        self.assertEqual(normalize_email_address(None), "")

    def test_extract_sender_domain(self):
        self.assertEqual(
            extract_sender_domain("user@example.com"),
            "example.com"
        )

    def test_invalid_sender_domain(self):
        self.assertEqual(
            extract_sender_domain("invalid-address"),
            ""
        )

    def test_extract_plain_text_urls(self):
        body = (
            "Visit https://example.com "
            "or http://example.org."
        )

        result = extract_urls(body)

        self.assertEqual(len(result), 2)
        self.assertIn("https://example.com", result)
        self.assertIn("http://example.org", result)

    def test_duplicate_urls(self):
        body = (
            "https://example.com "
            "https://example.com"
        )

        result = extract_urls(body)

        self.assertEqual(len(result), 1)

    def test_invalid_urls(self):
        links = [
            "mailto:user@example.com",
            "javascript:void(0)",
            "https://",
            "https://[invalid",
            "https://example.com"
        ]

        result = extract_urls("", links)

        self.assertEqual(result, ["https://example.com"])

    def test_no_urls(self):
        self.assertEqual(
            extract_urls("No links in this email."),
            []
        )

    def test_no_attachments(self):
        self.assertEqual(extract_attachments({}), [])

    def test_attachment_defaults(self):
        result = extract_attachments({
            "attachments": [{}]
        })

        self.assertEqual(result[0]["name"], "")
        self.assertEqual(result[0]["size"], 0)
        self.assertFalse(result[0]["is_inline"])

    def test_missing_email_fields(self):
        result = extract_email({})

        self.assertEqual(result.message_id, "")
        self.assertEqual(result.sender, "")
        self.assertEqual(result.sender_domain, "")
        self.assertEqual(result.subject, "")
        self.assertEqual(result.body, "")
        self.assertIsNone(result.received_time)
        self.assertEqual(result.urls, [])
        self.assertEqual(result.attachments, [])
        self.assertEqual(result.headers, [])
        self.assertFalse(result.has_attachments)

    def test_plain_text_email(self):
        email_data = {
            "id": "plain-email-001",
            "from": {
                "emailAddress": {
                    "address": "user@example.com"
                }
            },
            "subject": "Test Email",
            "body": {
                "contentType": "text",
                "content": "Visit https://example.com"
            },
            "hasAttachments": False
        }

        result = extract_email(email_data)

        self.assertEqual(result.message_id, "plain-email-001")
        self.assertEqual(result.sender, "user@example.com")
        self.assertEqual(result.body, "Visit https://example.com")
        self.assertEqual(result.urls, ["https://example.com"])
        self.assertFalse(result.has_attachments)

    def test_attachment_flag_without_metadata(self):
        result = extract_email({
            "hasAttachments": True
        })

        self.assertTrue(result.has_attachments)
        self.assertEqual(result.attachments, [])



from src.handlers.inbox_event_handler import handle_inbox_event


class TestInboxEventHandler(unittest.TestCase):

    def test_json_output(self):
        mock_file = (
            Path(__file__).parent
            / "test_phising_email.json"
        )

        with open(mock_file, "r", encoding="utf-8") as file:
            email_data = json.load(file)

        result = handle_inbox_event(email_data)

        self.assertIsInstance(result, str)

        parsed = json.loads(result)

        self.assertEqual(
            parsed["message_id"],
            "mock-phishing-001"
        )
        self.assertEqual(
            parsed["sender"],
            "it-support@fake-company.example"
        )
        self.assertEqual(
            parsed["sender_domain"],
            "fake-company.example"
        )
        self.assertEqual(len(parsed["urls"]), 2)
        self.assertTrue(parsed["has_attachments"])
        self.assertEqual(len(parsed["attachments"]), 1)
        self.assertEqual(len(parsed["headers"]), 3)

    def test_empty_event(self):
        result = json.loads(handle_inbox_event({}))

        self.assertEqual(result["message_id"], "")
        self.assertEqual(result["sender"], "")
        self.assertEqual(result["urls"], [])
        self.assertFalse(result["has_attachments"])

    def test_invalid_event(self):
        with self.assertRaises(TypeError):
            handle_inbox_event("invalid event")

    def test_null_event(self):
        with self.assertRaises(TypeError):
            handle_inbox_event(None)


if __name__ == "__main__":
    unittest.main()
