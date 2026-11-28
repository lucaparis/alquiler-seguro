import os
from pathlib import Path

import httpx
import httpx2
from dotenv import load_dotenv
from google import genai
from google.genai import errors, types

from calculo import (calcular_alquiler, calcular_cobertura,
                     evaluar_ultima_campania, lluvia_por_campania)
from open_meteo import lluvia_historica

load_dotenv(Path(__file__).parent / ".env")

INSTRUCCION = (
    "Respondé en español rioplatense simple, para un productor agropecuario. "
    "Usá solo los números que devuelven las herramientas. "
    "Nunca inventes cifras. Si falta un dato, pedilo. "
    "Hoy es noviembre de 2026. La campaña 2026/27 empieza el 1 de diciembre "
    "y todavía no tiene datos; la última campaña completa es 2025/26, así que "
    "cuando pregunten por 'este año' o 'el verano', explicá eso y usá 2025/26. "
    "Mostrá los montos en pesos con separador de miles (por ejemplo, $15.000.000). "
    "Respondé en pocas oraciones. "
    "Cuando digas que el productor cobra o habría cobrado, aclará el monto. "
    "No uses Markdown: respondé solo con texto plano."
)


# Si el modelo está saturado, Gemini a veces deja la conexión abierta sin
# responder: cortamos cada pedido a los 20 s (Gemini contesta 504 o se corta
# la conexión) y probamos con el de respaldo.
TIMEOUT_MS = 20_000
# google-genai usa httpx o httpx2 según la versión: atajamos los dos
TIMEOUTS = (httpx.TimeoutException, httpx2.TimeoutException)


class AsistenteError(Exception):
    pass


def _lluvias(lat: float, lon: float) -> dict[int, float]:
    fechas, lluvias = lluvia_historica(lat, lon)
    return lluvia_por_campania(fechas, lluvias)


def obtener_cobertura(lat: float, lon: float, hectareas: float,
                      quintales_por_ha: float, precio_quintal: float) -> dict:
    """Calcula límite de lluvia, alquiler, cuota anual y cuántas veces pagó el seguro."""
    try:
        r = calcular_cobertura(_lluvias(lat, lon), hectareas, quintales_por_ha, precio_quintal)
    except Exception as e:
        return {"error": f"No se pudieron obtener los datos de lluvia: {e}"}
    r.pop("campanias")
    return r


def obtener_ultima_campania(lat: float, lon: float, hectareas: float,
                            quintales_por_ha: float, precio_quintal: float) -> dict:
    """Lluvia de la última campaña completa (2025/26), el límite, si habría cobrado
    y el monto en pesos que habría cobrado (monto_a_cobrar, ya calculado)."""
    try:
        r = evaluar_ultima_campania(_lluvias(lat, lon))
    except Exception as e:
        return {"error": f"No se pudieron obtener los datos de lluvia: {e}"}
    alquiler = calcular_alquiler(hectareas, quintales_por_ha, precio_quintal)
    r["monto_a_cobrar"] = round(alquiler) if r["habria_cobrado"] else 0
    return r


def _generar(client, modelo: str, mensaje: str, contexto: dict):
    return client.models.generate_content(
        model=modelo,
        contents=f"Datos del productor: {contexto}\n\nPregunta: {mensaje}",
        config=types.GenerateContentConfig(
            system_instruction=INSTRUCCION,
            tools=[obtener_cobertura, obtener_ultima_campania],
        ),
    )


def responder(mensaje: str, contexto: dict) -> str:
    api_key, modelo = os.getenv("GEMINI_API_KEY"), os.getenv("GEMINI_MODEL")
    respaldo = os.getenv("GEMINI_MODEL_RESPALDO")
    if not api_key or not modelo:
        raise AsistenteError("Falta configurar GEMINI_API_KEY o GEMINI_MODEL")
    try:
        client = genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(timeout=TIMEOUT_MS),
        )
        try:
            resp = _generar(client, modelo, mensaje, contexto)
        except (errors.APIError, *TIMEOUTS) as e:
            saturado = not isinstance(e, errors.APIError) or e.code in (429, 503, 504)
            if not saturado or not respaldo:
                raise
            resp = _generar(client, respaldo, mensaje, contexto)
    except Exception as e:
        raise AsistenteError(f"Falló el asistente de IA: {e}")
    if not resp.text:
        raise AsistenteError("El asistente de IA no devolvió una respuesta")
    return resp.text
