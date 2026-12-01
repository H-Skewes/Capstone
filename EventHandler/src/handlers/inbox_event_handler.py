"""Inbox event handler for email extraction and JSON conversion."""

import json
from dataclasses import asdict

from src.utils.email_utils import extract_email


def handle_inbox_event(event):
    """Receive Microsoft Graph-style email data, extract relevant
    information, and return a JSON-formatted string.
    """
    if not isinstance(event, dict):
        raise TypeError("Email event must be a dictionary")

    email = extract_email(event)
    email_dict = asdict(email)

    return json.dumps(email_dict)
