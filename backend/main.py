from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
import httpx

from pydantic import BaseModel

from asistente import AsistenteError, responder
from calculo import calcular_cobertura, evaluar_ultima_campania, lluvia_por_campania
from open_meteo import lluvia_historica

app = FastAPI(title="Alquiler Seguro")
app.add_middleware(CORSMiddleware, allow_origins=["*"],
                   allow_methods=["*"], allow_headers=["*"])


class ConsultaAsistente(BaseModel):
    mensaje: str
    contexto: dict = {}


def _lluvias(lat: float, lon: float) -> dict[int, float]:
    try:
        fechas, lluvias = lluvia_historica(lat, lon)
    except httpx.HTTPError:
        raise HTTPException(502, "No se pudo consultar Open-Meteo")
    return lluvia_por_campania(fechas, lluvias)


@app.get("/cobertura")
def cobertura(lat: float, lon: float,
              hectareas: float = Query(gt=0),
              quintales_por_ha: float = Query(gt=0),
              precio_quintal: float = Query(gt=0)):
    return calcular_cobertura(_lluvias(lat, lon), hectareas,
                              quintales_por_ha, precio_quintal)


@app.post("/asistente")
def asistente(c: ConsultaAsistente):
    try:
        return {"respuesta": responder(c.mensaje, c.contexto)}
    except AsistenteError as e:
        raise HTTPException(502, str(e))


@app.get("/ultima-campania")
def ultima_campania(lat: float, lon: float):
    return evaluar_ultima_campania(_lluvias(lat, lon))
