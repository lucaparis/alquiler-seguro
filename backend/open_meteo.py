import httpx

ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive"


def lluvia_historica(lat: float, lon: float) -> tuple[list[str], list]:
    r = httpx.get(ARCHIVE_URL, params={
        "latitude": lat, "longitude": lon,
        "start_date": "1980-12-01", "end_date": "2026-02-28",
        "daily": "precipitation_sum",
        "timezone": "America/Argentina/Buenos_Aires",
    }, timeout=30)
    r.raise_for_status()
    d = r.json()["daily"]
    return d["time"], d["precipitation_sum"]
