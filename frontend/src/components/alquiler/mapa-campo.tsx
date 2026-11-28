import * as React from "react"
import {
  CrosshairIcon,
  EraserIcon,
  LayersIcon,
  MaximizeIcon,
  MinimizeIcon,
  MinusIcon,
  PlusIcon,
  SearchIcon,
  Undo2Icon,
  XIcon,
} from "lucide-react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import {
  MapContainer,
  Marker,
  Polygon,
  Polyline,
  TileLayer,
  useMapEvents,
} from "react-leaflet"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { formatEntero, formatHa } from "@/lib/formato"
import { areaHa, centroide, type Punto } from "@/lib/geo/polygon"
import { cn } from "@/lib/utils"

export type { Punto }

/** Campo dibujado: polígono de 3 o más vértices, con su centro y superficie. */
export type CampoDibujado = {
  vertices: Punto[]
  centro: Punto
  hectareas: number
}

type Capa = "satelite" | "calles"
type ModoPantalla = "normal" | "api" | "css"

const VENADO_TUERTO: L.LatLngTuple = [-33.75, -61.97]

// Vértices y puntos medios como divIcon: el área tocable es de 44px aunque el
// punto visible sea más chico.
const iconoVertice = L.divIcon({
  className: "",
  html: '<span class="flex size-11 items-center justify-center"><span class="size-5 rounded-full border-[3px] border-white bg-primary shadow-md"></span></span>',
  iconSize: [44, 44],
  iconAnchor: [22, 22],
})

const iconoMedio = L.divIcon({
  className: "",
  html: '<span class="flex size-11 items-center justify-center"><span class="size-3.5 rounded-full border-2 border-primary bg-white/80 shadow"></span></span>',
  iconSize: [44, 44],
  iconAnchor: [22, 22],
})

function campoDe(vertices: Punto[]): CampoDibujado | null {
  if (vertices.length < 3) return null
  return {
    vertices,
    centro: centroide(vertices),
    hectareas: areaHa(vertices),
  }
}

/**
 * Mapa para dibujar el campo: cada toque agrega una esquina, las esquinas se
 * arrastran y los puntos medios agregan una esquina nueva al tocarlos o
 * arrastrarlos. Guarda los vértices adentro y avisa con `onCambiar` el campo
 * (o null mientras haya menos de 3 vértices).
 */
export function MapaCampo({
  onCambiar,
  className,
}: {
  onCambiar: (campo: CampoDibujado | null) => void
  className?: string
}) {
  const [mapa, setMapa] = React.useState<L.Map | null>(null)
  const [capa, setCapa] = React.useState<Capa>("satelite")
  const [pantalla, setPantalla] = React.useState<ModoPantalla>("normal")
  const [vertices, setVertices] = React.useState<Punto[]>([])
  // Punto medio que se está arrastrando: se ve en el polígono antes de soltarlo
  const [insercion, setInsercion] = React.useState<{
    indice: number
    punto: Punto
  } | null>(null)
  // Copia sincrónica para los eventos de arrastre, que llegan entre renders
  const verticesRef = React.useRef<Punto[]>([])
  const contenedor = React.useRef<HTMLDivElement>(null)

  function actualizar(nuevos: Punto[]) {
    verticesRef.current = nuevos
    setVertices(nuevos)
    onCambiar(campoDe(nuevos))
  }

  const agregar = (p: Punto) => actualizar([...verticesRef.current, p])
  const deshacer = () => actualizar(verticesRef.current.slice(0, -1))
  const borrar = () => actualizar([])
  const mover = (i: number, p: Punto) =>
    actualizar(verticesRef.current.map((v, j) => (j === i ? p : v)))
  const insertar = (i: number, p: Punto) => {
    const v = verticesRef.current
    actualizar([...v.slice(0, i), p, ...v.slice(i)])
  }

  // Posiciones memorizadas: react-leaflet mueve el marker si cambia la
  // referencia, y eso cortaría el arrastre de un punto medio en cada render.
  const posiciones = React.useMemo(
    () => vertices.map((v) => [v.lat, v.lon] as L.LatLngTuple),
    [vertices]
  )
  const medios = React.useMemo(() => {
    const n = vertices.length
    if (n < 2) return []
    const tramos = n === 2 ? 1 : n
    return Array.from({ length: tramos }, (_, i) => {
      const a = vertices[i]
      const b = vertices[(i + 1) % n]
      return [(a.lat + b.lat) / 2, (a.lon + b.lon) / 2] as L.LatLngTuple
    })
  }, [vertices])

  const dibujo: L.LatLngTuple[] = insercion
    ? [
        ...posiciones.slice(0, insercion.indice),
        [insercion.punto.lat, insercion.punto.lon],
        ...posiciones.slice(insercion.indice),
      ]
    : posiciones

  // --- Pantalla completa: API del navegador o, si no hay (iOS), CSS fijo ---
  React.useEffect(() => {
    const alCambiar = () =>
      setPantalla((m) =>
        document.fullscreenElement === contenedor.current
          ? "api"
          : m === "api"
            ? "normal"
            : m
      )
    document.addEventListener("fullscreenchange", alCambiar)
    return () => document.removeEventListener("fullscreenchange", alCambiar)
  }, [])

  React.useEffect(() => {
    if (pantalla !== "css") return
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPantalla("normal")
    }
    document.addEventListener("keydown", alTeclear)
    return () => document.removeEventListener("keydown", alTeclear)
  }, [pantalla])

  // Leaflet mide el contenedor al crearse: hay que avisarle si cambia de tamaño
  React.useEffect(() => {
    if (!mapa) return
    const id = requestAnimationFrame(() => mapa.invalidateSize())
    return () => cancelAnimationFrame(id)
  }, [mapa, pantalla])

  async function alternarPantalla() {
    if (pantalla === "api") {
      await document.exitFullscreen().catch(() => setPantalla("normal"))
      return
    }
    if (pantalla === "css") {
      setPantalla("normal")
      return
    }
    const el = contenedor.current
    if (el && document.fullscreenEnabled && el.requestFullscreen) {
      try {
        await el.requestFullscreen()
        return
      } catch {
        // Sin permiso o no soportado: seguimos con el plan B
      }
    }
    setPantalla("css")
  }

  const enPantallaCompleta = pantalla !== "normal"
  const estado = textoEstado(vertices)

  return (
    <div className="flex flex-col gap-2">
      {/* isolate: los z-index de Leaflet (400+) no tapan el botón flotante ni el Sheet */}
      <div
        ref={contenedor}
        role="region"
        aria-label="Mapa: tocá cada esquina de tu campo"
        className={cn(
          "group relative isolate h-80 overflow-hidden rounded-2xl border bg-background has-[.leaflet-container:focus-visible]:border-ring has-[.leaflet-container:focus-visible]:ring-3 has-[.leaflet-container:focus-visible]:ring-ring/50 sm:h-[28rem] [&_.leaflet-container]:outline-none [&:fullscreen]:rounded-none [&:fullscreen]:border-0",
          pantalla === "css" &&
            "fixed inset-0 z-[2000] h-auto rounded-none border-0 sm:h-auto",
          className
        )}
      >
        <MapContainer
          ref={setMapa}
          center={VENADO_TUERTO}
          zoom={9}
          maxZoom={19}
          zoomControl={false}
          className="size-full"
        >
          {capa === "satelite" ? (
            <React.Fragment key="satelite">
              <TileLayer
                attribution='Imágenes &copy; <a href="https://www.esri.com">Esri</a>, Maxar, Earthstar Geographics y la comunidad GIS'
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                maxNativeZoom={18}
                maxZoom={19}
              />
              <TileLayer
                attribution="Límites y nombres &copy; Esri"
                url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
                maxNativeZoom={18}
                maxZoom={19}
              />
            </React.Fragment>
          ) : (
            <TileLayer
              key="calles"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              maxNativeZoom={19}
              maxZoom={19}
            />
          )}

          <EventosMapa onAgregar={agregar} onDeshacer={deshacer} />

          {dibujo.length >= 3 ? (
            <Polygon
              positions={dibujo}
              interactive={false}
              pathOptions={{
                color: "#facc15",
                weight: 3,
                fillColor: "#facc15",
                fillOpacity: 0.25,
              }}
            />
          ) : (
            dibujo.length === 2 && (
              <Polyline
                positions={dibujo}
                interactive={false}
                pathOptions={{ color: "#facc15", weight: 3 }}
              />
            )
          )}

          {medios.map((pos, i) => (
            <Marker
              key={`medio-${i}`}
              position={pos}
              icon={iconoMedio}
              draggable
              keyboard={false}
              title="Arrastrá o tocá para agregar una esquina"
              eventHandlers={{
                click: () => insertar(i + 1, { lat: pos[0], lon: pos[1] }),
                drag: (e) => {
                  const ll = (e.target as L.Marker).getLatLng()
                  setInsercion({ indice: i + 1, punto: aPunto(ll) })
                },
                dragend: (e) => {
                  const ll = (e.target as L.Marker).getLatLng()
                  setInsercion(null)
                  insertar(i + 1, aPunto(ll))
                },
              }}
            />
          ))}

          {posiciones.map((pos, i) => (
            <Marker
              key={`vertice-${i}`}
              position={pos}
              icon={iconoVertice}
              draggable
              alt={`Esquina ${i + 1}`}
              title={`Esquina ${i + 1}: arrastrala para ajustar`}
              eventHandlers={{
                drag: (e) =>
                  mover(i, aPunto((e.target as L.Marker).getLatLng())),
              }}
            />
          ))}
        </MapContainer>

        <BuscadorZona mapa={mapa} />

        {/* Controles propios: 44px, con aria-label */}
        <div className="absolute top-2 right-2 z-[1000] flex flex-col gap-2">
          <BotonMapa etiqueta="Acercar" onClick={() => mapa?.zoomIn()}>
            <PlusIcon />
          </BotonMapa>
          <BotonMapa etiqueta="Alejar" onClick={() => mapa?.zoomOut()}>
            <MinusIcon />
          </BotonMapa>
          <BotonMapa
            etiqueta={
              capa === "satelite"
                ? "Cambiar a mapa de calles"
                : "Cambiar a vista satelital"
            }
            onClick={() =>
              setCapa((c) => (c === "satelite" ? "calles" : "satelite"))
            }
          >
            <LayersIcon />
          </BotonMapa>
          <BotonMapa
            etiqueta={
              enPantallaCompleta
                ? "Salir de pantalla completa"
                : "Ver en pantalla completa"
            }
            onClick={alternarPantalla}
          >
            {enPantallaCompleta ? <MinimizeIcon /> : <MaximizeIcon />}
          </BotonMapa>
        </div>

        <div className="absolute bottom-12 left-2 z-[1000] flex flex-wrap gap-2">
          <Button
            variant="outline"
            className="shadow-md"
            onClick={deshacer}
            disabled={vertices.length === 0}
            aria-label="Deshacer la última esquina"
          >
            <Undo2Icon data-icon="inline-start" />
            Deshacer
          </Button>
          <Button
            variant="outline"
            className="shadow-md"
            onClick={borrar}
            disabled={vertices.length === 0}
            aria-label="Borrar todo el dibujo"
          >
            <EraserIcon data-icon="inline-start" />
            Borrar
          </Button>
        </div>

        {/* En pantalla completa el texto de abajo no se ve: lo repetimos acá */}
        {enPantallaCompleta && (
          <p
            aria-hidden
            className="absolute bottom-26 left-2 z-[1000] max-w-[calc(100%-1rem)] rounded-lg bg-background/90 px-3 py-1.5 text-sm shadow-md"
          >
            {estado}
          </p>
        )}

        {/* Con teclado: la cruz marca el centro, que es lo que agrega Enter */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-[1000] hidden items-center justify-center group-has-[.leaflet-container:focus-visible]:flex"
        >
          <CrosshairIcon className="size-8 text-white drop-shadow-[0_0_2px_rgb(0_0_0)]" />
        </div>
      </div>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {estado}
        <span className="sr-only">
          {" "}
          Con el teclado: movete con las flechas, apretá Enter para agregar una
          esquina en el centro del mapa y la tecla de borrar para sacar la
          última.
        </span>
      </p>
    </div>
  )
}

function textoEstado(vertices: Punto[]) {
  const n = vertices.length
  if (n === 0) return "Tocá el mapa en cada esquina de tu campo."
  if (n < 3)
    return `${n} ${n === 1 ? "vértice" : "vértices"}: marcá al menos 3 esquinas.`
  const ha = areaHa(vertices)
  return `Campo de ${ha < 1 ? "menos de 1 ha" : formatHa(ha)} (${formatEntero(n)} vértices). Arrastrá los puntos para ajustar.`
}

function aPunto(ll: L.LatLng): Punto {
  return { lat: ll.lat, lon: ll.lng }
}

function BotonMapa({
  etiqueta,
  onClick,
  children,
}: {
  etiqueta: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      className="shadow-md"
      aria-label={etiqueta}
      title={etiqueta}
      onClick={onClick}
    >
      {children}
    </Button>
  )
}

function EventosMapa({
  onAgregar,
  onDeshacer,
}: {
  onAgregar: (p: Punto) => void
  onDeshacer: () => void
}) {
  const map = useMapEvents({
    click: (e) => onAgregar(aPunto(e.latlng)),
    // Teclado: Enter o Espacio agregan el centro (las flechas ya mueven el
    // mapa). Solo con el foco en el mapa, no en un vértice.
    keydown: (e) => {
      if (e.originalEvent.target !== map.getContainer()) return
      const tecla = e.originalEvent.key
      if (tecla === "Enter" || tecla === " ") {
        e.originalEvent.preventDefault()
        onAgregar(aPunto(map.getCenter()))
      } else if (tecla === "Backspace" || tecla === "Delete") {
        e.originalEvent.preventDefault()
        onDeshacer()
      }
    },
  })
  return null
}

// --- Buscador de zonas con Nominatim ---

type ResultadoNominatim = {
  place_id: number
  display_name: string
  lat: string
  lon: string
  boundingbox?: [string, string, string, string]
}

type EstadoBusqueda =
  | { tipo: "inactivo" }
  | { tipo: "buscando" }
  | { tipo: "resultados"; lista: ResultadoNominatim[] }
  | { tipo: "vacio" }
  | { tipo: "error" }

// Política de Nominatim: máximo 1 pedido por segundo y nada de autocompletar.
// Buscamos solo al enviar, esperamos si hace falta y guardamos lo ya buscado.
let ultimoPedido = 0
const cacheBusquedas = new Map<string, ResultadoNominatim[]>()

async function buscarZona(
  texto: string,
  signal: AbortSignal
): Promise<ResultadoNominatim[]> {
  const clave = texto.trim().toLowerCase()
  const guardado = cacheBusquedas.get(clave)
  if (guardado) return guardado

  const espera = ultimoPedido + 1000 - Date.now()
  if (espera > 0) await new Promise((r) => setTimeout(r, espera))
  signal.throwIfAborted()
  ultimoPedido = Date.now()

  const url = new URL("https://nominatim.openstreetmap.org/search")
  url.search = new URLSearchParams({
    format: "json",
    q: texto.trim(),
    countrycodes: "ar",
    limit: "5",
    "accept-language": "es",
  }).toString()
  // Sin cookies ni datos del usuario: solo el texto buscado
  const res = await fetch(url, { signal, credentials: "omit" })
  if (!res.ok) throw new Error(`Nominatim respondió ${res.status}`)
  const lista = (await res.json()) as ResultadoNominatim[]
  cacheBusquedas.set(clave, lista)
  return lista
}

function BuscadorZona({ mapa }: { mapa: L.Map | null }) {
  const [texto, setTexto] = React.useState("")
  const [estado, setEstado] = React.useState<EstadoBusqueda>({
    tipo: "inactivo",
  })
  const pedido = React.useRef<AbortController | null>(null)
  const idLista = React.useId()

  React.useEffect(() => () => pedido.current?.abort(), [])

  async function buscar(e: React.FormEvent) {
    e.preventDefault()
    if (!texto.trim()) return
    pedido.current?.abort()
    const control = new AbortController()
    pedido.current = control
    setEstado({ tipo: "buscando" })
    try {
      const lista = await buscarZona(texto, control.signal)
      if (control.signal.aborted) return
      setEstado(
        lista.length ? { tipo: "resultados", lista } : { tipo: "vacio" }
      )
    } catch {
      if (control.signal.aborted) return
      setEstado({ tipo: "error" })
    }
  }

  function elegir(r: ResultadoNominatim) {
    setEstado({ tipo: "inactivo" })
    if (!mapa) return
    const animar = !window.matchMedia("(prefers-reduced-motion: reduce)")
      .matches
    if (r.boundingbox) {
      const [sur, norte, oeste, este] = r.boundingbox.map(Number)
      const limites = L.latLngBounds([sur, oeste], [norte, este])
      if (animar) mapa.flyToBounds(limites, { maxZoom: 15 })
      else mapa.fitBounds(limites, { maxZoom: 15 })
    } else {
      const centro: L.LatLngTuple = [Number(r.lat), Number(r.lon)]
      if (animar) mapa.flyTo(centro, 14)
      else mapa.setView(centro, 14)
    }
  }

  const cerrar = () => setEstado({ tipo: "inactivo" })

  return (
    <div className="absolute top-2 right-15 left-2 z-[1001] flex max-w-md flex-col gap-1">
      <form role="search" onSubmit={buscar} className="flex gap-1">
        <Input
          type="search"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && cerrar()}
          placeholder="Buscá tu zona o localidad"
          aria-label="Buscar zona o localidad"
          aria-controls={idLista}
          className="bg-background shadow-md dark:bg-background"
        />
        <Button
          type="submit"
          size="icon"
          className="shadow-md"
          aria-label="Buscar"
          disabled={estado.tipo === "buscando"}
        >
          {estado.tipo === "buscando" ? (
            <Spinner className="size-5" aria-hidden />
          ) : (
            <SearchIcon />
          )}
        </Button>
      </form>
      <div id={idLista} aria-live="polite">
        {estado.tipo === "buscando" && <p className="sr-only">Buscando…</p>}
        {(estado.tipo === "vacio" || estado.tipo === "error") && (
          <div className="flex items-center justify-between gap-2 rounded-lg border bg-background py-1 pr-1 pl-3 text-sm shadow-md">
            <span>
              {estado.tipo === "vacio"
                ? "No encontramos esa zona. Probá con otro nombre."
                : "No pudimos buscar ahora. Probá de nuevo en un rato."}
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Cerrar aviso"
              onClick={cerrar}
            >
              <XIcon />
            </Button>
          </div>
        )}
        {estado.tipo === "resultados" && (
          <ul
            aria-label="Resultados de la búsqueda"
            className="max-h-56 overflow-y-auto rounded-lg border bg-background shadow-md"
          >
            {estado.lista.map((r) => (
              <li key={r.place_id}>
                <button
                  type="button"
                  onClick={() => elegir(r)}
                  className="min-h-11 w-full px-3 py-2 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                >
                  {r.display_name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export function textoCoordenadas(p: Punto) {
  return `${p.lat.toFixed(4)}, ${p.lon.toFixed(4)}`
}
