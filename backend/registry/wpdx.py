"""Offline rehearsal only. Input evidence must come from one provider and scope."""

from collections import defaultdict
from collections.abc import Iterable
from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal


@dataclass(frozen=True)
class Visit:
    observation_id: str
    point_id: str
    latitude: Decimal
    longitude: Decimal
    precision_verified: bool
    field_time: datetime | None
    collector: str
    water_present: bool | None
    source: str = ""
    technology: str = ""


def rehearse(
    visits: Iterable[Visit],
) -> tuple[list[dict[str, str]], dict[str, str], int]:
    """Return candidate rows, holds by observation key, and collapsed replay count."""
    groups: dict[str, list[Visit]] = defaultdict(list)
    for visit in visits:
        key = visit.observation_id.strip()
        if not key:
            raise ValueError("A stable observation key is required")
        groups[key].append(visit)

    rows = []
    held = {}
    repeats = 0
    for key, group in groups.items():
        v = group[0]
        repeats += len(group) - 1
        if any(
            other != v
            or other.field_time
            and v.field_time
            and other.field_time.date() != v.field_time.date()
            for other in group[1:]
        ):
            held[key] = "conflicting revisions"
        elif not v.precision_verified or not (
            v.latitude.is_finite()
            and v.longitude.is_finite()
            and -90 <= v.latitude <= 90
            and -180 <= v.longitude <= 180
        ):
            held[key] = "unverified coordinates"
        elif not v.field_time or v.field_time.utcoffset() is None:
            held[key] = "missing local visit time"
        elif not v.collector.strip():
            held[key] = "missing collector"
        elif not isinstance(v.water_present, bool):
            held[key] = "unknown water presence"
        elif not (v.source.strip() or v.technology.strip()):
            held[key] = "missing source or technology"
        else:
            rows.append(
                {
                    "#lat_deg": format(v.latitude, "f"),
                    "#lon_deg": format(v.longitude, "f"),
                    "#status_id": "Yes" if v.water_present else "No",
                    "#report_date": v.field_time.date().isoformat(),
                    "#source": v.collector.strip(),
                    "#water_source": v.source.strip(),
                    "#water_tech": v.technology.strip(),
                    "#activity_id": v.point_id.strip(),
                }
            )
    return rows, held, repeats
