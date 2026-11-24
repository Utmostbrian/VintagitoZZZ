import os
import json
import logging
import httpx
from typing import Dict, Any, List

logger = logging.getLogger("ai_service")

class InferenceProvider:
    """
    Motor de Inferencia LLM en la nube (TRD v1.4 - Decisión D-10)
    1. Proveedor principal: Google Gemini API (gemini-3.5-flash-lite / gemini-2.5-flash)
    2. Proveedor de respaldo (fallback): Groq API (openai/gpt-oss-20b o llama-3.3-70b-versatile)
    """

    def __init__(self):
        self.gemini_key = os.getenv("GEMINI_API_KEY", "")
        self.gemini_model = os.getenv("GEMINI_MODEL", "gemini-1.5-flash")
        self.groq_key = os.getenv("GROQ_API_KEY", "")
        self.groq_model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

    async def generate_plan(self, mensaje: str, catalogo_consultas: List[str]) -> Dict[str, Any]:
        """
        Clasifica la intención del administrador dentro del catálogo cerrado de 11 consultas.
        Retorna: { "consulta": "...", "parametros": { ... } }
        """
        system_prompt = f"""Eres el clasificador de consultas analíticas del panel de administración de VintagitoZZZ.
Tu única tarea es mapear la pregunta del administrador a una de las siguientes consultas del catálogo cerrado:
{json.dumps(catalogo_consultas, ensure_ascii=False, indent=2)}

Reglas estrictas:
1. Debes responder ÚNICAMENTE un objeto JSON válido con las claves 'consulta' y 'parametros'.
2. Si la consulta no coincide con ninguna del catálogo o pide datos personales de clientes, usa "consulta": "fuera_de_catalogo".
3. No inventes consultas ni devuelvas texto adicional fuera del JSON.
"""

        user_content = f"Pregunta del administrador: \"{mensaje}\""

        # 1. Intentar con Google Gemini API
        if self.gemini_key:
            try:
                res = await self._call_gemini(system_prompt, user_content, response_json=True)
                if res and "consulta" in res:
                    logger.info("Plan generado con éxito usando Google Gemini API")
                    return res
            except Exception as e:
                logger.warning(f"Fallo en Gemini API ({str(e)}). Conmutando a Groq API...")

        # 2. Intentar con Groq API (Fallback)
        if self.groq_key:
            try:
                res = await self._call_groq(system_prompt, user_content, response_json=True)
                if res and "consulta" in res:
                    logger.info("Plan generado con éxito usando Groq API (Fallback)")
                    return res
            except Exception as e:
                logger.error(f"Fallo en Groq API ({str(e)})")

        # 3. Fallback heurístico si no hay conexión externa configurada
        return self._heuristic_plan(mensaje)

    async def generate_answer(self, mensaje: str, consulta: str, parametros: Dict[str, Any], datos: Any) -> str:
        """
        Redacta una respuesta ejecutiva en español a partir de los datos previamente calculados por MongoDB.
        No calcula números ni accede a la base de datos.
        """
        system_prompt = """Eres el Asistente del Panel de Administración de VintagitoZZZ (tienda de prendas vintage únicas).
Redacta una respuesta ejecutiva, concisa y profesional en español utilizando ÚNICAMENTE las cifras proporcionadas en el contexto.
Reglas:
1. No inventes cifras ni cálculos no suministrados.
2. Menciona claramente el periodo y la métrica consultada.
3. Sé directo y útil para la toma de decisiones del dueño.
"""

        user_content = f"""Pregunta original: "{mensaje}"
Consulta ejecutada: {consulta}
Parámetros: {json.dumps(parametros, ensure_ascii=False)}
Datos calculados de MongoDB:
{json.dumps(datos, ensure_ascii=False, indent=2)}
"""

        # 1. Intentar con Google Gemini API
        if self.gemini_key:
            try:
                texto = await self._call_gemini(system_prompt, user_content, response_json=False)
                if texto:
                    return texto
            except Exception as e:
                logger.warning(f"Fallo redacción Gemini API ({str(e)}). Conmutando a Groq API...")

        # 2. Intentar con Groq API (Fallback)
        if self.groq_key:
            try:
                texto = await self._call_groq(system_prompt, user_content, response_json=False)
                if texto:
                    return texto
            except Exception as e:
                logger.error(f"Fallo redacción Groq API ({str(e)})")

        # 3. Fallback directo
        return self._fallback_text(consulta, datos)

    async def _call_gemini(self, system: str, content: str, response_json: bool = False) -> Any:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.gemini_model}:generateContent?key={self.gemini_key}"
        payload = {
            "contents": [{"role": "user", "parts": [{"text": f"{system}\n\n{content}"}]}],
            "generationConfig": {
                "temperature": 0.1,
                "responseMimeType": "application/json" if response_json else "text/plain"
            }
        }
        async with httpx.AsyncClient(timeout=6.0) as client:
            resp = await client.post(url, json=payload)
            resp.raise_for_status()
            data = resp.json()
            raw_text = data["candidates"][0]["content"]["parts"][0]["text"]
            return json.loads(raw_text) if response_json else raw_text.strip()

    async def _call_groq(self, system: str, content: str, response_json: bool = False) -> Any:
        url = "https://api.groq.com/openai/v1/chat/completions"
        headers = {"Authorization": f"Bearer {self.groq_key}", "Content-Type": "application/json"}
        payload = {
            "model": self.groq_model,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": content}
            ],
            "temperature": 0.1,
            "response_format": {"type": "json_object"} if response_json else {"type": "text"}
        }
        async with httpx.AsyncClient(timeout=6.0) as client:
            resp = await client.post(url, headers=headers, json=payload)
            resp.raise_for_status()
            data = resp.json()
            raw_text = data["choices"][0]["message"]["content"]
            return json.loads(raw_text) if response_json else raw_text.strip()

    def _heuristic_plan(self, mensaje: str) -> Dict[str, Any]:
        m = mensaje.lower()
        if "venta" in m or "ingreso" in m or "vendido" in m:
            return {"consulta": "ventas_periodo", "parametros": {}}
        if "ganancia" in m or "utilidad" in m or "margen" in m:
            return {"consulta": "ganancia_periodo", "parametros": {}}
        if "inventario" in m or "stock" in m or "disponible" in m:
            return {"consulta": "inventario_estado", "parametros": {}}
        if "antiguedad" in m or "antiguo" in m or "60 dias" in m:
            return {"consulta": "inventario_antiguedad", "parametros": {}}
        if "sell through" in m or "rotacion" in m:
            return {"consulta": "sell_through", "parametros": {}}
        if "prediccion" in m or "demanda" in m or "traer" in m or "comprar" in m:
            return {"consulta": "prediccion_demanda", "parametros": {}}
        if "cliente" in m or "segmento" in m:
            return {"consulta": "clientes_segmento", "parametros": {}}
        return {"consulta": "kpi_resumen", "parametros": {"periodo": "30d"}}

    def _fallback_text(self, consulta: str, datos: Any) -> str:
        if consulta == "ventas_periodo":
            return f"Las ventas registradas suman un total de Bs {datos.get('total_monto', 0)} con {datos.get('total_prendas', 0)} prendas vendidas."
        if consulta == "ganancia_periodo":
            return f"La ganancia neta estimada es de Bs {datos.get('ganancia_neta', 0)} con un margen del {datos.get('margen_porcentaje', 0)}%."
        if consulta == "inventario_estado":
            return f"Actualmente hay {datos.get('disponibles', 0)} prendas disponibles, {datos.get('reservadas', 0)} reservadas y {datos.get('vendidas', 0)} vendidas."
        return "Se obtuvieron los resultados de la consulta correctamente. Puede verificar el detalle numérico en la tabla adjunta."
