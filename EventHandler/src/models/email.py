
"""
Email Data Model
AI Phishing Agent

Defines the structure of a reported phishing email
and the information needed for threat analysis.
"""

from dataclasses import dataclass, field
from typing import Optional, List, Dict, Any


@dataclass
class Email:
    message_id: str
    sender: str
    subject: str
    body: str
    received_time: Optional[str] = None

    # Additional information for threat analysis
    sender_domain: str = ""
    urls: List[str] = field(default_factory=list)
    has_attachments: bool = False
    attachments: List[Dict[str, Any]] = field(default_factory=list)
    headers: List[Dict[str, str]] = field(default_factory=list)
