import csv
from dataclasses import replace
from datetime import datetime
from decimal import Decimal
from pathlib import Path

import pytest

from .wpdx import Visit, rehearse

march = Visit(
    "m",
    "DEMO-17",
    Decimal("-1.234567"),
    Decimal("36.543210"),
    True,
    datetime.fromisoformat("2025-03-01T00:15:00+03:00"),
    "Synthetic Survey Team",
    True,
    "borehole",
)


def test_local_dates_history_and_replay():
    april = replace(
        march,
        observation_id="a",
        field_time=datetime.fromisoformat("2025-04-02T10:00:00+03:00"),
        water_present=False,
    )
    with (
        Path(__file__).parents[2] / "docs/examples/wpdx-synthetic.csv"
    ).open() as fixture:
        assert rehearse([march, april, march]) == (list(csv.DictReader(fixture)), {}, 1)
    assert rehearse([march, replace(march, water_present=False)]) == (
        [],
        {"m": "conflicting revisions"},
        1,
    )
    with pytest.raises(ValueError):
        rehearse([replace(march, observation_id=" ")])


def test_missing_evidence():
    for change in (
        dict(precision_verified=False),
        dict(latitude=Decimal(91)),
        dict(field_time=None),
        dict(field_time=datetime(2025, 3, 1)),
        dict(collector=" "),
        dict(water_present=None),
        dict(source=""),
    ):
        rows, held, repeats = rehearse([replace(march, **change)])
        assert not rows and held["m"] and not repeats
    assert (
        rehearse(
            [replace(march, latitude=Decimal(0), source="", technology="hand pump")]
        )[0][0]["#lat_deg"]
        == "0"
    )
