from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
import httpx

from calculo import calcular_cobertura, lluvia_por_campania
from open_meteo import lluvia_historica

app = FastAPI(title="Alquiler Seguro")
app.add_middleware(CORSMiddleware, allow_origins=["*"],
                   allow_methods=["*"], allow_headers=["*"])


@app.get("/cobertura")
def cobertura(lat: float, lon: float,
              hectareas: float = Query(gt=0),
              quintales_por_ha: float = Query(gt=0),
              precio_quintal: float = Query(gt=0)):
    try:
        fechas, lluvias = lluvia_historica(lat, lon)
    except httpx.HTTPError:
        raise HTTPException(502, "No se pudo consultar Open-Meteo")
    return calcular_cobertura(lluvia_por_campania(fechas, lluvias),
                              hectareas, quintales_por_ha, precio_quintal)
