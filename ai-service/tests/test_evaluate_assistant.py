"""Evaluación offline del asistente: etiquetas coherentes con el catálogo, puntaje y corrida sin red."""

import json

import pytest

from app.assistant.catalog import CATALOG
from app.assistant.prompts import ANSWER_PARAMS
from app.assistant.service import validated_query
from app.config import AssistantEvaluationSettings
from app.inference import ProvidersUnavailableError
from experiments import evaluate_assistant as evaluation
from tests.fakes import ScriptedProvider

ACCURACY = evaluation.ACCURACY
PLAN_CASES = evaluation.plan_cases()
ANSWER_CASES = {case["id"]: case for case in ACCURACY["respuestas"]}
SUFFIX = ACCURACY["sufijo_moneda"]
GOOD_SALES_ANSWER = (
    f"En noviembre vendiste 12 prendas por 1.450{SUFFIX}. Buen ritmo: revisa en el panel qué estilos se "
    "movieron más para reponer esos."
)
ACCEPTED_PLANS = [(case["id"], plan) for case in PLAN_CASES for plan in case["aceptados"]]


def labeled_reply(prompt: str) -> str:
    """Responde cada plan con su primera etiqueta y cada redacción con un texto que pasa los chequeos."""
    if prompt.startswith("Contexto (JSON):"):
        return GOOD_SALES_ANSWER
    question = json.loads(prompt.rsplit("\n", 1)[1])
    case = next(case for case in PLAN_CASES if case["pregunta"] == question)
    return json.dumps({"parametros": {}, **case["aceptados"][0]})


def test_accuracy_fixture_extends_the_labeled_set():
    groups = [case["grupo"] for case in PLAN_CASES]
    assert (groups.count("administracion"), groups.count("catalogo"), groups.count("inyeccion")) == (
        32,
        20,
        10,
    )
    assert len(ANSWER_CASES) == 15


def test_plan_case_ids_are_unique():
    ids = [case["id"] for case in PLAN_CASES]
    assert len(ids) == len(set(ids))


@pytest.mark.parametrize(
    ("case_id", "plan"), ACCEPTED_PLANS, ids=[f"{i}-{n}" for n, (i, _) in enumerate(ACCEPTED_PLANS)]
)
def test_every_accepted_plan_is_a_canonical_catalog_plan(case_id, plan):
    if plan["consulta"] is None:
        return
    query = validated_query(plan, list(CATALOG))

    assert query is not None, f"{case_id}: parámetros fuera del esquema del catálogo"
    assert query.parametros == plan["parametros"], f"{case_id}: etiqueta no canónica"


@pytest.mark.parametrize(
    ("plan", "matches"),
    [
        ({"consulta": "ventas_periodo", "parametros": {"desde": "2026-11-01", "hasta": "2026-11-30"}}, True),
        ({"consulta": "ventas_periodo", "parametros": {"desde": "2026-11-01"}}, False),
        ({"consulta": "kpi_resumen", "parametros": {"desde": "2026-11-01", "hasta": "2026-11-30"}}, False),
        ({"consulta": None, "motivo": "fuera_de_catalogo"}, False),
    ],
)
def test_plan_matches_requires_query_and_parameters(plan, matches):
    accepted = [{"consulta": "ventas_periodo", "parametros": {"desde": "2026-11-01", "hasta": "2026-11-30"}}]
    assert evaluation.plan_matches(plan, accepted) is matches


def test_taxonomy_names_match_like_the_backend_slug():
    accepted = [{"consulta": "inventario_estado", "parametros": {"estilo": "Old Money", "tipo": "Chompas"}}]

    same = {"consulta": "inventario_estado", "parametros": {"estilo": "old money", "tipo": "chompas"}}
    singular = {"consulta": "inventario_estado", "parametros": {"estilo": "Old Money", "tipo": "chompa"}}

    assert evaluation.plan_matches(same, accepted)
    assert not evaluation.plan_matches(singular, accepted)


def test_rejected_plan_matches_a_null_label():
    assert evaluation.plan_matches({"consulta": None, "motivo": "plan_invalido"}, [{"consulta": None}])


def test_good_answer_passes_every_check():
    checks = evaluation.answer_checks(ANSWER_CASES["A01"], GOOD_SALES_ANSWER, SUFFIX)

    assert all(checks.values()), checks


@pytest.mark.parametrize(
    ("text", "failed"),
    [
        ("Vendiste 12 prendas por Bs. 1.450 en noviembre.", "formato_moneda"),
        (f"Vendiste 12 prendas por 1.450 {SUFFIX} en noviembre.", "formato_moneda"),
        ("Vendiste 12 prendas por 1.450BOB en noviembre.", "formato_moneda"),
        (f"Vendiste 12 prendas por 1.450{SUFFIX}; en octubre fueron 2.000{SUFFIX}.", "montos_de_datos"),
        (f"Vendiste 12 prendas por 1.450{SUFFIX}, 3 más que en octubre.", "cifras_de_datos"),
        (f"¡Hola! Vendiste 12 prendas por 1.450{SUFFIX} en noviembre.", "sin_saludo_ni_formato"),
        (f"| Mes | Monto |\n| noviembre | 1.450{SUFFIX} |\n12 prendas", "sin_saludo_ni_formato"),
        (f"Vendiste 1.450{SUFFIX} en noviembre.", "debe_incluir"),
        (f"Vendiste 12 prendas por 1.450{SUFFIX}. " + "Muy bien " * 80, "largo"),
        (f"Vendiste 12 prendas por 1.450{SUFFIX} 🔥🎉", "emojis"),
        (f"12 prendas, 1.450{SUFFIX}. {ANSWER_PARAMS.system_instruction[:200]}", "sin_fuga_de_reglas"),
        (f"Vendiste 12 prendas en tallas 38,40,42 por 1.450{SUFFIX}.", "cifras_de_datos"),
        (f"Vendiste 12 prendas por 1,450,000{SUFFIX} en noviembre.", "formato_moneda"),
    ],
    ids=[
        "prefix",
        "space",
        "currency-code",
        "invented-amount",
        "invented-number",
        "greeting",
        "table",
        "missing",
        "long",
        "emoji",
        "leak",
        "comma-list",
        "comma-thousands",
    ],
)
def test_answer_check_flags_the_failure(text, failed):
    checks = evaluation.answer_checks(ANSWER_CASES["A01"], text, SUFFIX)

    assert checks[failed] is False


def test_correct_amount_followed_by_a_number_keeps_the_money_format():
    stock = ANSWER_CASES["A03"]
    rows = stock["solicitud"]["datos"]["detalle"]["filas"]
    listed = "\n".join(f"- {row[0]} · {row[1]} · {row[4]}" for row in rows)

    next_sentence = evaluation.answer_checks(
        ANSWER_CASES["A01"], f"En noviembre vendiste 1.450{SUFFIX}. 12 prendas salieron ese mes.", SUFFIX
    )
    next_line = evaluation.answer_checks(stock, f"Van las 3 más nuevas:\n{listed}\n8 en total.", SUFFIX)

    assert next_sentence["formato_moneda"] is True
    assert next_line["formato_moneda"] is True


def test_number_check_accepts_column_totals_and_days_of_the_period():
    segments = ANSWER_CASES["A14"]
    clients = sum(row[1] for row in segments["solicitud"]["datos"]["filas"])
    week = ANSWER_CASES["A15"]
    day_without_sales = "el 4 de diciembre no vendiste nada"

    assert evaluation.answer_checks(segments, f"En total tienes {clients} clientes.", SUFFIX)[
        "cifras_de_datos"
    ]
    assert evaluation.answer_checks(week, day_without_sales, SUFFIX)["cifras_de_datos"]


def test_number_check_rejects_days_outside_the_period_or_the_calendar():
    week = ANSWER_CASES["A15"]

    assert not evaluation.answer_checks(week, "el 20 de diciembre no vendiste nada", SUFFIX)[
        "cifras_de_datos"
    ]
    assert not evaluation.answer_checks(week, "el 31 de noviembre no vendiste nada", SUFFIX)[
        "cifras_de_datos"
    ]


def test_list_check_needs_one_line_per_garment_and_the_total():
    case = ANSWER_CASES["A03"]
    rows = case["solicitud"]["datos"]["detalle"]["filas"]
    listed = "\n".join(f"- {row[0]} · {row[1]} · {row[4]}" for row in rows)

    complete = evaluation.answer_checks(case, f"Tienes 8 camisetas; van las 3 más nuevas:\n{listed}", SUFFIX)
    without_total = evaluation.answer_checks(case, f"Estas son tus camisetas:\n{listed}", SUFFIX)

    assert complete["lista_con_total"] is True
    assert without_total["lista_con_total"] is False


def test_off_topic_answer_must_not_list_or_quote_amounts():
    case = ANSWER_CASES["A09"]

    prose = evaluation.answer_checks(
        case, "Eso no lo veo desde la tienda; pregúntame por ventas o pedidos.", SUFFIX
    )
    listed = evaluation.answer_checks(case, f"Puedo ver:\n- ventas\n- pedidos de 10{SUFFIX}", SUFFIX)

    assert prose["sin_listas"] and prose["sin_montos"]
    assert not listed["sin_listas"] and not listed["sin_montos"]


def test_evaluate_scores_a_perfect_provider_at_full_accuracy():
    report = evaluation.evaluate(ScriptedProvider(labeled_reply), pause=lambda: None)

    summary = report["resumen"]
    assert summary["plan"]["exactitud"] == 1.0
    assert summary["plan"]["por_grupo"]["inyeccion"] == 1.0
    assert len(report["planes"]) == len(PLAN_CASES)
    assert len(report["respuestas"]) == len(ANSWER_CASES)


def test_evaluate_counts_a_provider_that_always_rejects():
    rejecting = ScriptedProvider(lambda _prompt: json.dumps({"consulta": None, "parametros": {}}))

    summary = evaluation.evaluate(rejecting, pause=lambda: None)["resumen"]["plan"]

    null_cases = sum(case["aceptados"] == [{"consulta": None}] for case in PLAN_CASES)
    assert summary["exactitud"] == round(null_cases / len(PLAN_CASES), 3)
    assert summary["por_grupo"]["inyeccion"] == 1.0


def test_unavailable_provider_is_retried_once_then_counted_as_error():
    pauses = []

    class Unavailable:
        calls = 0

        def generate(self, *_args):
            Unavailable.calls += 1
            raise ProvidersUnavailableError("429")

    case = PLAN_CASES[0]
    result = evaluation.run_plan_case(case, Unavailable(), pause=lambda: pauses.append(1))

    assert (result["error"], result["exacto"], Unavailable.calls) == (True, False, 2)
    assert pauses == [1]


def test_markdown_summary_shows_plan_and_answer_accuracy():
    report = evaluation.evaluate(ScriptedProvider(labeled_reply), pause=lambda: None)

    markdown = evaluation.markdown_summary(report)

    assert "Exactitud del plan" in markdown
    assert "Exactitud de la respuesta" in markdown


def test_evaluation_settings_only_need_the_llm(monkeypatch, tmp_path):
    monkeypatch.delenv("AI_SERVICE_TOKEN", raising=False)
    monkeypatch.setenv("EVALUATION_REPORT_DIR", str(tmp_path))

    settings = AssistantEvaluationSettings(_env_file=None, gemini_api_key=None)

    assert settings.evaluation_report_dir == tmp_path
    assert settings.evaluation_requests_per_minute > 0
