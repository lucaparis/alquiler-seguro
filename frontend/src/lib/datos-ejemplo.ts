import type { Cobertura, UltimaCampania } from "./tipos"

// DATOS DE EJEMPLO para maquetar sin backend. Respetan el caso verificado de
// plan.md (Venado Tuerto: mediana 315 mm, límite 221 mm, 5 pagos, 2022/23 = 117 mm,
// 2025/26 = 152 mm), pero la lluvia del resto de las campañas es inventada.
// Reemplazar por la respuesta real de GET /cobertura.

const ALQUILER = 15_000_000

const lluviaPorCampania: Record<string, number> = {
  "1988/89": 198,
  "2012/13": 205,
  "2017/18": 189,
  "2022/23": 117,
  "2025/26": 152,
}

function lluviaInventada(anio: number) {
  // Serie determinista alrededor de la mediana, siempre por encima del límite
  const v =
    315 + Math.round(Math.sin(anio * 1.7) * 70 + Math.cos(anio * 0.9) * 45)
  return Math.max(232, v)
}

const campanias = Array.from({ length: 46 }, (_, i) => {
  const anio = 1980 + i
  const nombre = `${anio}/${String((anio + 1) % 100).padStart(2, "0")}`
  const lluvia_mm = lluviaPorCampania[nombre] ?? lluviaInventada(anio)
  return { campania: nombre, lluvia_mm, pago: lluvia_mm < 221 ? ALQUILER : 0 }
})

export const coberturaEjemplo: Cobertura = {
  normal_mm: 315,
  limite_mm: 221,
  alquiler_total: ALQUILER,
  cuota_anual: 2_119_565,
  cuota_por_ha: 21_196,
  veces_que_pago: 5,
  campanias_analizadas: 46,
  campanias,
}

export const ultimaCampaniaEjemplo: UltimaCampania = {
  campania: "2025/26",
  lluvia_mm: 152,
  limite_mm: 221,
  habria_cobrado: true,
}
