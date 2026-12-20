"""Estimate XYZ raster tile counts for a non-wrapping WGS84 rectangle."""

import argparse
import math


def tile_count(west: float, south: float, east: float, north: float, zoom: int) -> int:
    size = 2**zoom

    def x(lon: float) -> float:
        return (lon + 180) / 360 * size

    def y(lat: float) -> float:
        return (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) * size / 2

    return (math.ceil(x(east)) - math.floor(x(west))) * (
        math.ceil(y(south)) - math.floor(y(north))
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("bounds", type=float, nargs=4, metavar="DEG")
    parser.add_argument("--max-zoom", type=int, default=15)
    parser.add_argument(
        "--kib", type=float, default=30, help="Assumed mean KiB per tile"
    )
    args = parser.parse_args()
    west, south, east, north = args.bounds
    if not (
        -180 <= west < east <= 180
        and -85.051128 <= south < north <= 85.051128
        and 0 <= args.max_zoom <= 24
        and 0 < args.kib < math.inf
    ):
        parser.error(
            "Expected west south east north within Web Mercator, zoom 0–24 and positive KiB."
        )
    count = 0
    for z in range(args.max_zoom + 1):
        count += tile_count(west, south, east, north, z)
        print(f"0–{z}: {count:,} tiles, {count * args.kib / 1024:.2f} MiB")
