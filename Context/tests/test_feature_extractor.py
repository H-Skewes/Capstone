from src.feature_extractor import extract_features


def test_sender_domain():
    email = {
        "sender": "security@example.com",
        "subject": "Hello",
        "body": "This is a test email."
    }

    result = extract_features(email)

    assert result["sender_domain"] == "example.com"


def test_url_extraction():
    email = {
        "sender": "security@example.com",
        "subject": "Account Verification",
        "body": "Visit https://example.com/login to verify."
    }

    result = extract_features(email)

    assert result["contains_urls"] is True
    assert result["urls"] == ["https://example.com/login"]


def test_urgent_language():
    email = {
        "sender": "security@example.com",
        "subject": "Urgent Account Alert",
        "body": "You must act now to protect your account."
    }

    result = extract_features(email)

    assert result["urgent_language"] is True


def test_credential_request():
    email = {
        "sender": "security@example.com",
        "subject": "Password Verification",
        "body": "Please verify your account password."
    }

    result = extract_features(email)

    assert result["credential_request"] is True


def test_ip_address_url():
    email = {
        "sender": "security@example.com",
        "subject": "Account Alert",
        "body": "Visit http://192.168.1.100/login immediately."
    }

    result = extract_features(email)

    assert result["ip_address_urls"] == [
        "http://192.168.1.100/login"
    ]


def test_legitimate_email():
    email = {
        "sender": "professor@university.edu",
        "subject": "Class Announcement",
        "body": "Our next class will be held on Monday."
    }

    result = extract_features(email)

    assert result["sender_domain"] == "university.edu"
    assert result["contains_urls"] is False
    assert result["urgent_language"] is False
    assert result["credential_request"] is False
    assert result["ip_address_urls"] == []


def test_multiple_urls():
    email = {
        "sender": "user@example.com",
        "subject": "Useful Links",
        "body": (
            "Visit https://example.com and "
            "https://example.org for information."
        )
    }

    result = extract_features(email)

    assert len(result["urls"]) == 2
    assert result["urls"] == [
        "https://example.com",
        "https://example.org"
    ]


def test_sender_display_name():
    email = {
        "sender": "Security Team <security@example.com>",
        "subject": "Hello",
        "body": "This is a test."
    }

    result = extract_features(email)

    assert result["sender_domain"] == "example.com"
