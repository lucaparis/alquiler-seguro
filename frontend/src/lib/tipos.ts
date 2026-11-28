// Tipos del contrato de la API (plan.md, sección 5). No cambiar sin avisar al backend.

export type Campania = {
  campania: string // "2022/23"
  lluvia_mm: number
  pago: number // 0 si no pagó
}

export type Cobertura = {
  normal_mm: number
  limite_mm: number
  alquiler_total: number
  cuota_anual: number
  cuota_por_ha: number
  veces_que_pago: number
  campanias_analizadas: number
  campanias: Campania[]
}

export type CoberturaParams = {
  lat: number
  lon: number
  hectareas: number
  quintales_por_ha: number
  precio_quintal: number
}

export type UltimaCampania = {
  campania: string
  lluvia_mm: number
  limite_mm: number
  habria_cobrado: boolean
}

export type AsistenteRequest = {
  mensaje: string
  contexto: CoberturaParams
}

export type AsistenteResponse = {
  respuesta: string
}

export type MensajeChat = {
  id: string
  rol: "productor" | "asistente"
  texto: string
  // Respuesta que no pudo llegar del backend: se muestra en rojo
  error?: boolean
}
