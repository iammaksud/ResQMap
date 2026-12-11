import pytest

from app.services.hazard_service import reliability, TRANSITIONS


@pytest.mark.parametrize('count,expected', [(0, 'low'), (1, 'low'), (2, 'medium'), (4, 'medium'), (5, 'high'), (50, 'high')])
def test_reliability_is_display_only(count, expected):
    assert reliability(count) == expected


def test_removed_is_terminal():
    assert TRANSITIONS['removed'] == set()
