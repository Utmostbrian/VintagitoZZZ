import mongoose from 'mongoose';

const prediccionSchema = new mongoose.Schema(
  {
    estilo_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Style',
    },
    tipo_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'GarmentType',
    },
    semana: { type: Date },
    esperado: { type: Number },
    minimo: { type: Number },
    maximo: { type: Number },
  },
  { _id: false }
);

const forecastSchema = new mongoose.Schema(
  {
    fecha_entrenamiento: {
      type: Date,
      required: true,
    },
    origen: {
      type: String,
      enum: ['modelo', 'promedio_movil'],
      required: true,
    },
    semanas_usadas: {
      type: Number,
      default: null,
    },
    mae_modelo: {
      type: Number,
      default: null,
    },
    mae_referencia: {
      type: Number,
      default: null,
    },
    predicciones: {
      type: [prediccionSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    collection: 'forecasts',
  }
);

const Forecast = mongoose.model('Forecast', forecastSchema);

export default Forecast;
