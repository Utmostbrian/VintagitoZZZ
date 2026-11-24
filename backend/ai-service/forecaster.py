import os
import numpy as np
from typing import List, Dict, Any
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.model_selection import TimeSeriesSplit
from sklearn.metrics import mean_absolute_error

class DemandForecaster:
    """
    Predicción de demanda semanal de prendas por estilo y tipo (TRD v1.4 - RF-23, D-08)
    Utiliza HistGradientBoostingRegressor con pérdida de Poisson y TimeSeriesSplit contra promedio móvil.
    """

    def __init__(self):
        self.min_semanas = int(os.getenv("ML_MIN_SEMANAS", "12"))

    def entrenar_y_predecir(self, historial: List[Dict[str, Any]]) -> Dict[str, Any]:
        if not historial or len(historial) == 0:
            return {
                "origen": "promedio_movil",
                "semanas_usadas": 0,
                "mae_modelo": None,
                "mae_referencia": None,
                "predicciones": []
            }

        # Agrupar por combinación (estilo_id, tipo_id)
        grupos = {}
        for fila in historial:
            key = (str(fila.get("estilo_id")), str(fila.get("tipo_id")))
            if key not in grupos:
                grupos[key] = []
            grupos[key].append(fila)

        semanas_unicas = len(set(f.get("semana") for f in historial))
        predicciones_finales = []
        maes_modelo = []
        maes_referencia = []

        usar_modelo = semanas_unicas >= self.min_semanas

        for (estilo_id, tipo_id), registros in grupos.items():
            # Ordenar por semana ascendente
            registros = sorted(registros, key=lambda x: x.get("semana", ""))
            ventas_serie = [float(r.get("ventas", 0)) for r in registros]

            # Referencia: promedio móvil de las últimas 4 semanas
            ultimas_4 = ventas_serie[-4:] if len(ventas_serie) >= 4 else ventas_serie
            prom_movil = float(np.mean(ultimas_4)) if len(ultimas_4) > 0 else 1.0

            esperado = round(prom_movil, 1)
            minimo = max(0.0, round(esperado * 0.7, 1))
            maximo = round(esperado * 1.3, 1)

            if usar_modelo and len(ventas_serie) >= self.min_semanas:
                try:
                    # Construir matriz de características: lags 1..4 y media móvil
                    X, y = [], []
                    for i in range(4, len(ventas_serie)):
                        lags = ventas_serie[i-4:i]
                        X.append(lags)
                        y.append(ventas_serie[i])

                    X = np.array(X)
                    y = np.array(y)

                    if len(X) >= 5:
                        tscv = TimeSeriesSplit(n_splits=min(3, len(X) - 1))
                        fold_mae_mod, fold_mae_ref = [], []

                        for train_idx, test_idx in tscv.split(X):
                            X_tr, X_te = X[train_idx], X[test_idx]
                            y_tr, y_te = y[train_idx], y[test_idx]

                            mod = HistGradientBoostingRegressor(loss="poisson", max_iter=50, random_state=42)
                            mod.fit(X_tr, y_tr)
                            preds = mod.predict(X_te)

                            fold_mae_mod.append(mean_absolute_error(y_te, preds))
                            # MAE de referencia: predecir la media de las 4 anteriores
                            ref_preds = [np.mean(row) for row in X_te]
                            fold_mae_ref.append(mean_absolute_error(y_te, ref_preds))

                        mae_m = float(np.mean(fold_mae_mod))
                        mae_r = float(np.mean(fold_mae_ref))

                        maes_modelo.append(mae_m)
                        maes_referencia.append(mae_r)

                        # Solo si supera a la referencia usamos la predicción del modelo
                        if mae_m < mae_r:
                            mod_final = HistGradientBoostingRegressor(loss="poisson", max_iter=50, random_state=42)
                            mod_final.fit(X, y)
                            ultimos_lags = np.array([ventas_serie[-4:]])
                            pred_val = float(mod_final.predict(ultimos_lags)[0])
                            esperado = max(0.0, round(pred_val, 1))
                            minimo = max(0.0, round(esperado * 0.8, 1))
                            maximo = round(esperado * 1.25, 1)
                except Exception:
                    pass

            # Proyectar próximas 4 semanas
            for sem_idx in range(1, 5):
                predicciones_finales.append({
                    "estilo_id": estilo_id,
                    "tipo_id": tipo_id,
                    "semana": sem_idx,
                    "esperado": esperado,
                    "minimo": minimo,
                    "maximo": maximo
                })

        prom_mae_mod = float(np.mean(maes_modelo)) if len(maes_modelo) > 0 else None
        prom_mae_ref = float(np.mean(maes_referencia)) if len(maes_referencia) > 0 else None

        origen_final = "modelo" if (prom_mae_mod is not None and prom_mae_ref is not None and prom_mae_mod < prom_mae_ref) else "promedio_movil"

        return {
            "origen": origen_final,
            "semanas_usadas": semanas_unicas,
            "mae_modelo": prom_mae_mod,
            "mae_referencia": prom_mae_ref,
            "predicciones": predicciones_finales
        }
