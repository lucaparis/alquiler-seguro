import { CrosshairIcon } from "lucide-react"
import L from "leaflet"
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png"
import markerIcon from "leaflet/dist/images/marker-icon.png"
import markerShadow from "leaflet/dist/images/marker-shadow.png"
import "leaflet/dist/leaflet.css"
import { MapContainer, Marker, TileLayer, useMapEvents } from "react-leaflet"

import { cn } from "@/lib/utils"

// El ícono por defecto de Leaflet arma su URL desde el CSS y se rompe con Vite:
// usamos uno explícito con las imágenes importadas (medidas del default).
const iconoPin = L.icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  shadowSize: [41, 41],
})

export type Punto = { lat: number; lon: number }

const VENADO_TUERTO: L.LatLngTuple = [-33.75, -61.97]

/**
 * Mapa para marcar el campo. Un toque pone o mueve el pin único.
 * Presentacional: avisa con `onElegir`, no guarda estado propio.
 */
export function MapaCampo({
  punto,
  onElegir,
  className,
}: {
  punto: Punto | null
  onElegir: (p: Punto) => void
  className?: string
}) {
  return (
    <div className="flex flex-col gap-2">
      {/* isolate: los z-index de Leaflet (400+) no tapan el botón flotante ni el Sheet */}
      <div
        role="region"
        aria-label="Mapa: tocá para marcar tu campo"
        className={cn(
          "group relative isolate h-72 overflow-hidden rounded-2xl border has-[.leaflet-container:focus-visible]:border-ring has-[.leaflet-container:focus-visible]:ring-3 has-[.leaflet-container:focus-visible]:ring-ring/50 sm:h-96 [&_.leaflet-bar_a]:size-11! [&_.leaflet-bar_a]:text-2xl! [&_.leaflet-bar_a]:leading-11! [&_.leaflet-container]:outline-none",
          className
        )}
      >
        <MapContainer center={VENADO_TUERTO} zoom={9} className="size-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ElegirConToque onElegir={onElegir} />
          {punto && (
            <Marker
              position={[punto.lat, punto.lon]}
              icon={iconoPin}
              alt="Tu campo"
            />
          )}
        </MapContainer>
        {/* Con teclado: la cruz marca el centro, que es lo que elige Enter */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-[1000] hidden items-center justify-center group-has-[.leaflet-container:focus-visible]:flex"
        >
          <CrosshairIcon className="size-8 text-primary drop-shadow" />
        </div>
      </div>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {punto ? (
          <>
            Marcaste: <span className="cifra">{textoCoordenadas(punto)}</span>
          </>
        ) : (
          "Tocá el mapa donde está tu campo."
        )}
        <span className="sr-only">
          {" "}
          Con el teclado: movete con las flechas y apretá Enter para marcar el
          centro del mapa.
        </span>
      </p>
    </div>
  )
}

function ElegirConToque({ onElegir }: { onElegir: (p: Punto) => void }) {
  const map = useMapEvents({
    click: (e) => onElegir({ lat: e.latlng.lat, lon: e.latlng.lng }),
    // Teclado: Enter o Espacio marcan el centro (las flechas ya mueven el mapa)
    keydown: (e) => {
      const tecla = e.originalEvent.key
      if (tecla !== "Enter" && tecla !== " ") return
      e.originalEvent.preventDefault()
      const c = map.getCenter()
      onElegir({ lat: c.lat, lon: c.lng })
    },
  })
  return null
}

export function textoCoordenadas(p: Punto) {
  return `${p.lat.toFixed(4)}, ${p.lon.toFixed(4)}`
}
