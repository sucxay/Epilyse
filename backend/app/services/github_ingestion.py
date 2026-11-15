import os
import re
import sqlite3
from datetime import datetime, timezone
from urllib.parse import urlparse
from uuid import uuid4

from dotenv import load_dotenv
from github import Auth, Github, GithubException

from ..db.database import get_connection

load_dotenv()


class GitHubRateLimitError(RuntimeError):
    """Raised when GitHub's API quota prevents repository registration."""


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def parse_github_url(url: str) -> tuple[str, str]:
    """Accept a standard GitHub repository URL and return owner, repo."""

    parsed = urlparse(url.strip())

    if (
        parsed.scheme != "https"
        or parsed.hostname != "github.com"
        or parsed.username
        or parsed.password
        or parsed.port
        or parsed.query
        or parsed.fragment
    ):
        raise ValueError("Provide a valid HTTPS GitHub repository URL.")

    parts = parsed.path.strip("/").split("/")

    if len(parts) != 2:
        raise ValueError(
            "URL must have the form https://github.com/owner/repository"
        )

    owner, name = parts

    if name.endswith(".git"):
        name = name[:-4]

    # Avoid malformed paths and URL-encoded path tricks.
    if not re.fullmatch(r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?", owner):
        raise ValueError("Invalid GitHub owner name.")

    if not re.fullmatch(r"[A-Za-z0-9_.-]+", name):
        raise ValueError("Invalid GitHub repository name.")

    return owner, name


def canonical_github_url(url: str) -> str:
    owner, name = parse_github_url(url)
    return f"https://github.com/{owner}/{name}"


def get_github_client() -> Github:
    token = os.getenv("GITHUB_TOKEN", "").strip()

    if token:
        return Github(auth=Auth.Token(token))

    # Public repositories can be accessed without authentication,
    # but the API rate limit will be lower.
    return Github()


def register_repository(url: str, branch: str | None = None ,sha : str|None = None) -> dict:
    owner, name = parse_github_url(url)
    client = get_github_client()

    try:
        gh_repo = client.get_repo(f"{owner}/{name}")

        selected_branch = (branch or gh_repo.default_branch).strip()
        if not selected_branch:
            raise ValueError("Branch name cannot be empty.")

        if sha:
            if not re.fullmatch(r"[a-fA-F0-9]{32,64}", sha):
                raise ValueError("Commit SHA must contain 32 to 64 hexadecimal characters.")
            commit_sha = gh_repo.get_commit(sha).sha
        else:
            # Confirm the requested branch exists.
            branch_info = gh_repo.get_branch(selected_branch)
            commit_sha = branch_info.commit.sha

        canonical_url = canonical_github_url(f"https://github.com/{gh_repo.full_name}")
        timestamp = utc_now()

        with get_connection() as connection:
            connection.execute(
                """
                INSERT INTO repositories (
                    id, github_id, owner, name, url,
                    default_branch, selected_branch,
                    latest_commit_sha, ingestion_status,
                    created_at, updated_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)
                ON CONFLICT(url) DO NOTHING
                """,
                (
                    str(uuid4()),
                    gh_repo.id,
                    gh_repo.owner.login,
                    gh_repo.name,
                    canonical_url,
                    gh_repo.default_branch,
                    selected_branch,
                    commit_sha,
                    timestamp,
                    timestamp,
                ),
            )

            # Reuse the existing record if the repository was registered before.
            connection.execute(
                """
                UPDATE repositories
                SET selected_branch = ?, latest_commit_sha = ?, updated_at = ?
                WHERE url = ?
                """,
                (selected_branch, commit_sha, timestamp, canonical_url),
            )

            row = connection.execute(
                """
                SELECT id, github_id, owner, name, url,
                       default_branch, selected_branch,
                       latest_commit_sha, ingestion_status
                FROM repositories
                WHERE url = ?
                """,
                (canonical_url,),
            ).fetchone()

        return {
            "repository_id": row["id"],
            "github_id": row["github_id"],
            "owner": row["owner"],
            "name": row["name"],
            "url": row["url"],
            "default_branch": row["default_branch"],
            "selected_branch": row["selected_branch"],
            "current_commit_sha": commit_sha,
            "latest_analyzed_sha": row["latest_commit_sha"],
            "ingestion_status": row["ingestion_status"],
            "sha":sha
        }

    except GithubException as exc:
        error_data = exc.data if isinstance(exc.data, dict) else {}
        error_message = str(error_data.get("message", "")).lower()
        response_headers = exc.headers or {}
        rate_limit_exhausted = (
            exc.status == 403
            and (
                "rate limit exceeded" in error_message
                or response_headers.get("X-RateLimit-Remaining") == "0"
            )
        )
        if rate_limit_exhausted:
            token_configured = bool(os.getenv("GITHUB_TOKEN", "").strip())
            credential_hint = (
                "Check that GITHUB_TOKEN in Render is valid and can read this repository."
                if token_configured
                else "Set GITHUB_TOKEN in Render to use the higher authenticated API quota."
            )
            reset_at = response_headers.get("X-RateLimit-Reset")
            reset_hint = f" GitHub reports quota reset at Unix time {reset_at}." if reset_at else ""
            raise GitHubRateLimitError(
                f"GitHub API rate limit exceeded. {credential_hint}{reset_hint}"
            ) from exc
        if exc.status == 404:
            raise ValueError(
                "Repository or branch not found, or you lack permission to access it."
            ) from exc
        if exc.status == 401:
            raise ValueError("GitHub authentication failed. Check GITHUB_TOKEN.") from exc
        if exc.status == 403:
            raise ValueError(
                "GitHub API access was denied or rate-limited. Check token permissions and rate limits."
            ) from exc
        raise ValueError(f"GitHub API error: {exc.data}") from exc
    finally:
        client.close()
