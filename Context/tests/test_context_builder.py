import pytest
import json

from src.context_builder import build_context


def test_phishing_email():
    email = {
        "message_id": "12345",
        "sender": "security@example.com",
        "subject": "Urgent Account Verification",
        "body": (
            "Verify your password immediately at "
            "https://example.com/login"
        ),
        "timestamp": "2026-11-22T14:30:00Z"
    }

    result = build_context(email)

    assert result["message_id"] == "12345"
    assert result["sender"] == email["sender"]
    assert result["subject"] == email["subject"]
    assert result["body"] == email["body"]
    assert result["timestamp"] == email["timestamp"]

    assert result["context"]["urgent_language"] is True
    assert result["context"]["credential_request"] is True
    assert result["context"]["contains_urls"] is True
    assert result["context"]["urls"] == [
        "https://example.com/login"
    ]


def test_legitimate_email():
    email = {
        "message_id": "12346",
        "sender": "professor@university.edu",
        "subject": "Class Announcement",
        "body": "Our next class will be held on Monday.",
        "timestamp": "2026-11-22T15:00:00Z"
    }

    result = build_context(email)

    assert result["context"]["sender_domain"] == "university.edu"
    assert result["context"]["urgent_language"] is False
    assert result["context"]["credential_request"] is False
    assert result["context"]["contains_urls"] is False


def test_missing_optional_fields():
    email = {
        "message_id": "12347",
        "sender": "user@example.com"
    }

    result = build_context(email)

    assert result["subject"] == ""
    assert result["body"] == ""
    assert result["timestamp"] == ""
    assert result["context"]["urls"] == []


def test_missing_sender():
    email = {
        "message_id": "12348",
        "subject": "Test Email",
        "body": "This is a test."
    }

    with pytest.raises(ValueError, match="Sender cannot be empty"):
        build_context(email)


def test_invalid_input():
    with pytest.raises(ValueError):
        build_context("Invalid email data")


def test_json_serialization():
    email = {
        "message_id": "12349",
        "sender": "user@example.com",
        "subject": "Test Email",
        "body": "Testing context package.",
        "timestamp": "2026-11-22T16:00:00Z"
    }

    result = build_context(email)

    json_package = json.dumps(result)

    assert json.loads(json_package) == result


def test_original_email_unchanged():
    email = {
        "message_id": "12350",
        "sender": "user@example.com",
        "subject": "Test Email",
        "body": "Testing original data.",
        "timestamp": "2026-11-22T16:30:00Z"
    }

    original_email = email.copy()

    build_context(email)

    assert email == original_email
