Alquiler Seguro — Plan de trabajo

Proyecto para el Aleph Hackathon Rosario (sábado 28 de noviembre de 2026, UAI, track Finanzas). Equipo: Luca (backend, asistente con IA y pitch) y compañero (frontend).

Este archivo es la fuente de verdad del proyecto. Antes de generar código, leerlo completo y respetar sus reglas.

1. La idea

Problema: muchos productores alquilan el campo y pagan el alquiler (en quintales de soja) aunque la cosecha salga mal. Si un verano no llueve, pierden la cosecha y pagan igual.

Solución: un seguro contra la sequía que funciona como el del auto. El productor paga una cuota anual a una aseguradora o cooperativa. Nadie tiene que ir al campo a revisar cuánto se perdió: el sistema mira cuánto llovió. Si llovió menos que un límite acordado de antemano, el seguro paga automáticamente lo necesario para cubrir el alquiler.

Modelo de negocio: le vendemos la app a la aseguradora o cooperativa, que se la da a sus productores. La aseguradora pone la plata y asume el riesgo; nosotros cobramos una comisión por productor asegurado.

Qué construimos hoy: solo la parte que usa el productor.

2. Arquitectura
[Página web (frontend)]  ──►  [Backend FastAPI]  ──►  [Open-Meteo]
 mapa, formulario,             cálculo de cobertura     lluvia diaria
 gráfico, chat                 + asistente con IA        histórica y reciente
                                     │
                                     └──►  [Gemini API]  (solo para el asistente)
No hay base de datos.
El frontend solo habla con el backend, nunca directo con Open-Meteo ni con Gemini.
Estructura del repositorio
/backend
  main.py            # FastAPI: endpoints y CORS
  calculo.py         # lógica de cobertura (funciones puras)
  open_meteo.py      # pedidos a Open-Meteo
  asistente.py       # asistente con Gemini + function calling
  requirements.txt
  .env               # NO se sube (GEMINI_API_KEY)
/frontend
  ...                # a elección del compañero (Astro, React o HTML puro)
PLAN.md
README.md
.gitignore           # incluir .env, venv/, node_modules/, dist/

3. Reglas del cálculo (deterministas)

Período de cada campaña: 1 de diciembre al 28 de febrero. La campaña "2022/23" va del 1/12/2022 al 28/02/2023.

Lluvia de la campaña: suma de precipitation_sum diaria dentro del período.
Campañas analizadas: desde 1980/81 hasta la última campaña completa (2025/26).
Lo normal: mediana de la lluvia de todas las campañas.
Límite: 70 % de lo normal (redondeado a mm enteros).
Alquiler en pesos: hectareas × quintales_por_ha × precio_quintal.
Pago de cada campaña: el alquiler completo si lluvia < límite; si no, 0.
Cuota anual: promedio de los pagos de todas las campañas × 1,3 (30 % de margen para la aseguradora).
Cuota por hectárea: cuota anual / hectáreas.

Caso verificado (lat −33.75, lon −61.97, Venado Tuerto): 46 campañas, mediana 315 mm, límite 221 mm, paga en 5 campañas (1988/89, 2012/13, 2017/18, 2022/23 y 2025/26). La campaña 2022/23 es la más seca de la serie, con 117 mm. Usar este caso como prueba: si el backend no da estos valores, hay un error.

Atención: el sábado 28/11 la campaña 2026/27 todavía no empezó (arranca el 1/12). Por eso "este verano" en el demo es la última campaña completa (2025/26), que tuvo 152 mm y habría pagado.

4. Fuentes de datos
Histórico (Open-Meteo Archive): https://archive-api.open-meteo.com/v1/archive?latitude={lat}&longitude={lon}&start_date=1980-12-01&end_date=2026-02-28&daily=precipitation_sum&timezone=America/Argentina/Buenos_Aires
Gratis, sin API key.
Tratar los valores null como 0.
Lluvia reciente o pronóstico (Open-Meteo Forecast): https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&daily=precipitation_sum&past_days=92&forecast_days=16&timezone=America/Argentina/Buenos_Aires
Solo si sobra tiempo, para mostrar el pronóstico de lluvia de los próximos días.
Precio del quintal: NO se trae de ninguna API. Es un campo editable en el formulario con un valor de referencia.

5. Contrato de la API (no cambiar sin avisar al otro)
GET /cobertura

Parámetros: lat, lon, hectareas, quintales_por_ha, precio_quintal.

Respuesta:

json
{
  "normal_mm": 315,
  "limite_mm": 221,
  "alquiler_total": 15000000,
  "cuota_anual": 2119565,
  "cuota_por_ha": 21196,
  "veces_que_pago": 5,
  "campanias_analizadas": 46,
  "campanias": [
    { "campania": "1980/81", "lluvia_mm": 455, "pago": 0 },
    { "campania": "2022/23", "lluvia_mm": 117, "pago": 15000000 }
  ]
}

(Los números son de ejemplo, para que el frontend trabaje antes de que el backend esté listo.)

GET /ultima-campania

Parámetros: lat, lon.

Respuesta:

json
{
  "campania": "2025/26",
  "lluvia_mm": 152,
  "limite_mm": 221,
  "habria_cobrado": true
}
POST /asistente

Body:

json
{ "mensaje": "¿Cómo viene la lluvia en mi campo? ¿Voy a cobrar?", "contexto": { "lat": -33.75, "lon": -61.97, "hectareas": 100, "quintales_por_ha": 15, "precio_quintal": 10000 } }

Respuesta:

json
{ "respuesta": "El verano pasado llovieron 152 mm en tu campo, por debajo del límite de 221 mm, así que habrías cobrado el alquiler completo..." }

6. Asistente con IA
Dónde se usa IA: solo en /asistente. Entiende la pregunta del productor y explica los resultados en palabras simples.
Dónde NO se usa IA: en ninguna cuenta. Cuota, límite y pago salen siempre de calculo.py.
Cómo: Gemini con function calling. Las herramientas del modelo son las mismas funciones de /cobertura y /ultima-campania.
Instrucción de sistema del modelo: responder en español rioplatense simple; usar solo los números que devuelven las herramientas; nunca inventar cifras; si falta un dato, pedirlo.
Librería: google-genai. Clave en GEMINI_API_KEY, leída desde .env en local y desde variables de entorno en Render.
Modelo: uno de la línea Flash disponible en el plan gratis de Google AI Studio.

7. Reglas para el agente (Antigravity u otro)
Leer este archivo antes de cada tarea.
No cambiar el contrato de la API de la sección 5 sin que lo pida una persona.
No agregar base de datos, autenticación, Docker ni librerías que no estén en este archivo.
La lógica de cálculo va en funciones puras dentro de calculo.py, separada de FastAPI, para poder probarla sola.
Activar CORSMiddleware en FastAPI permitiendo todos los orígenes (es un prototipo).
Nunca escribir claves en el código. Nunca subir .env.
Hacer el cambio más chico que resuelva la tarea; no reescribir archivos enteros.
Antes de terminar una tarea, decir cómo probarla.

8. Dependencias

Backend:

python -m venv venv
# activar venv
pip install fastapi uvicorn httpx python-dotenv google-genai
pip freeze > requirements.txt
uvicorn main:app --reload

Frontend (si es Astro):

npm create astro@latest
npm install leaflet chart.js

## 9. Alcance

Mínimo (primero esto):
- /cobertura funcionando con el caso verificado
- Mapa, formulario, resultado y gráfico de barras

Extra (solo cuando el mínimo funcione):
- Asistente con IA (/asistente)
- /ultima-campania en la página