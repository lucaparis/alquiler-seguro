from statistics import median

PRIMERA, ULTIMA = 1980, 2025  # campaña 1980/81 ... 2025/26


def nombre_campania(anio_inicio: int) -> str:
    return f"{anio_inicio}/{str(anio_inicio + 1)[-2:]}"


def lluvia_por_campania(fechas: list[str], lluvias: list) -> dict[int, float]:
    """Suma precipitation_sum del 1/12 al 28/02. Trata null como 0."""
    total: dict[int, float] = {}
    for fecha, mm in zip(fechas, lluvias):
        anio, mes = int(fecha[:4]), int(fecha[5:7])
        if mes == 12:
            inicio = anio
        elif mes in (1, 2):
            inicio = anio - 1
        else:
            continue
        if PRIMERA <= inicio <= ULTIMA:
            total[inicio] = total.get(inicio, 0.0) + (mm or 0)
    return total


def normal_y_limite(lluvias: dict[int, float]) -> tuple[float, int]:
    normal = median(lluvias.values())
    return normal, int(normal * 0.7 + 0.5)


def evaluar_ultima_campania(lluvias: dict[int, float]) -> dict:
    _, limite = normal_y_limite(lluvias)
    lluvia = lluvias[ULTIMA]
    return {
        "campania": nombre_campania(ULTIMA),
        "lluvia_mm": round(lluvia),
        "limite_mm": limite,
        "habria_cobrado": lluvia < limite,
    }


def calcular_alquiler(hectareas: float, quintales_por_ha: float,
                      precio_quintal: float) -> float:
    return hectareas * quintales_por_ha * precio_quintal


def calcular_cobertura(lluvias: dict[int, float], hectareas: float,
                       quintales_por_ha: float, precio_quintal: float) -> dict:
    normal, limite = normal_y_limite(lluvias)
    alquiler = calcular_alquiler(hectareas, quintales_por_ha, precio_quintal)

    campanias, pagos = [], []
    for inicio in sorted(lluvias):
        pago = alquiler if lluvias[inicio] < limite else 0
        pagos.append(pago)
        campanias.append({"campania": nombre_campania(inicio),
                          "lluvia_mm": round(lluvias[inicio]),
                          "pago": round(pago)})

    cuota = sum(pagos) / len(pagos) * 1.3
    return {
        "normal_mm": round(normal),
        "limite_mm": limite,
        "alquiler_total": round(alquiler),
        "cuota_anual": round(cuota),
        "cuota_por_ha": round(cuota / hectareas),
        "veces_que_pago": sum(1 for p in pagos if p > 0),
        "campanias_analizadas": len(campanias),
        "campanias": campanias,
    }
