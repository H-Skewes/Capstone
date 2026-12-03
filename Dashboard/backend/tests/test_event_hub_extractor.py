import copy
import json
import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock

from app.services.event_hub_extractor import EventHubExtractor, extract_event, process_batch


def result():
    return {
        'event_id': 'analysis-17', 'type': 'analysis.completed',
        'timestamp': '2026-12-02T10:00:00Z',
        'data': {'case': {'message_id': 'mail-4', 'verdict': 'phishing',
                          'risk_score': 92, 'reasons': ['SPF failed']}},
    }


class ParserTests(unittest.TestCase):
    def test_sdk_chunks_and_analysis_fields(self):
        raw = json.dumps(result()).encode()
        event = extract_event(SimpleNamespace(body=[raw[:30], raw[30:]]))
        self.assertEqual((event.event_id, event.case_id, event.verdict, event.risk_score),
                         ('analysis-17', 'mail-4', 'phishing', 92.0))
        self.assertEqual(event.data['case']['reasons'], ['SPF failed'])

    def test_payload_and_flat_results(self):
        wrapped = result()
        wrapped['payload'] = wrapped.pop('data')['case']
        self.assertEqual(extract_event(wrapped).case_id, 'mail-4')
        flat = dict(wrapped['payload'], event_id='a', occurred_at=wrapped['timestamp'])
        self.assertEqual(extract_event(flat).event_type, 'analysis.completed')

    def test_rejects_raw_email(self):
        with self.assertRaises(ValueError):
            extract_event({'message_id': 'm1', 'subject': 'Invoice', 'body': 'hello'})

    def test_required_envelope_fields(self):
        for key in ('event_id', 'timestamp'):
            value = result()
            del value[key]
            with self.subTest(key=key), self.assertRaises(ValueError):
                extract_event(value)

    def test_bad_analysis_fields(self):
        for key, value in [('message_id', ''), ('verdict', 'unknown'),
                           ('risk_score', True), ('risk_score', -1),
                           ('risk_score', 101), ('risk_score', float('nan'))]:
            payload = result()
            payload['data']['case'][key] = value
            with self.subTest(key=key, value=value), self.assertRaises(ValueError):
                extract_event(payload)

    def test_bad_envelopes(self):
        for body in (b'not-json', b'[]', b'{"data":null}', b'\xff'):
            with self.subTest(body=body), self.assertRaises(ValueError):
                extract_event(body)
        for key, value in [('timestamp', '2026-12-02T10:00:00'),
                           ('timestamp', 'yesterday'), ('type', 'email.received')]:
            payload = result()
            payload[key] = value
            with self.subTest(key=key), self.assertRaises(ValueError):
                extract_event(payload)


class BatchTests(unittest.IsolatedAsyncioTestCase):
    async def test_checkpoint_after_handler(self):
        actions = []
        async def save(event):
            actions.append('saved')
        async def checkpoint(event):
            actions.append('checkpoint')
        await process_batch(SimpleNamespace(update_checkpoint=checkpoint), [result()], save)
        self.assertEqual(actions, ['saved', 'checkpoint'])

    async def test_handler_failure_does_not_checkpoint(self):
        context = SimpleNamespace(update_checkpoint=AsyncMock())
        save = AsyncMock(side_effect=RuntimeError('database unavailable'))
        with self.assertRaises(RuntimeError):
            await process_batch(context, [result()], save)
        context.update_checkpoint.assert_not_awaited()

    async def test_invalid_batch_does_not_call_handler_or_checkpoint(self):
        context = SimpleNamespace(update_checkpoint=AsyncMock())
        save = AsyncMock()
        with self.assertRaises(ValueError):
            await process_batch(context, [result(), {'subject': 'raw email'}], save)
        save.assert_not_awaited()
        context.update_checkpoint.assert_not_awaited()

    async def test_sync_handler_without_checkpoint_storage(self):
        saved = []
        context = SimpleNamespace(update_checkpoint=AsyncMock())
        await process_batch(context, [result()], saved.append, checkpoint=False)
        self.assertEqual(len(saved), 1)
        context.update_checkpoint.assert_not_awaited()

    async def test_empty_batch(self):
        context = SimpleNamespace(update_checkpoint=AsyncMock())
        await process_batch(context, [], AsyncMock())
        context.update_checkpoint.assert_not_awaited()

    async def test_missing_configuration(self):
        from unittest.mock import patch
        with patch.dict('os.environ', {}, clear=True):
            with self.assertRaisesRegex(RuntimeError, 'EVENTHUB_CONNECTION_STRING'):
                await EventHubExtractor().run(AsyncMock())


if __name__ == '__main__':
    unittest.main()
