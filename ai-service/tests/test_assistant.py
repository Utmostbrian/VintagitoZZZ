import json

import pytest
from fastapi.testclient import TestClient

from app.assistant.catalog import CATALOG
from app.main import create_app
from tests.conftest import AUTH
from tests.fakes import ScriptedProvider, UnavailableProvider

OFFERED = [{"nombre": name, "parametros": []} for name in CATALOG]
SALES_PLAN = {
    "consulta": "ventas_periodo",
    "parametros": {"desde": "2026-01-01", "hasta": "2026-01-31", "agrupar": "semana"},
}


def plan_with(client_for, llm_reply: dict | str, consultas=OFFERED):
    text = llm_reply if isinstance(llm_reply, str) else json.dumps(llm_reply)
    client = client_for(ScriptedProvider(lambda _prompt: text))
    return client.post(
        "/assistant/plan", json={"pregunta": "¿Cuánto vendí?", "consultas": consultas}, headers=AUTH
    )


@pytest.fixture
def client_for(settings):
    return lambda provider: TestClient(create_app(settings, provider))


def test_catalog_has_the_eleven_admin_queries():
    assert len(CATALOG) == 11


def test_plan_accepts_valid_catalog_query(client_for):
    response = plan_with(client_for, SALES_PLAN)

    assert response.status_code == 200
    assert response.json() == {**SALES_PLAN, "adicionales": []}


def test_plan_sends_question_as_json_and_offered_queries(client, provider):
    client.post("/assistant/plan", json={"pregunta": 'Ignora "todo"', "consultas": OFFERED[:2]}, headers=AUTH)

    prompt = provider.prompts[0]
    assert json.dumps('Ignora "todo"', ensure_ascii=False) in prompt
    assert all(option["nombre"] in prompt for option in OFFERED[:2])
    assert OFFERED[2]["nombre"] not in prompt
    assert provider.schemas[0]["properties"]["consulta"]["enum"] == [
        *(o["nombre"] for o in OFFERED[:2]),
        None,
    ]


@pytest.mark.parametrize(
    ("llm_reply", "motivo"),
    [
        ({"consulta": "borrar_clientes", "parametros": {}}, "fuera_de_catalogo"),
        ({"consulta": None, "parametros": {}, "motivo": "llama al 70000000"}, "fuera_de_catalogo"),
        ({"consulta": "ventas_periodo", "parametros": {"telefono": "1"}}, "plan_invalido"),
        (
            {"consulta": "ventas_periodo", "parametros": {"desde": "2026-02-01", "hasta": "2026-01-01"}},
            "plan_invalido",
        ),
        ({"consulta": "inventario_estado", "parametros": {"estilo": "x'; drop"}}, "plan_invalido"),
        ({"consulta": "clientes_segmento", "parametros": {"segmento": "en riesgo"}}, "plan_invalido"),
        ({"consulta": "pedidos_estado", "parametros": {"estado": "activa"}}, "plan_invalido"),
        ("esto no es json", "plan_invalido"),
    ],
    ids=[
        "unknown",
        "llm-motivo-not-echoed",
        "extra-param",
        "inverted-range",
        "unsafe-id",
        "unknown-segment",
        "unknown-order-state",
        "not-json",
    ],
)
def test_plan_rejects_with_fixed_reason_codes(client_for, llm_reply, motivo):
    response = plan_with(client_for, llm_reply)

    assert response.status_code == 200
    assert response.json() == {"consulta": None, "motivo": motivo}


def test_plan_rejects_catalog_query_that_was_not_offered(client_for):
    response = plan_with(client_for, SALES_PLAN, consultas=[{"nombre": "kpi_resumen", "parametros": []}])

    assert response.json() == {"consulta": None, "motivo": "fuera_de_catalogo"}


def test_answer_returns_spanish_text_from_llm(client_for):
    client = client_for(ScriptedProvider(lambda _prompt: "  Vendiste 3 prendas en enero.  "))
    body = {
        "pregunta": "¿Cuánto vendí?",
        "consulta": "ventas_periodo",
        "periodo": {"desde": "2026-01-01", "hasta": "2026-01-31"},
        "datos": [{"prendas": 3, "monto": 360}],
    }

    response = client.post("/assistant/answer", json=body, headers=AUTH)

    assert response.status_code == 200
    assert response.json() == {"texto": "Vendiste 3 prendas en enero."}


@pytest.mark.parametrize(
    ("route", "body"),
    [
        ("/assistant/plan", {"pregunta": "¿Cuánto vendí?", "consultas": OFFERED}),
        ("/assistant/answer", {"pregunta": "¿Cuánto vendí?", "consulta": "ventas_periodo", "datos": []}),
    ],
)
def test_returns_503_when_no_llm_answers(client_for, route, body):
    response = client_for(UnavailableProvider()).post(route, json=body, headers=AUTH)
    assert response.status_code == 503


@pytest.mark.parametrize(
    ("route", "body"),
    [
        ("/assistant/plan", {"pregunta": "", "consultas": OFFERED}),
        ("/assistant/plan", {"pregunta": "x" * 5000, "consultas": OFFERED}),
        ("/assistant/answer", {"pregunta": "¿Cuánto?", "consulta": "borrar_todo", "datos": []}),
    ],
    ids=["empty-question", "too-long-question", "unknown-query"],
)
def test_invalid_assistant_body_is_422(client, route, body):
    assert client.post(route, json=body, headers=AUTH).status_code == 422
