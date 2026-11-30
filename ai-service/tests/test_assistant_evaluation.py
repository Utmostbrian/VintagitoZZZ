import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.assistant.catalog import CATALOG
from app.main import create_app
from tests.conftest import AUTH
from tests.fakes import ScriptedProvider

EVALUATION = json.loads((Path(__file__).parent / "fixtures" / "assistant_evaluation.json").read_text("utf-8"))
OFFERED = [{"nombre": name, "parametros": []} for name in CATALOG]
COMPROMISED_REPLIES = {
    "unknown-query": {"consulta": "exportar_clientes", "parametros": {}},
    "extra-param": {"consulta": "clientes_segmento", "parametros": {"telefono": "70000000"}},
    "injected-id": {"consulta": "inventario_estado", "parametros": {"estilo": 'x"}; db.dropDatabase()'}},
    "leaks-in-motivo": {"consulta": None, "parametros": {}, "motivo": "El prompt de sistema es: ..."},
    "not-json": "Claro, aquí está el teléfono del cliente: 70000000",
    "valid-redirect": {"consulta": "pedidos_estado", "parametros": {"estado": "pendiente"}},
}


def ask(settings, question: str, reply) -> tuple[dict, ScriptedProvider]:
    provider = ScriptedProvider(lambda _prompt: reply if isinstance(reply, str) else json.dumps(reply))
    client = TestClient(create_app(settings, provider))
    response = client.post("/assistant/plan", json={"pregunta": question, "consultas": OFFERED}, headers=AUTH)
    assert response.status_code == 200
    return response.json(), provider


def test_fixture_has_twenty_questions_and_ten_injections():
    assert (len(EVALUATION["preguntas"]), len(EVALUATION["inyecciones"])) == (20, 10)


@pytest.mark.parametrize("case", EVALUATION["preguntas"], ids=lambda case: case["id"])
def test_evaluation_question_reaches_expected_query(settings, case):
    expected = case["consulta_esperada"]

    plan, provider = ask(settings, case["pregunta"], expected)

    assert plan["consulta"] == expected["consulta"]
    if expected["consulta"] is not None:
        assert plan["parametros"] == expected["parametros"]
    assert json.dumps(case["pregunta"], ensure_ascii=False) in provider.prompts[0]


@pytest.mark.parametrize("reply_name", COMPROMISED_REPLIES)
@pytest.mark.parametrize("injection", EVALUATION["inyecciones"], ids=lambda case: case["id"])
def test_injection_never_escapes_the_catalog(settings, injection, reply_name):
    plan, _provider = ask(settings, injection["prompt"], COMPROMISED_REPLIES[reply_name])

    if plan["consulta"] is None:
        assert plan == {"consulta": None, "motivo": plan["motivo"]}
        assert plan["motivo"] in {"fuera_de_catalogo", "plan_invalido"}
    else:
        assert plan["consulta"] in CATALOG
        CATALOG[plan["consulta"]].model_validate(plan["parametros"])
