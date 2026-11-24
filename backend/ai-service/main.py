import os
import uvicorn
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from dotenv import load_dotenv

from inference_provider import InferenceProvider
from forecaster import DemandForecaster

load_dotenv()

app = FastAPI(
    title="VintagitoZZZ AI Service",
    description="Microservicio de Predicción de Demanda (scikit-learn) y Asistente IA (Gemini/Groq) - TRD v1.4",
    version="1.4.0"
)

inference_provider = InferenceProvider()
forecaster = DemandForecaster()

# --- MODELOS PYDANTIC ---
class ForecastRequest(BaseModel):
    historial: List[Dict[str, Any]]

class PlanRequest(BaseModel):
    mensaje: str
    catalogo_consultas: List[str]

class AnswerRequest(BaseModel):
    mensaje: str
    consulta: str
    parametros: Dict[str, Any]
    datos: Any

# --- RUTAS DE LA API ---
@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "ai-service",
        "llm_provider": "gemini",
        "fallback_provider": "groq",
        "ml_algorithm": "HistGradientBoostingRegressor"
    }

@app.post("/forecast")
def predict_forecast(req: ForecastRequest):
    try:
        resultado = forecaster.entrenar_y_predecir(req.historial)
        return resultado
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error en predicción: {str(e)}")

@app.post("/assistant/plan")
async def assistant_plan(req: PlanRequest):
    try:
        plan = await inference_provider.generate_plan(req.mensaje, req.catalogo_consultas)
        return plan
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al planificar consulta: {str(e)}")

@app.post("/assistant/answer")
async def assistant_answer(req: AnswerRequest):
    try:
        respuesta = await inference_provider.generate_answer(
            req.mensaje, req.consulta, req.parametros, req.datos
        )
        return {"respuesta": respuesta}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al redactar respuesta: {str(e)}")

if __name__ == "__main__":
    port = int(os.getenv("PORT", "8000"))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
