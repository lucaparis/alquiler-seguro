# Frontend: spec de trabajo

Guía paso a paso para construir el frontend de Alquiler Seguro. Antes de empezar hay que leer `../plan.md` (que es la fuente de verdad) y `DESIGN.md` (las reglas visuales).

## 0. Lo que ya está hecho

- Vite + React 19 + TypeScript + Tailwind v4 + shadcn (estilo `radix-nova`), con el alias `@/` apuntando a `src/`.
- Tokens de color, tipografía y radios en `src/index.css`, con modo claro (por defecto), oscuro y marca blanca.
- Componentes shadcn en `src/components/ui/`: button, card, input, input-group, field, label, badge, separator, tooltip, chart, skeleton, sonner, alert, tabs, sheet, scroll-area, textarea, avatar, spinner, toggle-group, message, message-scroller y bubble.
- Patrones de la app en `src/components/alquiler/`: formulario, resultado, aviso de la última campaña, gráfico y chat.
- Tipos del contrato de la API en `src/lib/tipos.ts`, formato de cifras en `src/lib/formato.ts` y datos de ejemplo en `src/lib/datos-ejemplo.ts`.
- La vitrina en `src/pages/design-system.tsx`, que hoy es la home.

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + build
npm run lint
```

Para agregar más componentes shadcn se usa `npx shadcn@latest add <nombre>`. Antes de copiar a mano, conviene revisar el catálogo con `npx shadcn@latest search @shadcn -q <algo>`.

## Pantalla objetivo (una sola página, pensada primero para celular)

```
┌───────────────────────────────┐
│ [logo aseguradora] Alquiler Seguro │  header simple
├───────────────────────────────┤
│ 1. Tu campo                    │
│   [ Mapa: tocá para marcar ]   │  Leaflet, pin único
│   FormularioCampo              │  ha · qq/ha · $ quintal
│   [ Calcular mi cuota ]        │
├───────────────────────────────┤
│ 2. Tu cobertura                │  aparece al calcular
│   ResultadoCobertura           │
│   AvisoUltimaCampania          │  (extra)
│   GraficoCampanias             │
├───────────────────────────────┤
│ 3. Asistente (extra)           │  escritorio: columna derecha
│   ChatAsistente                │  celular: botón flotante → Sheet
└───────────────────────────────┘
```

En escritorio (`lg:`) va en dos columnas: el campo y la cobertura a la izquierda, el asistente fijo (`sticky`) a la derecha.

## Pasos

### Mínimo (primero esto, en orden)

**Paso 1. Cliente de la API** (`src/lib/api.ts`)
- [ ] `const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000"`. Agregar `.env.example` con `VITE_API_URL=`.
- [ ] `getCobertura(params: CoberturaParams): Promise<Cobertura>` → `GET /cobertura?lat&lon&hectareas&quintales_por_ha&precio_quintal`.
- [ ] Si `!res.ok`, tirar un `Error` con un mensaje para el productor ("No pudimos calcular tu cuota").
- [ ] Mientras el backend no esté, devolver `coberturaEjemplo` con un `setTimeout` de 800 ms (flag `VITE_USAR_EJEMPLO=true`).
- **Listo cuando** con el backend levantado, el caso de Venado Tuerto (−33.75, −61.97, 100 ha, 15 qq/ha, $10.000) da 315 / 221 / 5 pagos.

**Paso 2. Página principal** (`src/pages/inicio.tsx`)
- [ ] En `App.tsx`: si `location.hash === "#design-system"` se renderiza `DesignSystemPage`, y si no, `InicioPage`.
- [ ] El estado vive en `InicioPage`: `ubicacion {lat, lon, nombre?}`, `datos: DatosCampo` (valores iniciales 100 / 15 / 10000), `cobertura`, `cargando` y `error`.
- [ ] El header lleva el logo de la aseguradora (un placeholder sirve) y el nombre.
- **Listo cuando** la página arma el layout de arriba con datos de ejemplo.

**Paso 3. Mapa** (`src/components/alquiler/mapa-campo.tsx`)
- [ ] `npm install leaflet react-leaflet@5 && npm install -D @types/leaflet` (react-leaflet 5 es el que soporta React 19). Importar `leaflet/dist/leaflet.css`.
- [ ] Centro inicial en Venado Tuerto con zoom 9. Un toque pone o mueve el pin y llama a `onElegir({lat, lon})`.
- [ ] Contenedor `h-72 sm:h-96 rounded-2xl overflow-hidden border`. Tiles de OpenStreetMap con su atribución.
- [ ] Hay que arreglar el ícono del marker de Leaflet en Vite (importar `marker-icon.png` y `marker-shadow.png` y setearlos en `L.Icon.Default`).
- [ ] Accesibilidad: `aria-label="Mapa: tocá para marcar tu campo"`. Debajo del mapa se muestran las coordenadas elegidas en texto.
- **Listo cuando** el `FormularioCampo` recibe `ubicacion` y el botón "Calcular" se habilita recién cuando hay pin.

**Paso 4. Calcular y mostrar el resultado**
- [ ] Al hacer submit se llama a `getCobertura` y, mientras tanto, se muestra `ResultadoCoberturaCargando`.
- [ ] Si sale bien: `ResultadoCobertura` + `GraficoCampanias`, y scroll suave hasta la sección "Tu cobertura" (`scrollIntoView`, respetando reduced-motion).
- [ ] Si falla: un `Alert variant="destructive"` debajo del botón con "Probá de nuevo". No usar toast para el error principal.
- [ ] Si se cambia un dato después de calcular, el resultado queda atenuado con el texto "Cambiaste datos: volvé a calcular". El texto pasa a `muted-foreground` (no `opacity-60`, que no cumple 4.5:1) y se apagan solo las barras y los íconos.
- **Listo cuando** se ven los tres estados (cargando, ok y error) y el gráfico marca en naranja las 5 campañas que pagan.

**Paso 5. Revisión del mínimo**
- [ ] Pasar el checklist de `DESIGN.md` a 375, 768 y 1280 px.
- [ ] `npm run build` y `npm run lint` sin errores.

### Extra (solo cuando el mínimo funcione)

**Paso 6. Última campaña**
- [ ] `getUltimaCampania(lat, lon)` → `GET /ultima-campania`. Se llama junto con `/cobertura` (`Promise.all`).
- [ ] `AvisoUltimaCampania` va arriba de `ResultadoCobertura`, porque es lo más convincente para la demo.

**Paso 7. Asistente**
- [ ] `postAsistente({mensaje, contexto})` → `POST /asistente`. El `contexto` sale del estado de la página (lat, lon, ha, qq/ha y precio).
- [ ] El estado `mensajes: MensajeChat[]` y `pensando` viven en la página. `ChatAsistente` es solo presentacional.
- [ ] En escritorio el chat va en la columna derecha (`sticky top-6`, `h-[calc(100svh-3rem)]`).
- [ ] En celular: un `Button` flotante "Preguntale al asistente" (abajo a la derecha, 56px) que abre un `Sheet side="bottom"` con el chat a `h-[85svh]`.
- [ ] Si todavía no hay campo elegido, el asistente responde localmente: "Primero marcá tu campo en el mapa".
- [ ] Error de red: una burbuja `variant="destructive"` con "No pude responder, probá de nuevo".

**Paso 8. Pulido para la demo**
- [ ] Favicon y `theme-color` con el verde de la marca.
- [ ] Probar la marca blanca: `data-marca` en `index.html` para mostrarle al jurado que se adapta a cada aseguradora.
- [ ] Deploy del frontend (Vercel o Netlify) con `VITE_API_URL` apuntando al backend en Render. Confirmar que el CORS del backend lo permite.

## Reglas para el agente
- No cambiar el contrato de `src/lib/tipos.ts` sin avisar al backend (ver plan.md §5).
- Los componentes de `components/alquiler/` no hacen fetch: el fetch va en la página.
- Colores solo desde tokens. No agregar librerías que no estén en este spec (es decir, nada de router, state manager ni form library: no hacen falta).
- Si hace falta un componente shadcn nuevo, se agrega con el CLI y después se ajusta el tamaño a 44px si es interactivo.
- Antes de terminar cada paso hay que decir cómo probarlo.

## Nota sobre el gráfico
`plan.md` sugiere Chart.js, pero esa sugerencia era para el caso de usar Astro. Como el stack es React + shadcn, usamos el `chart` de shadcn (Recharts), que ya está instalado y toma los colores del tema. Hay que avisarle a Luca o actualizar plan.md.
