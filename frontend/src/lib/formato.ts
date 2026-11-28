// Formato de cifras en español rioplatense. Usar siempre estas funciones,
// nunca toLocaleString suelto, así todos los números se ven iguales.

const pesos = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
})

const entero = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 })

/** 2119565 → "$ 2.119.565" */
export const formatPesos = (n: number) => pesos.format(n)

/** 2119565 → "$ 2,1 M" (para ejes y espacios chicos) */
export const formatPesosCorto = (n: number) =>
  n >= 1_000_000
    ? `$ ${(n / 1_000_000).toLocaleString("es-AR", { maximumFractionDigits: 1 })} M`
    : formatPesos(n)

/** 315 → "315 mm" */
export const formatMm = (n: number) => `${entero.format(n)} mm`

/** 100 → "100 ha" */
export const formatHa = (n: number) => `${entero.format(n)} ha`

/** 15000 → "15.000" */
export const formatEntero = (n: number) => entero.format(n)
