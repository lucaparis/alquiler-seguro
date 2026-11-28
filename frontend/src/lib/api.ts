import { coberturaEjemplo, ultimaCampaniaEjemplo } from "./datos-ejemplo"
import type {
  AsistenteRequest,
  AsistenteResponse,
  Cobertura,
  CoberturaParams,
  UltimaCampania,
} from "./tipos"

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000"
const USAR_EJEMPLO = import.meta.env.VITE_USAR_EJEMPLO === "true"

const DEMORA_EJEMPLO_MS = 800

function esperar(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function getCobertura(
  params: CoberturaParams
): Promise<Cobertura> {
  if (USAR_EJEMPLO) {
    await esperar(DEMORA_EJEMPLO_MS)
    return coberturaEjemplo
  }

  const query = new URLSearchParams({
    lat: String(params.lat),
    lon: String(params.lon),
    hectareas: String(params.hectareas),
    quintales_por_ha: String(params.quintales_por_ha),
    precio_quintal: String(params.precio_quintal),
  })

  let res: Response
  try {
    res = await fetch(`${API_URL}/cobertura?${query}`)
  } catch {
    throw new Error("No pudimos calcular tu cuota. Revisá tu conexión.")
  }

  if (!res.ok) {
    throw new Error("No pudimos calcular tu cuota")
  }

  return (await res.json()) as Cobertura
}

export async function getUltimaCampania(
  lat: number,
  lon: number
): Promise<UltimaCampania> {
  if (USAR_EJEMPLO) {
    await esperar(DEMORA_EJEMPLO_MS)
    return ultimaCampaniaEjemplo
  }

  const query = new URLSearchParams({ lat: String(lat), lon: String(lon) })
  const res = await fetch(`${API_URL}/ultima-campania?${query}`)
  if (!res.ok) {
    throw new Error("No pudimos traer la última campaña")
  }
  return (await res.json()) as UltimaCampania
}

export async function postAsistente(
  req: AsistenteRequest
): Promise<AsistenteResponse> {
  if (USAR_EJEMPLO) {
    await esperar(DEMORA_EJEMPLO_MS)
    return {
      respuesta:
        "El verano pasado llovieron 152 mm en tu campo, por debajo del límite de 221 mm, así que habrías cobrado el alquiler completo.",
    }
  }

  const res = await fetch(`${API_URL}/asistente`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  })
  if (!res.ok) {
    throw new Error("No pude responder, probá de nuevo")
  }
  return (await res.json()) as AsistenteResponse
}
