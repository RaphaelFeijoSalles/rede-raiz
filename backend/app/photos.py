import base64
import binascii
import io
import secrets
import warnings

from fastapi import HTTPException
from PIL import Image, ImageOps, UnidentifiedImageError

from .models import ProductPhoto

PREFIX = "/api/photos/"


def photo_path(db, user, image, photo_data=None):
    if photo_data:
        try:
            raw = base64.b64decode(photo_data, validate=True)
            if len(raw) > 2_000_000:
                raise ValueError("too large")
            with warnings.catch_warnings():
                warnings.simplefilter("error", Image.DecompressionBombWarning)
                with Image.open(io.BytesIO(raw)) as source:
                    if (
                        source.format not in ("JPEG", "PNG", "WEBP")
                        or source.width * source.height > 16_000_000
                    ):
                        raise ValueError("unsupported image")
                    source = ImageOps.exif_transpose(source)
                    source.thumbnail((1280, 1280))
                    result = io.BytesIO()
                    source.convert("RGB").save(result, "JPEG", quality=82, optimize=True)
        except (
            ValueError,
            OSError,
            binascii.Error,
            UnidentifiedImageError,
            Image.DecompressionBombError,
            Image.DecompressionBombWarning,
        ):
            raise HTTPException(422, "Foto inválida. Use JPG, PNG ou WebP até 2 MB.") from None
        photo = ProductPhoto(id=secrets.token_hex(16), owner_id=user.id, content=result.getvalue())
        db.add(photo)
        return PREFIX + photo.id
    if image.startswith(PREFIX):
        photo = db.get(ProductPhoto, image.removeprefix(PREFIX))
        if not photo or photo.owner_id != user.id:
            raise HTTPException(403, "Foto não pertence ao anunciante")
    return image
