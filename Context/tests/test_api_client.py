import json
import pytest

from unittest.mock import patch, MagicMock

from src.api_client import (
    create_azure_client,
    analyze_context,
    process_email
)


def test_missing_azure_configuration(monkeypatch):
    monkeypatch.setenv("AZURE_AI_ENDPOINT", "")
    monkeypatch.setenv("AZURE_AI_API_KEY", "")
    monkeypatch.setenv("AZURE_AI_API_VERSION", "")

    with pytest.raises(
        ValueError,
        match="Azure AI configuration is incomplete"
    ):
        create_azure_client()


def test_create_azure_client(monkeypatch):
    monkeypatch.setenv(
        "AZURE_AI_ENDPOINT",
        "https://example.openai.azure.com"
    )
    monkeypatch.setenv("AZURE_AI_API_KEY", "test-key")
    monkeypatch.setenv("AZURE_AI_API_VERSION", "test-version")

    with patch("src.api_client.AzureOpenAI") as mock_client:
        result = create_azure_client()

        mock_client.assert_called_once_with(
            azure_endpoint="https://example.openai.azure.com",
            api_key="test-key",
            api_version="test-version"
        )

        assert result == mock_client.return_value


def test_missing_model_deployment(monkeypatch):
    monkeypatch.setenv("AZURE_AI_MODEL_DEPLOYMENT", "")

    with pytest.raises(
        ValueError,
        match="Azure AI model deployment is not configured"
    ):
        analyze_context({})


def test_analyze_context(monkeypatch):
    monkeypatch.setenv(
        "AZURE_AI_MODEL_DEPLOYMENT",
        "test-model"
    )

    expected_analysis = {
        "classification": "Phishing",
        "risk_score": 90,
        "reasoning": "Urgent credential request.",
        "indicators": ["Urgent language", "Credential request"]
    }

    with patch(
        "src.api_client.create_azure_client"
    ) as mock_client:

        mock_response = MagicMock()

        mock_response.choices[0].message.content = json.dumps(
            expected_analysis
        )

        mock_client.return_value.chat.completions.create.return_value = (
            mock_response
        )

        context = {
            "message_id": "12345",
            "subject": "Urgent Account Verification"
        }

        result = analyze_context(context)

        assert result == expected_analysis

        request = (
            mock_client.return_value
            .chat.completions.create.call_args.kwargs
        )

        assert request["model"] == "test-model"
        assert json.loads(
            request["messages"][1]["content"]
        ) == context


def test_empty_azure_response(monkeypatch):
    monkeypatch.setenv(
        "AZURE_AI_MODEL_DEPLOYMENT",
        "test-model"
    )

    with patch(
        "src.api_client.create_azure_client"
    ) as mock_client:

        mock_response = MagicMock()
        mock_response.choices[0].message.content = ""

        mock_client.return_value.chat.completions.create.return_value = (
            mock_response
        )

        with pytest.raises(
            ValueError,
            match="Azure AI returned an empty response"
        ):
            analyze_context({})


def test_invalid_json_response(monkeypatch):
    monkeypatch.setenv(
        "AZURE_AI_MODEL_DEPLOYMENT",
        "test-model"
    )

    with patch(
        "src.api_client.create_azure_client"
    ) as mock_client:

        mock_response = MagicMock()
        mock_response.choices[0].message.content = "Invalid JSON"

        mock_client.return_value.chat.completions.create.return_value = (
            mock_response
        )

        with pytest.raises(
            ValueError,
            match="Azure AI returned invalid JSON"
        ):
            analyze_context({})


def test_process_email():
    email = {
        "message_id": "12345",
        "sender": "security@example.com",
        "subject": "Urgent Account Verification",
        "body": "Verify your password immediately.",
        "timestamp": "2026-11-22T14:30:00Z"
    }

    expected_analysis = {
        "classification": "Suspicious",
        "risk_score": 85,
        "reasoning": "Potential credential request.",
        "indicators": ["Urgent language", "Credential request"]
    }

    with patch(
        "src.api_client.analyze_context"
    ) as mock_analysis:

        mock_analysis.return_value = expected_analysis

        result = process_email(email)

        assert result["message_id"] == "12345"
        assert result["context"]["urgent_language"] is True
        assert result["context"]["credential_request"] is True
        assert result["ai_analysis"] == expected_analysis

        mock_analysis.assert_called_once()
