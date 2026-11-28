<p align="center">
  <img src="frontend/public/marca/isotipo-512.png" alt="" width="96" />
</p>

<h1 align="center">Alquiler Seguro</h1>

<p align="center">
  <strong>Si no llueve, cobrás.</strong><br />
  Seguro contra la sequía para productores que alquilan el campo.
</p>

<p align="center">
  <a href="https://alquiler-seguro-web.onrender.com"><strong>Probar la app</strong></a> ·
  <a href="https://alquiler-seguro-web.onrender.com/?marca=demo-azul">Marca blanca</a> ·
  <a href="https://alquiler-seguro.onrender.com/docs">API</a>
</p>

<p align="center">
  Aleph Hackathon Rosario 2026 · Track Finanzas
</p>

---

## El problema

Muchos productores alquilan el campo y pagan el alquiler en quintales de soja, salga como salga la cosecha. Si un verano no llueve, pierden la cosecha **y pagan igual**.

## La solución

Un seguro que funciona como el del auto, pero sin perito. El productor paga una cuota anual a su aseguradora o cooperativa. Nadie va al campo a ver cuánto se perdió: el sistema mira **cuánto llovió**. Si entre diciembre y febrero llueve menos que un límite acordado de antemano, el seguro paga el alquiler completo, automáticamente.

**Modelo de negocio:** le vendemos la app a la aseguradora o cooperativa, que se la da a sus productores con su propia marca. La aseguradora pone la plata y asume el riesgo; nosotros cobramos una comisión por productor asegurado.

## Qué hace la app

1. **Marcás tu campo** en el mapa satelital: buscás la zona y tocás cada esquina. Las hectáreas se calculan solas.
2. **Completás el alquiler:** quintales por hectárea y precio del quintal.
3. **Ves tu cuota** calculada con 46 veranos de lluvia real en tu campo, el límite y cuántas veces habría pagado.
4. **"El verano pasado habrías cobrado":** la prueba concreta con la última campaña.
5. **Le preguntás al asistente** en tus palabras: "¿Voy a cobrar?", "¿Por qué la cuota es esa?".

## Cómo se calcula

Todo el cálculo es determinista y vive en [`backend/calculo.py`](backend/calculo.py). **La IA no hace ninguna cuenta.**

| Concepto | Regla |
| --- | --- |
| Campaña | Del 1 de diciembre al 28 de febrero (la 2022/23 va del 1/12/2022 al 28/02/2023) |
| Lluvia de la campaña | Suma de la lluvia diaria del período |
| Campañas analizadas | De 1980/81 a la última completa, 2025/26 |
| Lo normal | Mediana de la lluvia de todas las campañas |
| Límite | 70 % de lo normal |
| Alquiler | hectáreas × quintales por ha × precio del quintal |
| Pago de cada campaña | El alquiler completo si la lluvia quedó debajo del límite; si no, 0 |
| Cuota anual | Promedio de los pagos × 1,3 (30 % de margen para la aseguradora) |

### Caso de prueba: Venado Tuerto

`lat -33.75, lon -61.97`, 100 ha, 15 qq/ha, $10.000 el quintal:

- 46 campañas analizadas; lo normal son **314 mm** y el límite **220 mm**.
- Habría pagado en **5 campañas**: 1988/89, 2012/13, 2017/18, 2022/23 (la más seca, 117 mm) y 2025/26.
- Cuota: **$2.119.565 por año**, o $21.196 por hectárea.
- El verano pasado (2025/26) llovieron 152 mm: **habría cobrado**.

> `plan.md` dice 315 y 221 mm porque se calculó antes; Open-Meteo ajusta su serie histórica y hoy da 314 y 220. Los pagos y la cuota no cambian.

## Arquitectura

```
┌──────────────────────┐      ┌──────────────────────────┐      ┌──────────────┐
│  Frontend            │ ───► │  Backend FastAPI         │ ───► │  Open-Meteo  │
│  mapa, formulario,   │      │  cálculo de cobertura    │      │  lluvia      │
│  gráfico, asistente  │      │  + asistente con IA      │      │  histórica   │
└──────────────────────┘      └────────────┬─────────────┘      └──────────────┘
                                           │
                                           └──────────────────► Gemini (solo el asistente)
```

- **Sin base de datos.** La lluvia se pide a Open-Meteo en cada consulta.
- El frontend **solo habla con el backend**, nunca directo con Open-Meteo ni con Gemini.
- El asistente usa Gemini con *function calling*: sus herramientas son las mismas funciones de `/cobertura` y `/ultima-campania`, así que solo puede responder con números calculados.

### Stack

| | |
| --- | --- |
| **Backend** | Python, FastAPI, httpx, google-genai |
| **Frontend** | Vite, React, TypeScript, Tailwind, shadcn/ui, Leaflet, Recharts |
| **Datos** | [Open-Meteo](https://open-meteo.com/) (lluvia), Esri World Imagery (satélite), Nominatim (búsqueda de zonas) |
| **Deploy** | Render: [frontend](https://alquiler-seguro-web.onrender.com) y [backend](https://alquiler-seguro.onrender.com/docs) |

## Correrlo en local

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate        # en Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload       # http://localhost:8000
```

El asistente necesita un `backend/.env` (no se sube al repo):

```env
GEMINI_API_KEY=tu_clave_de_google_ai_studio
GEMINI_MODEL=un_modelo_flash
GEMINI_MODEL_RESPALDO=otro_modelo_flash   # opcional, se usa si el principal está saturado
```

Sin `.env`, `/cobertura` y `/ultima-campania` funcionan igual; solo `/asistente` responde error.

### Frontend

```bash
cd frontend
npm install
npm run dev                     # http://localhost:5173
```

Variables opcionales en `frontend/.env` (ver [`frontend/.env.example`](frontend/.env.example)):

| Variable | Para qué |
| --- | --- |
| `VITE_API_URL` | URL del backend. Vacía = `http://localhost:8000` |
| `VITE_USAR_EJEMPLO` | `true` para maquetar con datos de ejemplo, sin backend |

## API

| Endpoint | Parámetros | Devuelve |
| --- | --- | --- |
| `GET /cobertura` | `lat`, `lon`, `hectareas`, `quintales_por_ha`, `precio_quintal` | Lo normal, límite, alquiler, cuota anual y por ha, y la lluvia y el pago de cada campaña |
| `GET /ultima-campania` | `lat`, `lon` | Lluvia de la última campaña completa y si habría cobrado |
| `POST /asistente` | `{ mensaje, contexto: { lat, lon, hectareas, quintales_por_ha, precio_quintal } }` | `{ respuesta }` en texto simple |

Probalo con el caso de Venado Tuerto:

```bash
curl "http://localhost:8000/cobertura?lat=-33.75&lon=-61.97&hectareas=100&quintales_por_ha=15&precio_quintal=10000"
```

Con el backend corriendo, la documentación interactiva está en `http://localhost:8000/docs`, y la de producción en <https://alquiler-seguro.onrender.com/docs>.

> En el plan gratis de Render el backend se duerme si no se usa: el primer pedido puede tardar hasta un minuto.

## Marca blanca

Cada aseguradora usa la app con su color. Para mostrarlo en la demo alcanza con cambiar el link:

- `/`: verde, la marca por defecto.
- `/?marca=demo-azul`: azul, como si fuera otra aseguradora.

Para sumar una marca se agrega un bloque `[data-marca="cliente"]` en [`frontend/src/index.css`](frontend/src/index.css) y su color en [`frontend/src/main.tsx`](frontend/src/main.tsx). Las reglas visuales están en [`frontend/DESIGN.md`](frontend/DESIGN.md).

## Estructura

```
backend/
  main.py           endpoints y CORS
  calculo.py        lógica de cobertura (funciones puras)
  open_meteo.py     pedidos a Open-Meteo
  asistente.py      asistente con Gemini + function calling
frontend/
  src/pages/        la pantalla principal (estado y pedidos)
  src/components/   mapa, formulario, resultado, gráfico y chat
  src/lib/          cliente de la API, tipos y cálculo de áreas
  DESIGN.md         reglas visuales y de marca
  spec.md           guía paso a paso del frontend
plan.md             fuente de verdad del proyecto
```

## Equipo

- **Luca:** backend, asistente con IA y pitch.
- **Frontend:** mapa, formulario, resultado, gráfico y asistente en la web.
