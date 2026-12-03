"""Tests for the Dashboard cases API using sample data"""

import os

os.environ["DATA_SOURCE"] = "mock"

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402
from app.services.case_service import parse_date_time  # noqa: E402

client = TestClient(app)


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["Health_status"] == "ok"


def test_queue_only_contains_open_cases_in_priority_order():
    response = client.get("/api/cases/queue")
    assert response.status_code == 200
    queue = response.json()
    assert queue, "queue should not be empty with the sample data"
    assert all(item["ticket_status"] == "Open" for item in queue)

    rank = {"Critical": 0, "High": 1, "Medium": 2, "Low": 3}
    priorities = [rank[item["ticket_priority"]] for item in queue]
    assert priorities == sorted(priorities)


def test_closed_cases_are_newest_first():
    response = client.get("/api/cases", params={"status": "closed"})
    assert response.status_code == 200
    cases = response.json()
    assert all(item["ticket_status"] == "Closed" for item in cases)
    dates = [parse_date_time(item["date_time"]) for item in cases]
    assert dates == sorted(dates, reverse=True)


def test_search_filters_by_subject_sender_or_id():
    response = client.get("/api/cases", params={"search": "gift cards"})
    assert response.status_code == 200
    assert response.json() == []

    response = client.get("/api/cases", params={"search": "micros0ft"})
    assert [item["ticket_id"] for item in response.json()] == [1042]

    response = client.get("/api/cases", params={"search": "1040"})
    assert [item["ticket_id"] for item in response.json()] == [1040]


def test_case_detail_includes_email_and_ai_analysis():
    response = client.get("/api/cases/1047")
    assert response.status_code == 200
    case = response.json()
    assert case["ticket_id"] == 1047
    assert case["email"]["sender_domain"] == "fake-company.example"
    assert case["ai_analysis"]["classification"] == "Phishing"
    assert 0 <= case["ai_analysis"]["risk_score"] <= 100
    assert case["ai_analysis"]["indicators"][0]["name"]


def test_case_without_analysis_returns_null_analysis():
    response = client.get("/api/cases/1036")
    assert response.status_code == 200
    assert response.json()["ai_analysis"] is None


def test_unknown_case_returns_404():
    response = client.get("/api/cases/99999")
    assert response.status_code == 404


def test_string_indicators_are_accepted():
    from app.schemas.case import AIAnalysis

    analysis = AIAnalysis(classification="Phishing", risk_score=80, indicators=["Urgent language"])
    assert analysis.indicators[0].name == "Urgent language"


def test_sql_server_default_date_format_parses():
    assert parse_date_time("Dec  3 2026 10:30AM").year == 2026
