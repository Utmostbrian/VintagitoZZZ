import { model, Schema } from 'mongoose';
import { FORECAST_ORIGINS } from '../lib/constants.js';
import { nullable, ObjectId, schemaOptions } from './shared.js';

const predictionSchema = new Schema(
  {
    estilo_id: { type: ObjectId, ref: 'Style', required: true },
    tipo_id: { type: ObjectId, ref: 'GarmentType', required: true },
    semana: { type: Date, required: true },
    esperado: { type: Number, required: true },
    minimo: { type: Number, required: true },
    maximo: { type: Number, required: true },
  },
  { _id: false },
);

// Un documento por entrenamiento: el panel muestra el último y su origen (RF-23).
const forecastSchema = new Schema(
  {
    fecha_entrenamiento: { type: Date, required: true },
    origen: { type: String, enum: FORECAST_ORIGINS, required: true },
    semanas_usadas: { type: Number, required: true },
    mae_modelo: nullable(Number),
    mae_referencia: nullable(Number),
    predicciones: { type: [predictionSchema], default: [] },
  },
  schemaOptions('forecasts'),
);

export const Forecast = model('Forecast', forecastSchema);
