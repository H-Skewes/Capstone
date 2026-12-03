import re
from email.utils import parseaddr
from urllib.parse import urlparse


def extract_features(email_data):
    """
    Takes the possible phishing indicators from the email and returns a dictionary of features for the context builder.
    """

    sender = email_data["sender"]
    subject = email_data["subject"]
    body = email_data["body"]

    # Extract the sender's domain
    sender_address = parseaddr(sender)[1]
    sender_domain = (
        sender_address.rsplit("@", 1)[1].lower()
        if "@" in sender_address
        else ""
    )

    # Extract URLs from the email body
    urls = re.findall(r'https?://[^\s<>"\']+', body)
    urls = [url.rstrip(".,;!?)") for url in urls]

    # Flags urgent or suspicious language in the email subject and body
    urgent_keywords = [
        "urgent",
        "immediately",
        "act now",
        "account suspended",
        "account locked",
        "verify now"
    ]

    email_text = (subject + " " + body).lower()

    urgent_language = any(
        keyword in email_text for keyword in urgent_keywords
    )

    # flags potential credential requests
    credential_keywords = [
        "password",
        "login",
        "sign in",
        "verify your account",
        "confirm your identity",
        "credentials"
    ]

    credential_request = any(
        keyword in email_text for keyword in credential_keywords
    )

    # Looks at URLs to see if they are IP addresses
    ip_address_urls = []

    for url in urls:
        hostname = urlparse(url).hostname

        if hostname and re.fullmatch(
            r"\d{1,3}(?:\.\d{1,3}){3}", hostname
        ):
            ip_address_urls.append(url)

    return {
        "sender_domain": sender_domain,
        "urls": urls,
        "contains_urls": len(urls) > 0,
        "urgent_language": urgent_language,
        "credential_request": credential_request,
        "ip_address_urls": ip_address_urls
    }
