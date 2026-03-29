import boto3
from botocore.exceptions import ClientError

from config import settings


class StorageService:
    def __init__(self):
        self.client = boto3.client(
            "s3",
            region_name=settings.SPACES_REGION,
            endpoint_url=settings.SPACES_ENDPOINT,
            aws_access_key_id=settings.SPACES_KEY,
            aws_secret_access_key=settings.SPACES_SECRET,
        )
        self.bucket = settings.SPACES_BUCKET

    def upload_file(
        self,
        file_bytes: bytes,
        key: str,
        content_type: str = "application/octet-stream",
    ) -> str:
        """Upload a file. Returns the file URL."""
        try:
            self.client.put_object(
                Bucket=self.bucket,
                Key=key,
                Body=file_bytes,
                ContentType=content_type,
                ACL="private",
            )
            return f"{settings.SPACES_ENDPOINT}/{self.bucket}/{key}"
        except ClientError as e:
            raise RuntimeError(f"Failed to upload {key}: {e}")

    def download_file(self, key: str) -> bytes:
        """Download a file. Returns raw bytes."""
        try:
            response = self.client.get_object(Bucket=self.bucket, Key=key)
            return response["Body"].read()
        except ClientError as e:
            raise RuntimeError(f"Failed to download {key}: {e}")

    def delete_file(self, key: str) -> None:
        """Delete a file from Spaces."""
        try:
            self.client.delete_object(Bucket=self.bucket, Key=key)
        except ClientError as e:
            raise RuntimeError(f"Failed to delete {key}: {e}")

    def generate_presigned_url(self, key: str, expires_in: int = 3600) -> str:
        """Generate a temporary access URL for a private file."""
        try:
            return self.client.generate_presigned_url(
                "get_object",
                Params={"Bucket": self.bucket, "Key": key},
                ExpiresIn=expires_in,
            )
        except ClientError as e:
            raise RuntimeError(f"Failed to generate presigned URL for {key}: {e}")

