from math import asin, cos, radians, sin, sqrt


EARTH_RADIUS_KM = 6371.0088


def distance_km(lat1, lon1, lat2, lon2):
    a, b = radians(lat1), radians(lat2)
    dlat = b - a
    dlon = radians(lon2 - lon1)
    h = sin(dlat / 2) ** 2 + cos(a) * cos(b) * sin(dlon / 2) ** 2
    return EARTH_RADIUS_KM * 2 * asin(sqrt(min(1.0, max(0.0, h))))
