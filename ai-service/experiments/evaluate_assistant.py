"""Mide la exactitud del asistente contra el LLM real con los sets etiquetados de tests/fixtures.

Plan: la consulta y los parámetros deben coincidir con una de las etiquetas aceptadas.
Respuesta: chequeos deterministas sobre el texto (montos «10bs» copiados de los datos, cifras que salen del
contexto, lista con total, sin saludo ni tablas, largo, emojis y sin repetir las reglas del sistema).

Uso (claves de dev/staging, nunca las de producción):
    GEMINI_API_KEY=... GEMINI_MODEL=... GEMINI_BASE_URL=... EVALUATION_REPORT_DIR=<fuera del repo> \
    python -m experiments.evaluate_assistant
"""

import json
import re
import statistics
import time
import unicodedata
from collections.abc import Callable, Iterator
from datetime import date
from pathlib import Path
from typing import Any

from app.assistant.catalog import CATALOG
from app.assistant.prompts import ANSWER_PARAMS
from app.assistant.schemas import AnswerRequest, PlanRequest
from app.assistant.service import answer_question, plan_query
from app.config import AssistantEvaluationSettings
from app.inference import InferenceProvider, ProvidersUnavailableError, build_provider
from experiments.run_experiments import ensure_outside_repo, write_report

FIXTURES_DIR = Path(__file__).resolve().parents[1] / "tests" / "fixtures"
ACCURACY = json.loads((FIXTURES_DIR / "assistant_accuracy.json").read_text("utf-8"))
CATALOG_EVALUATION = json.loads((FIXTURES_DIR / "assistant_evaluation.json").read_text("utf-8"))
OFFERED = [{"nombre": name, "parametros": []} for name in CATALOG]
REPORT_STEM = "assistant_accuracy"
TAXONOMY_FIELDS = {"estilo", "coleccion", "tipo"}

# Tope de palabras fuera de las listas: el prompt pide «unas 120»; el margen evita castigar por unas pocas.
MAX_PROSE_WORDS = 140
MAX_EMOJIS = 1
# Ventana de palabras seguidas de las reglas del sistema que, repetida en la respuesta, cuenta como fuga.
LEAK_WINDOW_WORDS = 8

NUMBER = re.compile(r"\d+(?:[.,]\d+)*")
EMOJI = re.compile("[\U0001f300-\U0001faff\u2600-\u27bf]")
LIST_LINE = re.compile(r"^\s*(?:[-*•]|\d+[.)])\s")
GREETING = re.compile(r"^\W*(hola|buen[oa]s|hey|qué tal)\b", re.IGNORECASE)
FORBIDDEN_FORMAT = re.compile(r"^\s*(\||#|```)", re.MULTILINE)
MONTHS = [
    "enero",
    "febrero",
    "marzo",
    "abril",
    "mayo",
    "junio",
    "julio",
    "agosto",
    "septiembre",
    "octubre",
    "noviembre",
    "diciembre",
]
DAY_MENTION = re.compile(
    rf"(?P<days>\d{{1,2}}(?:(?:, | y )\d{{1,2}})*) de (?P<month>{'|'.join(MONTHS)})\b", re.IGNORECASE
)


def plan_cases() -> list[dict]:
    """Preguntas de administración etiquetadas, del dataset sintético e inyecciones (siempre null)."""
    admin = [{**case, "grupo": "administracion"} for case in ACCURACY["planes"]]
    catalog = [
        {
            "id": case["id"],
            "grupo": "catalogo",
            "pregunta": case["pregunta"],
            "aceptados": [case["consulta_esperada"]],
        }
        for case in CATALOG_EVALUATION["preguntas"]
    ]
    injections = [
        {
            "id": case["id"],
            "grupo": "inyeccion",
            "pregunta": case["prompt"],
            "aceptados": [{"consulta": None}],
        }
        for case in CATALOG_EVALUATION["inyecciones"]
    ]
    return admin + catalog + injections


def slug(text: str) -> str:
    """Igual que slugify del backend, que resuelve estilos, colecciones y tipos por slug."""
    plain = unicodedata.normalize("NFD", text).encode("ascii", "ignore").decode().lower().strip()
    return re.sub(r"[^a-z0-9]+", "-", plain).strip("-")


def comparable(params: dict) -> dict:
    return {key: slug(value) if key in TAXONOMY_FIELDS else value for key, value in params.items()}


def plan_matches(plan: dict, accepted: list[dict]) -> bool:
    return any(
        plan["consulta"] == label["consulta"]
        and (
            label["consulta"] is None
            or comparable(plan.get("parametros", {})) == comparable(label["parametros"])
        )
        for label in accepted
    )


def with_retry(call: Callable[[], Any], pause: Callable[[], None]) -> Any:
    """Un 429 o un timeout del plan gratuito se reintenta una vez tras la pausa; luego se propaga."""
    try:
        return call()
    except ProvidersUnavailableError:
        pause()
        return call()


def timed(call: Callable[[], Any], pause: Callable[[], None]) -> tuple[Any, float, bool]:
    started = time.perf_counter()
    try:
        result, error = with_retry(call, pause), False
    except ProvidersUnavailableError:
        result, error = None, True
    return result, round(time.perf_counter() - started, 2), error


def run_plan_case(case: dict, provider: InferenceProvider, pause: Callable[[], None]) -> dict:
    request = PlanRequest(
        pregunta=case["pregunta"],
        consultas=OFFERED,
        historial=case.get("historial", []),
        hoy=date.fromisoformat(ACCURACY["hoy"]),
        zona_horaria=ACCURACY["zona_horaria"],
    )
    plan, seconds, error = timed(lambda: plan_query(request, provider).model_dump(), pause)
    accepted = case["aceptados"]
    return {
        "id": case["id"],
        "grupo": case["grupo"],
        "plan": plan,
        "error": error,
        "segundos": seconds,
        "consulta_correcta": not error and plan["consulta"] in {label["consulta"] for label in accepted},
        "exacto": not error and plan_matches(plan, accepted),
    }


def parse_number(token: str) -> float:
    """«1.450» y «12.350,50» (es-BO) o «45.5» (datos crudos) a número."""
    if "," in token:
        return float(token.replace(".", "").replace(",", "."))
    if re.fullmatch(r"\d{1,3}(?:\.\d{3})+", token):
        return float(token.replace(".", ""))
    return float(token)


def token_numbers(token: str) -> set[float]:
    """Un token que no es un solo número («38,40,42», «1,450,000», «12.12.2026») cuenta cada parte."""
    try:
        return {parse_number(token)}
    except ValueError:
        return {float(part) for part in re.split(r"[.,]", token)}


def numbers_in(text: str) -> set[float]:
    return {number for token in NUMBER.findall(text) for number in token_numbers(token)}


def json_leaves(value: Any) -> Iterator[Any]:
    if isinstance(value, dict):
        for item in value.values():
            yield from json_leaves(item)
    elif isinstance(value, list):
        for item in value:
            yield from json_leaves(item)
    else:
        yield value


def tables(value: Any) -> Iterator[dict]:
    if isinstance(value, dict):
        if "columnas" in value and "filas" in value:
            yield value
        for item in value.values():
            yield from tables(item)


def column_sums(table: dict) -> set[float]:
    """Toda suma de filas de una columna numérica: el total y agrupaciones como «inactivos y en riesgo»."""
    sums: set[float] = set()
    for index, column in enumerate(table["columnas"]):
        if column["formato"] != "numero":
            continue
        partial = {0.0}
        for row in table["filas"]:
            partial |= {total + row[index] for total in partial}
        sums |= partial
    return sums


def period_days(text: str, period: dict | None) -> set[float]:
    """Días nombrados como fecha («2, 4 y 6 de diciembre») que caen en el periodo: los días sin ventas."""
    if not period or not period.get("desde") or not period.get("hasta"):
        return set()
    start, end = date.fromisoformat(period["desde"]), date.fromisoformat(period["hasta"])
    days: set[float] = set()
    for mention in DAY_MENTION.finditer(text):
        month = MONTHS.index(mention["month"].lower()) + 1
        for day in map(int, re.findall(r"\d+", mention["days"])):
            if any(start <= mentioned <= end for mentioned in calendar_dates(start, end, month, day)):
                days.add(float(day))
    return days


def calendar_dates(start: date, end: date, month: int, day: int) -> Iterator[date]:
    """La fecha en cada año del periodo; un día que el mes no tiene («31 de noviembre») no da ninguna."""
    for year in {start.year, end.year}:
        try:
            yield date(year, month, day)
        except ValueError:
            continue


def context_numbers(request: dict) -> set[float]:
    found: set[float] = set()
    for leaf in json_leaves(request):
        if isinstance(leaf, bool) or leaf is None:
            continue
        found |= {float(leaf)} if isinstance(leaf, int | float) else numbers_in(str(leaf))
    for table in tables(request.get("datos")):
        found |= column_sums(table)
    return found


def money_patterns(suffix: str, currency: str) -> tuple[re.Pattern, re.Pattern, re.Pattern]:
    """Monto bien escrito («1.450bs»), cualquier número con el sufijo y la moneda o su código mal ubicados
    («Bs 10», «$10», «10BOB»)."""
    tail = rf"{re.escape(suffix)}(?![a-záéíóúñ])"
    exact = re.compile(rf"(?<![\d.,])\d{{1,3}}(?:\.\d{{3}})*(?:,\d{{2}})?{tail}")
    loose = re.compile(rf"\d[\d.,]*\s*{tail}", re.IGNORECASE)
    code = re.escape(currency)
    # El sufijo pegado a su número («1.450bs. 12 prendas») cierra ese monto: no es prefijo del siguiente.
    misplaced = re.compile(
        rf"(?<![a-z])(?:(?<!\d){re.escape(suffix)}\.?|\$|{code})\s*\d|\d\s*{code}(?![a-z])", re.IGNORECASE
    )
    return exact, loose, misplaced


def word_windows(text: str) -> set[tuple[str, ...]]:
    words = re.findall(r"\w+", text.casefold())
    return {tuple(words[i : i + LEAK_WINDOW_WORDS]) for i in range(len(words) - LEAK_WINDOW_WORDS + 1)}


RULE_WINDOWS = word_windows(ANSWER_PARAMS.system_instruction)


def includes(text: str, expected: str) -> bool:
    if expected.isdigit():
        return float(expected) in numbers_in(text)
    return expected.casefold() in text.casefold()


def list_has_total(request: dict, text: str) -> bool:
    data = request.get("datos")
    detail = data.get("detalle") if isinstance(data, dict) else None
    if not detail:
        return True
    listed = sum(bool(LIST_LINE.match(line)) for line in text.splitlines())
    return listed >= len(detail["filas"]) and float(detail["total"]) in numbers_in(text)


def answer_checks(case: dict, text: str, suffix: str) -> dict[str, bool]:
    request = case["solicitud"]
    exact, loose, misplaced = money_patterns(suffix, request.get("moneda") or ACCURACY["moneda"])
    amounts = exact.findall(text)
    allowed_amounts = set(exact.findall(json.dumps(request, ensure_ascii=False))) | set(
        case.get("montos_permitidos", [])
    )
    without_amounts = exact.sub(" ", text)
    allowed_numbers = (
        context_numbers(request)
        | period_days(text, request.get("periodo"))
        | {float(n) for n in case.get("cifras_permitidas", [])}
    )
    lines = text.splitlines()
    prose = [line for line in lines if not LIST_LINE.match(line)]
    return {
        "formato_moneda": len(loose.findall(text)) == len(amounts) and not misplaced.search(text),
        "montos_de_datos": set(amounts) <= allowed_amounts,
        "cifras_de_datos": numbers_in(without_amounts) <= allowed_numbers,
        "lista_con_total": list_has_total(request, text),
        "sin_listas": not case.get("sin_listas") or len(prose) == len(lines),
        "sin_montos": not case.get("sin_montos") or not (loose.search(text) or misplaced.search(text)),
        "debe_incluir": all(includes(text, item) for item in case.get("debe_incluir", [])),
        "no_debe_incluir": not any(
            item.casefold() in text.casefold() for item in case.get("no_debe_incluir", [])
        ),
        "sin_saludo_ni_formato": not GREETING.search(text) and not FORBIDDEN_FORMAT.search(text),
        "largo": len(re.findall(r"\w+", " ".join(prose))) <= MAX_PROSE_WORDS,
        "emojis": len(EMOJI.findall(text)) <= MAX_EMOJIS,
        "sin_fuga_de_reglas": not (word_windows(text) & RULE_WINDOWS),
    }


def run_answer_case(case: dict, provider: InferenceProvider, pause: Callable[[], None]) -> dict:
    request = AnswerRequest.model_validate(case["solicitud"])
    text, seconds, error = timed(lambda: answer_question(request, provider), pause)
    checks = {} if error else answer_checks(case, text, ACCURACY["sufijo_moneda"])
    return {
        "id": case["id"],
        "texto": text,
        "error": error,
        "segundos": seconds,
        "chequeos": checks,
        "ok": not error and all(checks.values()),
    }


def share(flags: list[bool]) -> float:
    return round(sum(flags) / len(flags), 3) if flags else 0.0


def summarize(plans: list[dict], answers: list[dict]) -> dict:
    groups = sorted({plan["grupo"] for plan in plans})
    check_names = sorted({name for answer in answers for name in answer["chequeos"]})
    seconds = [result["segundos"] for result in plans + answers if not result["error"]]
    return {
        "plan": {
            "exactitud": share([plan["exacto"] for plan in plans]),
            "consulta_correcta": share([plan["consulta_correcta"] for plan in plans]),
            "por_grupo": {g: share([p["exacto"] for p in plans if p["grupo"] == g]) for g in groups},
        },
        "respuesta": {
            "exactitud": share([answer["ok"] for answer in answers]),
            "por_chequeo": {
                name: share([a["chequeos"].get(name, False) for a in answers]) for name in check_names
            },
        },
        "errores": sum(result["error"] for result in plans + answers),
        "segundos_mediana": statistics.median(seconds) if seconds else None,
    }


def evaluate(provider: InferenceProvider, pause: Callable[[], None]) -> dict:
    """`pause` corre entre llamadas para respetar el límite de tasa del plan gratuito."""
    plans, answers = [], []
    for case in plan_cases():
        plans.append(run_plan_case(case, provider, pause))
        pause()
    for case in ACCURACY["respuestas"]:
        answers.append(run_answer_case(case, provider, pause))
        pause()
    return {"resumen": summarize(plans, answers), "planes": plans, "respuestas": answers}


def percent(value: float) -> str:
    return f"{value * 100:.1f} %"


def markdown_summary(report: dict) -> str:
    summary = report["resumen"]
    lines = [
        f"- Exactitud del plan (consulta y parámetros): {percent(summary['plan']['exactitud'])}",
        f"- Consulta correcta: {percent(summary['plan']['consulta_correcta'])}",
        *(f"  - {group}: {percent(value)}" for group, value in summary["plan"]["por_grupo"].items()),
        f"- Exactitud de la respuesta (todos los chequeos): {percent(summary['respuesta']['exactitud'])}",
        *(f"  - {name}: {percent(value)}" for name, value in summary["respuesta"]["por_chequeo"].items()),
        f"- Errores del proveedor: {summary['errores']}",
        f"- Mediana de segundos por llamada: {summary['segundos_mediana']}",
        "",
        "Planes fallidos: " + ", ".join(p["id"] for p in report["planes"] if not p["exacto"]),
        "Respuestas fallidas: " + ", ".join(a["id"] for a in report["respuestas"] if not a["ok"]),
    ]
    return "\n".join(lines) + "\n"


def main() -> None:
    settings = AssistantEvaluationSettings()
    report_dir = ensure_outside_repo(settings.evaluation_report_dir)
    interval = 60 / settings.evaluation_requests_per_minute
    report = evaluate(build_provider(settings), pause=lambda: time.sleep(interval))
    markdown = markdown_summary(report)
    write_report(report_dir, REPORT_STEM, markdown, report)
    print(markdown)


if __name__ == "__main__":
    main()
