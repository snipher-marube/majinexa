import csv
import json
from io import StringIO

from django.http import StreamingHttpResponse


def rows(assets):
    return assets.values_list(
        "pk", "code", "name", "kind", "status", "updated_at", "location"
    ).iterator(chunk_size=500)


def csv_rows(assets):
    buffer = StringIO(newline="")
    writer = csv.writer(buffer)
    writer.writerow(
        ["id", "code", "name", "kind", "status", "updated_at", "longitude", "latitude"]
    )
    yield buffer.getvalue()
    for pk, code, name, kind, status, updated, point in rows(assets):
        buffer.seek(0)
        buffer.truncate()
        # A quoted CSV cell can still be evaluated by a spreadsheet.
        if name.lstrip().startswith(
            ("=", "+", "-", "@", "＝", "＋", "－", "＠")
        ) or name.startswith(("\t", "\r", "\n")):
            name = "'" + name
        writer.writerow(
            [pk, code, name, kind, status, updated.isoformat(), point.x, point.y]
        )
        yield buffer.getvalue()


def geojson_rows(assets):
    yield '{"type":"FeatureCollection","features":['
    for index, (pk, code, name, kind, status, updated, point) in enumerate(
        rows(assets)
    ):
        if index:
            yield ","
        yield json.dumps(
            {
                "type": "Feature",
                "id": str(pk),
                "geometry": {"type": "Point", "coordinates": [point.x, point.y]},
                "properties": {
                    "code": code,
                    "name": name,
                    "kind": kind,
                    "status": status,
                    "updated_at": updated.isoformat(),
                },
            },
            ensure_ascii=False,
        )
    yield "]}"


def download(assets, extension):
    csv_file = extension == "csv"
    return StreamingHttpResponse(
        csv_rows(assets) if csv_file else geojson_rows(assets),
        content_type="text/csv; charset=utf-8" if csv_file else "application/geo+json",
        headers={
            "Content-Disposition": f'attachment; filename="majinexa-assets.{extension}"'
        },
    )
