from unittest.mock import patch, MagicMock

import pytest
from botocore.exceptions import ClientError

from services.storage_service import StorageService


@patch("services.storage_service.boto3")
@patch("services.storage_service.settings")
def test_upload_file(mock_settings, mock_boto3):
    mock_settings.SPACES_REGION = "syd1"
    mock_settings.SPACES_ENDPOINT = "https://syd1.digitaloceanspaces.com"
    mock_settings.SPACES_KEY = "key"
    mock_settings.SPACES_SECRET = "secret"
    mock_settings.SPACES_BUCKET = "unipulse"

    mock_client = MagicMock()
    mock_boto3.client.return_value = mock_client

    service = StorageService()
    url = service.upload_file(b"content", "materials/1/test.pdf", "application/pdf")

    mock_client.put_object.assert_called_once_with(
        Bucket="unipulse",
        Key="materials/1/test.pdf",
        Body=b"content",
        ContentType="application/pdf",
        ACL="private",
    )
    assert "materials/1/test.pdf" in url


@patch("services.storage_service.boto3")
@patch("services.storage_service.settings")
def test_upload_file_failure(mock_settings, mock_boto3):
    mock_settings.SPACES_REGION = "syd1"
    mock_settings.SPACES_ENDPOINT = "https://syd1.digitaloceanspaces.com"
    mock_settings.SPACES_KEY = "key"
    mock_settings.SPACES_SECRET = "secret"
    mock_settings.SPACES_BUCKET = "unipulse"

    mock_client = MagicMock()
    mock_client.put_object.side_effect = ClientError(
        {"Error": {"Code": "NoSuchBucket", "Message": "Not found"}}, "PutObject"
    )
    mock_boto3.client.return_value = mock_client

    service = StorageService()
    with pytest.raises(RuntimeError, match="Failed to upload"):
        service.upload_file(b"content", "materials/1/test.pdf")


@patch("services.storage_service.boto3")
@patch("services.storage_service.settings")
def test_download_file(mock_settings, mock_boto3):
    mock_settings.SPACES_REGION = "syd1"
    mock_settings.SPACES_ENDPOINT = "https://syd1.digitaloceanspaces.com"
    mock_settings.SPACES_KEY = "key"
    mock_settings.SPACES_SECRET = "secret"
    mock_settings.SPACES_BUCKET = "unipulse"

    mock_client = MagicMock()
    mock_client.get_object.return_value = {"Body": MagicMock(read=lambda: b"file bytes")}
    mock_boto3.client.return_value = mock_client

    service = StorageService()
    data = service.download_file("materials/1/test.pdf")

    assert data == b"file bytes"
    mock_client.get_object.assert_called_once_with(
        Bucket="unipulse", Key="materials/1/test.pdf"
    )


@patch("services.storage_service.boto3")
@patch("services.storage_service.settings")
def test_download_file_failure(mock_settings, mock_boto3):
    mock_settings.SPACES_REGION = "syd1"
    mock_settings.SPACES_ENDPOINT = "https://syd1.digitaloceanspaces.com"
    mock_settings.SPACES_KEY = "key"
    mock_settings.SPACES_SECRET = "secret"
    mock_settings.SPACES_BUCKET = "unipulse"

    mock_client = MagicMock()
    mock_client.get_object.side_effect = ClientError(
        {"Error": {"Code": "NoSuchKey", "Message": "Not found"}}, "GetObject"
    )
    mock_boto3.client.return_value = mock_client

    service = StorageService()
    with pytest.raises(RuntimeError, match="Failed to download"):
        service.download_file("materials/1/missing.pdf")


@patch("services.storage_service.boto3")
@patch("services.storage_service.settings")
def test_delete_file(mock_settings, mock_boto3):
    mock_settings.SPACES_REGION = "syd1"
    mock_settings.SPACES_ENDPOINT = "https://syd1.digitaloceanspaces.com"
    mock_settings.SPACES_KEY = "key"
    mock_settings.SPACES_SECRET = "secret"
    mock_settings.SPACES_BUCKET = "unipulse"

    mock_client = MagicMock()
    mock_boto3.client.return_value = mock_client

    service = StorageService()
    service.delete_file("materials/1/test.pdf")

    mock_client.delete_object.assert_called_once_with(
        Bucket="unipulse", Key="materials/1/test.pdf"
    )


@patch("services.storage_service.boto3")
@patch("services.storage_service.settings")
def test_generate_presigned_url(mock_settings, mock_boto3):
    mock_settings.SPACES_REGION = "syd1"
    mock_settings.SPACES_ENDPOINT = "https://syd1.digitaloceanspaces.com"
    mock_settings.SPACES_KEY = "key"
    mock_settings.SPACES_SECRET = "secret"
    mock_settings.SPACES_BUCKET = "unipulse"

    mock_client = MagicMock()
    mock_client.generate_presigned_url.return_value = "https://signed-url.com/test"
    mock_boto3.client.return_value = mock_client

    service = StorageService()
    url = service.generate_presigned_url("materials/1/test.pdf", expires_in=600)

    assert url == "https://signed-url.com/test"
    mock_client.generate_presigned_url.assert_called_once_with(
        "get_object",
        Params={"Bucket": "unipulse", "Key": "materials/1/test.pdf"},
        ExpiresIn=600,
    )
