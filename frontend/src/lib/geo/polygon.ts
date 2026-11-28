// Cálculos geográficos puros sobre polígonos en WGS84 (sin dependencias).

export type Punto = { lat: number; lon: number }

// Radio ecuatorial de WGS84, el mismo que usan Leaflet y turf para áreas.
const RADIO_TIERRA_M = 6378137
const rad = (g: number) => (g * Math.PI) / 180

/**
 * Área geodésica del polígono en hectáreas (exceso esférico, como
 * L.GeometryUtil.geodesicArea). El anillo puede venir abierto o cerrado y en
 * cualquier sentido de giro. Menos de 3 vértices → 0.
 */
export function areaHa(puntos: Punto[]): number {
  const n = puntos.length
  if (n < 3) return 0
  let suma = 0
  for (let i = 0; i < n; i++) {
    const p1 = puntos[i]
    const p2 = puntos[(i + 1) % n]
    suma +=
      rad(p2.lon - p1.lon) * (2 + Math.sin(rad(p1.lat)) + Math.sin(rad(p2.lat)))
  }
  const m2 = Math.abs((suma * RADIO_TIERRA_M * RADIO_TIERRA_M) / 2)
  return m2 / 10_000
}

/**
 * Centroide del polígono (fórmula del área con signo, en grados). Para un
 * campo de unos km la distorsión plana es despreciable. Si el polígono es
 * degenerado (área ~0) devuelve el promedio de los vértices.
 */
export function centroide(puntos: Punto[]): Punto {
  const n = puntos.length
  if (n === 0) throw new Error("centroide: el polígono no tiene vértices")
  const promedio = () => ({
    lat: puntos.reduce((s, p) => s + p.lat, 0) / n,
    lon: puntos.reduce((s, p) => s + p.lon, 0) / n,
  })
  if (n < 3) return promedio()

  // Coordenadas relativas al primer vértice para no perder precisión
  const o = puntos[0]
  let a = 0
  let cx = 0
  let cy = 0
  for (let i = 0; i < n; i++) {
    const x1 = puntos[i].lon - o.lon
    const y1 = puntos[i].lat - o.lat
    const x2 = puntos[(i + 1) % n].lon - o.lon
    const y2 = puntos[(i + 1) % n].lat - o.lat
    const cruz = x1 * y2 - x2 * y1
    a += cruz
    cx += (x1 + x2) * cruz
    cy += (y1 + y2) * cruz
  }
  if (Math.abs(a) < 1e-14) return promedio()
  return { lat: o.lat + cy / (3 * a), lon: o.lon + cx / (3 * a) }
}
