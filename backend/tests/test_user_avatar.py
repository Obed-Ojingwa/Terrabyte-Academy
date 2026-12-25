import asyncio
from io import BytesIO
from types import SimpleNamespace
from uuid import uuid4

import pytest
from botocore.exceptions import ClientError
from fastapi import HTTPException
from starlette.datastructures import Headers, UploadFile

from app.api.v1 import storage, users
from app.services import storage_service


class FakeDB:
    def __init__(self):
        self.added = []
        self.committed = False

    def add(self, instance):
        self.added.append(instance)

    async def commit(self):
        self.committed = True

    async def refresh(self, instance):
        return None


def make_upload(contents: bytes, content_type: str = "image/png", filename: str = "avatar.png") -> UploadFile:
    return UploadFile(
        filename=filename,
        file=BytesIO(contents),
        headers=Headers({"content-type": content_type}),
    )


def test_avatar_upload_rejects_non_students():
    with pytest.raises(HTTPException) as error:
        asyncio.run(
            users.upload_my_avatar(
                make_upload(b"\x89PNG\r\n\x1a\nimage"),
                SimpleNamespace(id=uuid4(), role=SimpleNamespace(name="tutor")),
                FakeDB(),
            )
        )

    assert error.value.status_code == 403


def test_avatar_upload_rejects_invalid_image_content():
    with pytest.raises(HTTPException) as error:
        asyncio.run(
            users.upload_my_avatar(
                make_upload(b"not a png"),
                SimpleNamespace(id=uuid4(), role=SimpleNamespace(name="student")),
                FakeDB(),
            )
        )

    assert error.value.status_code == 415


def test_avatar_upload_rejects_files_over_size_limit():
    with pytest.raises(HTTPException) as error:
        asyncio.run(
            users.upload_my_avatar(
                make_upload(b"\x89PNG\r\n\x1a\n" + b"x" * users.MAX_AVATAR_SIZE),
                SimpleNamespace(id=uuid4(), role=SimpleNamespace(name="student")),
                FakeDB(),
            )
        )

    assert error.value.status_code == 413


def test_student_avatar_upload_persists_storage_url(monkeypatch):
    uploaded = {}

    class FakeStorage:
        def upload_file(self, key, contents, content_type):
            uploaded.update(key=key, contents=contents, content_type=content_type)

        def get_public_url(self, key):
            return f"https://cdn.example/{key}"

    monkeypatch.setattr(users, "StorageService", FakeStorage)
    student = SimpleNamespace(id=uuid4(), role=SimpleNamespace(name="student"), avatar_url=None)
    db = FakeDB()

    result = asyncio.run(
        users.upload_my_avatar(
            make_upload(b"\x89PNG\r\n\x1a\nimage"),
            student,
            db,
        )
    )

    assert result["avatar_url"].startswith("https://cdn.example/avatars/")
    assert student.avatar_url == result["avatar_url"]
    assert uploaded["content_type"] == "image/png"
    assert db.added == [student]
    assert db.committed


def test_course_thumbnail_upload_validates_image_and_uses_generated_key(monkeypatch):
    uploaded = {}

    class FakeStorage:
        def upload_file(self, key, contents, content_type):
            uploaded.update(key=key, contents=contents, content_type=content_type)

        def get_public_url(self, key):
            return f"https://cdn.example/{key}"

    monkeypatch.setattr(storage, "StorageService", FakeStorage)
    admin = SimpleNamespace(id=uuid4(), role=SimpleNamespace(name="admin"))
    content = b"\x89PNG\r\n\x1a\nimage"

    result = asyncio.run(
        storage.upload_course_thumbnail(
            make_upload(content, filename="../../unsafe.png"),
            admin,
        )
    )

    assert result["key"].startswith(f"course-thumbnails/{admin.id}/")
    assert result["key"].endswith(".png")
    assert "unsafe" not in result["key"]
    assert result["url"] == f"https://cdn.example/{result['key']}"
    assert uploaded == {
        "key": result["key"],
        "contents": content,
        "content_type": "image/png",
    }


@pytest.mark.parametrize(
    ("contents", "content_type", "expected_status"),
    [
        (b"not an image", "image/png", 415),
        (b"\x89PNG\r\n\x1a\n" + b"x" * storage.MAX_COURSE_THUMBNAIL_SIZE, "image/png", 413),
        (b"<svg></svg>", "image/svg+xml", 415),
    ],
    ids=["invalid-signature", "oversized-image", "svg-image"],
)
def test_course_thumbnail_upload_rejects_invalid_files(contents, content_type, expected_status):
    admin = SimpleNamespace(id=uuid4(), role=SimpleNamespace(name="admin"))

    with pytest.raises(HTTPException) as error:
        asyncio.run(storage.upload_course_thumbnail(make_upload(contents, content_type), admin))

    assert error.value.status_code == expected_status


def test_upload_requires_persistent_storage_by_default(monkeypatch, tmp_path):
    monkeypatch.setattr(storage_service.settings, "ALLOW_LOCAL_STORAGE", False)
    monkeypatch.setattr(storage_service.settings, "LOCAL_STORAGE_DIR", str(tmp_path))
    monkeypatch.setattr(storage_service.StorageService, "_build_client", lambda self: None)
    service = storage_service.StorageService()

    with pytest.raises(HTTPException) as error:
        service.upload_file("homepage-hero/image.png", b"image", "image/png")

    assert error.value.status_code == 503
    assert "Persistent object storage is not configured" in error.value.detail
    assert not (tmp_path / "homepage-hero" / "image.png").exists()


def test_local_storage_remains_available_when_explicitly_enabled(monkeypatch, tmp_path):
    monkeypatch.setattr(storage_service.settings, "ALLOW_LOCAL_STORAGE", True)
    monkeypatch.setattr(storage_service.settings, "LOCAL_STORAGE_DIR", str(tmp_path))
    monkeypatch.setattr(storage_service.StorageService, "_build_client", lambda self: None)
    service = storage_service.StorageService()

    key = service.upload_file("homepage-hero/image.png", b"image", "image/png")

    assert key == "homepage-hero/image.png"
    assert service.download_file(key) == b"image"


def test_s3_public_base_url_can_route_images_through_backend(monkeypatch):
    monkeypatch.setattr(storage_service.settings, "ALLOW_LOCAL_STORAGE", False)
    monkeypatch.setattr(storage_service.settings, "S3_ENDPOINT_URL", "https://project.supabase.co/storage/v1/s3")
    monkeypatch.setattr(storage_service.settings, "S3_PUBLIC_BASE_URL", "https://api.example.com/storage/")
    monkeypatch.setattr(storage_service.settings, "S3_BUCKET_NAME", "academy-assets")
    monkeypatch.setattr(storage_service.StorageService, "_build_client", lambda self: object())
    service = storage_service.StorageService()

    url = service.get_public_url("course-thumbnails/image.webp")

    assert url == "https://api.example.com/storage/course-thumbnails/image.webp"


def test_custom_s3_endpoint_uses_path_style_requests(monkeypatch):
    created = {}
    monkeypatch.setattr(storage_service.settings, "S3_ENDPOINT_URL", "https://project.supabase.co/storage/v1/s3")
    monkeypatch.setattr(storage_service.settings, "S3_ACCESS_KEY", "access")
    monkeypatch.setattr(storage_service.settings, "S3_SECRET_KEY", "secret")
    monkeypatch.setattr(storage_service.boto3, "client", lambda service, **kwargs: created.update(kwargs) or object())

    storage_service.StorageService()

    assert created["config"].s3["addressing_style"] == "path"


def test_s3_upload_failure_is_logged_and_returns_actionable_error(monkeypatch, caplog):
    class FailedS3Client:
        def put_object(self, **kwargs):
            raise ClientError(
                {"Error": {"Code": "AccessDenied", "Message": "Upload is not permitted"}},
                "PutObject",
            )

    monkeypatch.setattr(storage_service.settings, "ALLOW_LOCAL_STORAGE", False)
    monkeypatch.setattr(storage_service.settings, "S3_ENDPOINT_URL", "https://project.supabase.co/storage/v1/s3")
    monkeypatch.setattr(storage_service.settings, "S3_BUCKET_NAME", "academy-assets")
    monkeypatch.setattr(storage_service.StorageService, "_build_client", lambda self: FailedS3Client())
    service = storage_service.StorageService()

    with pytest.raises(HTTPException) as error:
        service.upload_file("homepage-hero/image.webp", b"image", "image/webp")

    assert error.value.status_code == 502
    assert "Check the S3 endpoint, credentials, region, bucket, and permissions" in error.value.detail
    assert "AccessDenied" in caplog.text


def test_s3_webp_mime_rejection_explains_bucket_configuration(monkeypatch):
    class RejectedWebpClient:
        def put_object(self, **kwargs):
            raise ClientError(
                {"Error": {"Code": "InvalidMimeType", "Message": "mime type image/webp is not supported"}},
                "PutObject",
            )

    monkeypatch.setattr(storage_service.settings, "ALLOW_LOCAL_STORAGE", False)
    monkeypatch.setattr(storage_service.settings, "S3_ENDPOINT_URL", "https://project.supabase.co/storage/v1/s3")
    monkeypatch.setattr(storage_service.settings, "S3_BUCKET_NAME", "academy-assets")
    monkeypatch.setattr(storage_service.StorageService, "_build_client", lambda self: RejectedWebpClient())
    service = storage_service.StorageService()

    with pytest.raises(HTTPException) as error:
        service.upload_file("homepage-hero/image.webp", b"image", "image/webp")

    assert error.value.status_code == 415
    assert "Add image/webp to its allowed MIME types" in error.value.detail
