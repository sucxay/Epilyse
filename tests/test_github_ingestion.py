from unittest.mock import MagicMock, patch

from github import GithubException

from backend.app.services import github_ingestion


def test_github_rate_limit_has_actionable_message_without_token(monkeypatch):
    monkeypatch.delenv("GITHUB_TOKEN", raising=False)
    client = MagicMock()
    client.get_repo.side_effect = GithubException(
        403,
        {"message": "API rate limit exceeded for 192.0.2.1."},
        {"X-RateLimit-Remaining": "0", "X-RateLimit-Reset": "1790000000"},
    )

    with patch.object(github_ingestion, "get_github_client", return_value=client):
        try:
            github_ingestion.register_repository("https://github.com/example/project")
        except github_ingestion.GitHubRateLimitError as exc:
            message = str(exc)
        else:
            raise AssertionError("An exhausted GitHub quota should raise GitHubRateLimitError.")

    if "Set GITHUB_TOKEN in Render" not in message or "1790000000" not in message:
        raise AssertionError(f"Rate limit response did not explain remediation: {message}")
    client.close.assert_called_once()


def test_github_token_is_trimmed_before_client_creation(monkeypatch):
    monkeypatch.setenv("GITHUB_TOKEN", "  test-token  ")

    with patch.object(github_ingestion, "Github") as github_client:
        github_ingestion.get_github_client()

    auth = github_client.call_args.kwargs["auth"]
    if auth.token != "test-token":
        raise AssertionError("GITHUB_TOKEN whitespace was not removed before authentication.")
