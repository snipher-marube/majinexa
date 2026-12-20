import math

from django.contrib.gis.geos import Polygon
from django.db.models import Q
from rest_framework.exceptions import ValidationError


def within_bounds(assets, bbox: str | None):
    if bbox is None:
        return assets
    try:
        west, south, east, north = map(float, bbox.split(","))
    except ValueError as exc:
        raise ValidationError({"bbox": "Expected west,south,east,north."}) from exc
    if not (
        all(math.isfinite(value) for value in (west, south, east, north))
        and -180 <= west <= 180
        and -180 <= east <= 180
        and -90 <= south < north <= 90
        and west != east
        and (west, east) != (180, -180)
    ):
        raise ValidationError({"bbox": "Invalid WGS84 bounds."})

    def overlaps(left, right):
        polygon = Polygon.from_bbox((left, south, right, north))
        polygon.srid = 4326
        return Q(location__intersects=polygon)

    if west < east:
        return assets.filter(overlaps(west, east))
    # Split windows that cross the antimeridian.
    if west == 180 or east == -180:
        raise ValidationError(
            {"bbox": "Use -180 for the west edge or 180 for the east edge."}
        )
    return assets.filter(overlaps(west, 180) | overlaps(-180, east))
