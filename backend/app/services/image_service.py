"""Shrink uploaded images before storing them so pages load quickly.

Admins and students often upload camera photos (4000px+, several MB) that are displayed
at a few hundred pixels. We resize to a sensible maximum and re-encode as WebP, which is
typically 5-20x smaller with no visible quality loss. If anything goes wrong, the original
bytes are returned unchanged so uploads never fail because of optimization.
"""

import io
import logging

from PIL import Image, ImageOps

logger = logging.getLogger("app.images")

# Long-edge limits per use case (pixels).
HERO_MAX_DIMENSION = 2400
CONTENT_MAX_DIMENSION = 1600
PORTRAIT_MAX_DIMENSION = 1000
AVATAR_MAX_DIMENSION = 512

WEBP_QUALITY = 82
# Refuse to decode absurdly large images (decompression bombs). ~50 megapixels.
Image.MAX_IMAGE_PIXELS = 50_000_000


def optimize_image(contents: bytes, content_type: str, extension: str, max_dimension: int) -> tuple[bytes, str, str]:
    """Return (bytes, content_type, extension) for the optimized image.

    Falls back to the original upload if the optimized version is not smaller or the image
    cannot be processed.
    """
    try:
        with Image.open(io.BytesIO(contents)) as image:
            if getattr(image, "is_animated", False):
                return contents, content_type, extension

            image = ImageOps.exif_transpose(image)  # respect phone camera rotation
            image.thumbnail((max_dimension, max_dimension), Image.Resampling.LANCZOS)

            has_alpha = image.mode in ("RGBA", "LA") or (image.mode == "P" and "transparency" in image.info)
            image = image.convert("RGBA" if has_alpha else "RGB")

            output = io.BytesIO()
            image.save(output, format="WEBP", quality=WEBP_QUALITY, method=4)
            optimized = output.getvalue()
    except Exception:  # noqa: BLE001 - optimization must never break an upload
        logger.warning("Image optimization failed; storing original upload", exc_info=True)
        return contents, content_type, extension

    if len(optimized) >= len(contents):
        return contents, content_type, extension
    return optimized, "image/webp", ".webp"
