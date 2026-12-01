
"""
Email Utility Functions
AI Phishing Agent

Reusable helper functions for extracting and
processing reported phishing emails.
"""

import re
from html.parser import HTMLParser
from urllib.parse import urlsplit

from src.models.email import Email


def normalize_email_address(address):
    """Normalize an email address."""
    return (address or "").strip().lower()


def extract_sender_domain(address):
    """Extract the domain from a sender's email address."""
    if "@" not in address:
        return ""

    return address.rsplit("@", 1)[1].lower()


class EmailHTMLParser(HTMLParser):
    """Extract text and links from HTML emails."""

    def __init__(self):
        super().__init__()
        self.links = []
        self.text = []

    def handle_starttag(self, tag, attrs):
        if tag == "a":
            for name, value in attrs:
                if name == "href" and value:
                    self.links.append(value)

    def handle_data(self, data):
        self.text.append(data)


def extract_urls(body, html_links=None):
    """Extract unique HTTP and HTTPS URLs."""

    urls = list(html_links or [])

    urls.extend(
        re.findall(
            r'https?://[^\s<>"\']+',
            body,
            flags=re.IGNORECASE
        )
    )

    valid_urls = []

    for url in urls:
        url = url.strip().rstrip(".,;!?")

        try:
            parsed = urlsplit(url)

            if (
                parsed.scheme.lower() in ("http", "https")
                and parsed.hostname
                and url not in valid_urls
            ):
                valid_urls.append(url)

        except ValueError:
            continue

    return valid_urls


def extract_attachments(email_data):
    """Extract attachment metadata without opening files."""

    attachments = []

    for attachment in email_data.get("attachments") or []:
        attachments.append({
            "id": attachment.get("id", ""),
            "name": attachment.get("name", ""),
            "content_type": attachment.get("contentType", ""),
            "size": attachment.get("size", 0),
            "is_inline": attachment.get("isInline", False)
        })

    return attachments


def extract_email(email_data):
    """
    Extract email information from a Microsoft
    Graph-style email dictionary.

    Returns an Email object for threat analysis.
    """

    sender_info = email_data.get("from") or {}

    sender_address = (
        sender_info.get("emailAddress") or {}
    ).get("address", "")

    sender = normalize_email_address(sender_address)

    subject = email_data.get("subject") or ""
    message_id = email_data.get("id") or ""
    received_time = email_data.get("receivedDateTime")

    body_info = email_data.get("body") or {}
    body = body_info.get("content") or ""
    content_type = body_info.get("contentType") or ""

    html_links = []

    if content_type.lower() == "html":
        parser = EmailHTMLParser()
        parser.feed(body)
        parser.close()

        html_links = parser.links
        body = " ".join(" ".join(parser.text).split())

    urls = extract_urls(body, html_links)
    attachments = extract_attachments(email_data)

    headers = email_data.get("internetMessageHeaders") or []

    return Email(
        message_id=message_id,
        sender=sender,
        subject=subject,
        body=body,
        received_time=received_time,
        sender_domain=extract_sender_domain(sender),
        urls=urls,
        has_attachments=bool(
            email_data.get("hasAttachments") or attachments
        ),
        attachments=attachments,
        headers=headers
    )

