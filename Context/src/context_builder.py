from .email_parser import parse_email
from .feature_extractor import extract_features


def build_context(email_data):
    """
    Builds a structured context package from received email information to be used for phishing detection and analysis.
    """

    # Organizes and validates the email data
    parsed_email = parse_email(email_data)

    # find any potential phishing indicators in the email
    features = extract_features(parsed_email)

    # Builds the context package
    context_package = {
        "message_id": parsed_email["message_id"],
        "sender": parsed_email["sender"],
        "subject": parsed_email["subject"],
        "body": parsed_email["body"],
        "timestamp": parsed_email["timestamp"],
        "context": features
    }

    return context_package
