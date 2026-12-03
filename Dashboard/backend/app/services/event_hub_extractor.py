"""Read phishing pipeline events from Azure Event Hubs for the dashboard.

This module intentionally does not write to the database. The callback supplied
to ``run`` should persist the extracted event (or hand it to the case service).
An Event Hubs checkpoint is written only after that callback succeeds.
"""

from __future__ import annotations

import inspect
import json
import logging
import os
from dataclasses import dataclass
from datetime import datetime
from typing import Any, Awaitable, Callable, Mapping

logger = logging.getLogger(__name__)


@dataclass(frozen=True, slots=True)
class PhishingEvent:
    """Normalized event shape consumed by dashboard services."""

    event_id: str
    event_type: str
    occurred_at: str
    case_id: str | None
    data: dict[str, Any]
    verdict: str
    risk_score: float


def _event_body(event: Any) -> bytes:
    """Return EventData's body as bytes, supporting SDK and test payloads."""
    body = event.body if hasattr(event, "body") else event
    if isinstance(body, Mapping):
        return json.dumps(body).encode("utf-8")
    if isinstance(body, str):
        return body.encode("utf-8")
    if isinstance(body, bytes):
        return body
    if isinstance(body, bytearray):
        return bytes(body)
    # EventData.body is an iterable of byte chunks in the Azure SDK.
    try:
        chunks = list(body)
    except TypeError as exc:
        raise ValueError("Event body must contain JSON bytes or text") from exc
    if not chunks or not all(isinstance(chunk, (bytes, bytearray)) for chunk in chunks):
        raise ValueError("Event body must contain JSON bytes or text")
    return b"".join(chunks)


def extract_event(event: Any) -> PhishingEvent:
    """Parse an Event Hubs event and normalize common pipeline envelopes.

    Analyzed results require stable event and case identifiers, a timezone-aware
    timestamp, verdict and risk_score. Raw email messages are rejected. JSON
    objects may be wrapped in data/payload, with result fields inside case.
    """
    try:
        payload = json.loads(_event_body(event).decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise ValueError("Event body is not valid UTF-8 JSON") from exc
    if not isinstance(payload, Mapping):
        raise ValueError("Event JSON must be an object")

    envelope = payload
    body = payload.get("data", payload.get("payload", payload))
    if not isinstance(body, Mapping):
        raise ValueError("Event data must be a JSON object")
    case = body.get("case", body)
    if not isinstance(case, Mapping):
        raise ValueError("Event case data must be a JSON object")

    event_id = envelope.get("event_id")
    event_type = envelope.get("event_type", envelope.get("type", "analysis.completed"))
    timestamp = envelope.get("occurred_at", envelope.get("timestamp"))
    case_id = case.get("case_id", case.get("id", case.get("message_id")))
    verdict = case.get("verdict")
    score = case.get("risk_score")
    if not isinstance(event_id, str) or not event_id.strip():
        raise ValueError("Analyzed results require a stable event_id")
    if event_type != "analysis.completed":
        raise ValueError("Expected an analysis.completed event")
    if not isinstance(timestamp, str):
        raise ValueError("Analyzed results require an occurred_at or timestamp")
    try:
        parsed_time = datetime.fromisoformat(timestamp.replace("Z", "+00:00"))
    except ValueError as exc:
        raise ValueError("Timestamp must be ISO 8601") from exc
    if parsed_time.tzinfo is None:
        raise ValueError("Timestamp must include a timezone")
    if isinstance(case_id, bool) or not isinstance(case_id, (str, int)) or not str(case_id).strip():
        raise ValueError("Analyzed results require a case_id or message_id")
    if not isinstance(verdict, str) or verdict.strip().lower() not in {"phishing", "suspicious", "safe"}:
        raise ValueError("Verdict must be phishing, suspicious, or safe")
    if isinstance(score, bool) or not isinstance(score, (int, float)) or not 0 <= score <= 100:
        raise ValueError("Risk score must be a number between 0 and 100")
    return PhishingEvent(
        event_id=event_id.strip(), event_type=event_type,
        occurred_at=parsed_time.isoformat(), case_id=str(case_id).strip(),
        data=dict(body), verdict=verdict.strip().lower(), risk_score=float(score),
    )



class EventHubExtractor:
    """Consume events and pass normalized records to a dashboard handler."""

    def __init__(self, *, connection_string: str | None = None,
                 eventhub_name: str | None = None,
                 consumer_group: str | None = None,
                 storage_connection_string: str | None = None,
                 storage_container: str | None = None) -> None:
        self.connection_string = connection_string or os.getenv("EVENTHUB_CONNECTION_STRING")
        self.eventhub_name = eventhub_name or os.getenv("EVENTHUB_NAME")
        self.consumer_group = consumer_group or os.getenv("EVENTHUB_CONSUMER_GROUP", "$Default")
        self.storage_connection_string = storage_connection_string or os.getenv("EVENTHUB_CHECKPOINT_STORAGE_CONNECTION_STRING")
        self.storage_container = storage_container or os.getenv("EVENTHUB_CHECKPOINT_CONTAINER")

    async def run(self, handler: Callable[[PhishingEvent], Awaitable[None] | None]) -> None:
        """Receive events continuously; checkpoint only after handler success.

        Azure SDK imports are lazy so tests and local development can use
        ``extract_event`` without installing cloud dependencies.
        """
        if not self.connection_string or not self.eventhub_name:
            raise RuntimeError("Set EVENTHUB_CONNECTION_STRING and EVENTHUB_NAME")
        if bool(self.storage_connection_string) != bool(self.storage_container):
            raise RuntimeError("Set both checkpoint storage settings or leave both unset")

        try:
            from azure.eventhub.aio import EventHubConsumerClient
            from azure.eventhub.extensions.checkpointstoreblobaio import BlobCheckpointStore
        except ImportError as exc:
            raise RuntimeError("Install azure-eventhub and azure-eventhub-checkpointstoreblob-aio") from exc

        checkpoint_store = None
        if self.storage_connection_string and self.storage_container:
            checkpoint_store = BlobCheckpointStore.from_connection_string(
                self.storage_connection_string, self.storage_container
            )

        client = EventHubConsumerClient.from_connection_string(
            conn_str=self.connection_string,
            consumer_group=self.consumer_group,
            eventhub_name=self.eventhub_name,
            checkpoint_store=checkpoint_store,
        )

        # A failed partition stays blocked for this run. The SDK may catch a
        # callback exception and deliver another batch; never checkpoint past it.
        failed_partitions: set[str] = set()

        async def on_batch(partition_context: Any, events: list[Any]) -> None:
            partition = str(partition_context.partition_id)
            if partition in failed_partitions:
                raise RuntimeError("Partition blocked after a failed batch; restart after fixing the cause")
            try:
                await process_batch(partition_context, events, handler,
                                    checkpoint=checkpoint_store is not None)
            except Exception:
                failed_partitions.add(partition)
                logger.error("Event Hubs partition %s blocked; batch was not checkpointed", partition)
                raise

        async with client:
            await client.receive_batch(
                on_event_batch=on_batch,
                max_batch_size=100,
                max_wait_time=5,
                starting_position="-1",
            )



async def process_batch(partition_context: Any, events: list[Any],
                        handler: Callable[[PhishingEvent], Awaitable[None] | None],
                        *, checkpoint: bool = True) -> None:
    """Validate and persist a batch before checkpointing it.

    Invalid events deliberately block progress rather than silently dropping
    analyzed results. Handlers must deduplicate redeliveries using event_id.
    """
    normalized = [extract_event(raw) for raw in events]
    for event in normalized:
        result = handler(event)
        if inspect.isawaitable(result):
            await result
    if events and checkpoint:
        await partition_context.update_checkpoint(events[-1])
