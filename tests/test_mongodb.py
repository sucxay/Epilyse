from unittest.mock import MagicMock, patch

import pytest
from pymongo.errors import OperationFailure, ServerSelectionTimeoutError

from backend.app.services import mongodb


def _registration():
    return {
        "repository_id": "repo-1",
        "url": "https://github.com/example/project",
        "owner": "example",
        "name": "project",
        "selected_branch": "main",
        "current_commit_sha": "a" * 40,
        "registered_at": "2026-01-01T00:00:00+00:00",
    }


def test_save_uses_user_and_repository_key_and_prunes_beyond_two(monkeypatch):
    monkeypatch.setenv("MONGODB_URI", "mongodb://example")
    monkeypatch.setenv("MONGODB_DATABASE", "Epilyse")
    monkeypatch.setenv("MONGODB_COLLECTION", "registered_repositories")
    mongodb._client.cache_clear()
    collection = MagicMock()
    collection.find.return_value.sort.return_value.skip.return_value = [
        {"_id": "old-repository"}
    ]
    database = MagicMock()
    database.__getitem__.return_value = collection
    client = MagicMock()
    client.__getitem__.return_value = database

    with patch.object(mongodb, "MongoClient", return_value=client) as mongo_client:
        mongodb.save_last_registered_repository("user-1", _registration())

    mongo_client.assert_called_once_with("mongodb://example", serverSelectionTimeoutMS=5000)
    client.admin.command.assert_called_once_with("ping")
    collection.create_index.assert_called_once_with(
        [("user_id", 1), ("repository_id", 1)],
        unique=True,
        name="user_repository_unique",
    )
    collection.replace_one.assert_called_once_with(
        {"user_id": "user-1", "repository_id": "repo-1"},
        {
            "user_id": "user-1",
            "repository_id": "repo-1",
            "url": "https://github.com/example/project",
            "owner": "example",
            "name": "project",
            "branch": "main",
            "commit": "a" * 40,
            "timestamp": "2026-01-01T00:00:00+00:00",
        },
        upsert=True,
    )
    collection.find.assert_called_once_with({"user_id": "user-1"}, {"_id": 1})
    collection.find.return_value.sort.assert_called_once_with(
        [("timestamp", mongodb.DESCENDING), ("_id", mongodb.DESCENDING)]
    )
    collection.delete_many.assert_called_once_with({"_id": {"$in": ["old-repository"]}})


def test_read_returns_latest_document_without_mongodb_id(monkeypatch):
    monkeypatch.setenv("MONGODB_URI", "mongodb://example")
    monkeypatch.setenv("MONGODB_DATABASE", "Epilyse")
    monkeypatch.setenv("MONGODB_COLLECTION", "registered_repositories")
    mongodb._client.cache_clear()
    collection = MagicMock()
    collection.find_one.return_value = {"_id": "internal", "user_id": "user-1"}
    database = MagicMock()
    database.__getitem__.return_value = collection
    client = MagicMock()
    client.__getitem__.return_value = database

    with patch.object(mongodb, "MongoClient", return_value=client):
        result = mongodb.get_last_registered_repository("user-1")

    if result != {"user_id": "user-1"}:
        raise AssertionError(f"Unexpected MongoDB document: {result}")
    collection.find_one.assert_called_once_with(
        {"user_id": "user-1"},
        sort=[("timestamp", mongodb.DESCENDING), ("_id", mongodb.DESCENDING)],
    )


def test_missing_configuration_is_reported_without_constructing_client(monkeypatch):
    monkeypatch.delenv("MONGODB_URI", raising=False)
    monkeypatch.delenv("MONGODB_DATABASE", raising=False)
    monkeypatch.delenv("MONGODB_COLLECTION", raising=False)
    mongodb._client.cache_clear()

    with patch.object(mongodb, "MongoClient") as mongo_client:
        with pytest.raises(mongodb.MongoPersistenceError, match="MONGODB_URI"):
            mongodb.get_last_registered_repository("user-1")

    if mongo_client.called:
        raise AssertionError("MongoClient was constructed without MongoDB configuration.")


def test_malformed_uri_is_reported_without_exposing_uri(monkeypatch):
    monkeypatch.setenv("MONGODB_URI", "not-a-mongodb-uri")
    monkeypatch.setenv("MONGODB_DATABASE", "Epilyse")
    monkeypatch.setenv("MONGODB_COLLECTION", "registered_repositories")
    mongodb._client.cache_clear()

    with pytest.raises(mongodb.MongoPersistenceError, match="MONGODB_URI"):
        mongodb.get_last_registered_repository("user-1")


def test_server_selection_timeout_is_classified_as_unavailable(monkeypatch):
    monkeypatch.setenv("MONGODB_URI", "mongodb://example")
    monkeypatch.setenv("MONGODB_DATABASE", "Epilyse")
    monkeypatch.setenv("MONGODB_COLLECTION", "registered_repositories")
    mongodb._client.cache_clear()
    client = MagicMock()
    client.admin.command.side_effect = ServerSelectionTimeoutError("secret-host")

    with patch.object(mongodb, "MongoClient", return_value=client):
        with pytest.raises(mongodb.MongoPersistenceError, match="unavailable"):
            mongodb.get_last_registered_repository("user-1")


def test_authentication_operation_failure_is_classified_without_details(monkeypatch):
    monkeypatch.setenv("MONGODB_URI", "mongodb://user:password@example")
    monkeypatch.setenv("MONGODB_DATABASE", "Epilyse")
    monkeypatch.setenv("MONGODB_COLLECTION", "registered_repositories")
    mongodb._client.cache_clear()
    client = MagicMock()
    client.admin.command.side_effect = OperationFailure("password leaked", code=18)

    with patch.object(mongodb, "MongoClient", return_value=client):
        with pytest.raises(mongodb.MongoPersistenceError) as error:
            mongodb.get_last_registered_repository("user-1")

    expected = "MongoDB authentication failed. Could not read the registration."
    if str(error.value) != expected:
        raise AssertionError(f"Unexpected safe authentication error: {error.value}")
    if "password" in str(error.value):
        raise AssertionError("MongoDB operation details were exposed.")
