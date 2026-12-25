import logging
import os
from pathlib import Path
from typing import BinaryIO
from urllib.parse import urlsplit

import boto3
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError
from fastapi import HTTPException

from app.config import settings

logger = logging.getLogger(__name__)


class StorageService:
    """Uses S3-compatible storage, with local storage only when explicitly enabled."""

    def __init__(self):
        self.endpoint_url = getattr(settings, "S3_ENDPOINT_URL", "") or None
        self.bucket = getattr(settings, "S3_BUCKET_NAME", "") or settings.AWS_BUCKET
        if self.endpoint_url:
            self.access_key = getattr(settings, "S3_ACCESS_KEY", "") or ""
            self.secret_key = getattr(settings, "S3_SECRET_KEY", "") or ""
        else:
            self.access_key = getattr(settings, "S3_ACCESS_KEY", "") or settings.AWS_ACCESS_KEY
            self.secret_key = getattr(settings, "S3_SECRET_KEY", "") or settings.AWS_SECRET_KEY
        self.region = getattr(settings, "S3_REGION", "") or settings.AWS_REGION
        self.local_root = Path(getattr(settings, "LOCAL_STORAGE_DIR", os.path.join(os.getcwd(), "storage")))
        self.client = self._build_client()

    def _build_client(self):
        if not self.access_key or not self.secret_key:
            return None
        config = Config(
            signature_version="s3v4",
            s3={"addressing_style": "path"} if self.endpoint_url else {},
        )
        return boto3.client(
            "s3",
            aws_access_key_id=self.access_key,
            aws_secret_access_key=self.secret_key,
            region_name=self.region or "us-east-1",
            endpoint_url=self.endpoint_url,
            config=config,
        )

    def _ensure_local_path(self, key: str) -> Path:
        normalized_key = key.lstrip("/")
        path = self.local_root / normalized_key
        path.parent.mkdir(parents=True, exist_ok=True)
        return path

    def _require_storage_backend(self) -> None:
        if not self.client and not settings.ALLOW_LOCAL_STORAGE:
            raise HTTPException(
                status_code=503,
                detail=(
                    "Persistent object storage is not configured. Configure S3-compatible "
                    "storage, or explicitly enable local storage for development."
                ),
            )

    def upload_file(self, file_name: str, file_obj: BinaryIO | bytes, content_type: str | None = None) -> str:
        normalized_name = file_name.lstrip("/")
        self._require_storage_backend()
        if not self.client:
            path = self._ensure_local_path(normalized_name)
            payload = bytes(file_obj) if isinstance(file_obj, (bytes, bytearray)) else file_obj.read()
            path.write_bytes(payload)
            return normalized_name
        if not self.bucket:
            raise HTTPException(status_code=503, detail="Object storage bucket is not configured")
        payload = bytes(file_obj) if isinstance(file_obj, (bytes, bytearray)) else file_obj.read()
        try:
            self.client.put_object(
                Bucket=self.bucket,
                Key=normalized_name,
                Body=payload,
                ContentType=content_type or "application/octet-stream",
                # Keys are unique per upload and never overwritten, so browsers/CDNs can cache them.
                # Course materials are access-controlled and must not be cached publicly.
                CacheControl="private, no-store" if normalized_name.startswith("materials/") else "public, max-age=31536000, immutable",
            )
        except (BotoCoreError, ClientError) as exc:
            endpoint_host = urlsplit(self.endpoint_url).netloc if self.endpoint_url else "Amazon S3"
            logger.exception(
                "Object storage upload failed (bucket=%s, endpoint=%s, key_prefix=%s)",
                self.bucket,
                endpoint_host,
                normalized_name.partition("/")[0],
            )
            error_code = exc.response.get("Error", {}).get("Code") if isinstance(exc, ClientError) else None
            if error_code == "InvalidMimeType":
                raise HTTPException(
                    status_code=415,
                    detail="The storage bucket does not allow this type. Add another supported image and retry.",
                ) from exc
            raise HTTPException(
                status_code=502,
                detail="Object storage upload failed. Check the S3 endpoint, credentials, region, bucket, and permissions.",
            ) from exc
        return normalized_name

    def get_public_url(self, key: str) -> str:
        normalized_key = key.lstrip("/")
        self._require_storage_backend()
        if self.client:
            public_base_url = getattr(settings, "S3_PUBLIC_BASE_URL", "").strip().rstrip("/")
            if public_base_url:
                return f"{public_base_url}/{normalized_key}"
            if self.endpoint_url:
                if not self.bucket:
                    raise HTTPException(status_code=503, detail="Object storage bucket is not configured")
                return f"{self.endpoint_url.rstrip('/')}/{self.bucket}/{normalized_key}"
            if self.bucket and self.region:
                return f"https://{self.bucket}.s3.{self.region}.amazonaws.com/{normalized_key}"
            return normalized_key

        base_url = (getattr(settings, "BACKEND_BASE_URL", "") or "http://localhost:8000").rstrip("/")
        return f"{base_url}/storage/{normalized_key}"

    def download_file(self, key: str) -> bytes:
        normalized_key = key.lstrip("/")
        self._require_storage_backend()
        if self.client:
            if not self.bucket:
                raise HTTPException(status_code=503, detail="Object storage bucket is not configured")
            try:
                return self.client.get_object(Bucket=self.bucket, Key=normalized_key)["Body"].read()
            except ClientError as exc:
                error_code = exc.response.get("Error", {}).get("Code")
                if error_code in {"NoSuchKey", "404", "NotFound"}:
                    raise FileNotFoundError(normalized_key) from exc
                raise HTTPException(status_code=503, detail="Certificate storage is unavailable") from exc

        root = self.local_root.resolve()
        path = (root / normalized_key).resolve()
        if root not in path.parents:
            raise HTTPException(status_code=400, detail="Invalid storage key")
        return path.read_bytes()
