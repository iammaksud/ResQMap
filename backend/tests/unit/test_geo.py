import pytest
from app.utils.geo import distance_km


def test_same_point():
    assert distance_km(23.75, 90.4, 23.75, 90.4) == 0


def test_antimeridian():
    assert distance_km(0, 179.9, 0, -179.9) == pytest.approx(22.239, rel=0.001)


def test_antipodal():
    assert distance_km(0, 0, 0, 180) == pytest.approx(20015.114, rel=0.001)


def test_poles():
    assert distance_km(90, -180, 90, 180) == pytest.approx(0, abs=1e-9)
