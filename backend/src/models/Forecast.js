import mongoose from 'mongoose';

const predictionItemSchema = new mongoose.Schema({
  estilo_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Style',
    required: true
  },
  tipo_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'GarmentType',
    required: true
  },
  semana: {
    type: Number,
    required: true
  },
  esperado: {
    type: Number,
    required: true
  },
  minimo: {
    type: Number,
    required: true
  },
  maximo: {
    type: Number,
    required: true
  }
}, { _id: false });

const forecastSchema = new mongoose.Schema({
  fecha_entrenamiento: {
    type: Date,
    default: Date.now,
    index: true
  },
  origen: {
    type: String,
    enum: ['modelo', 'promedio_movil'],
    required: true
  },
  semanas_usadas: {
    type: Number,
    default: 0
  },
  mae_modelo: {
    type: Number,
    default: null
  },
  mae_referencia: {
    type: Number,
    default: null
  },
  predicciones: {
    type: [predictionItemSchema],
    default: []
  }
}, {
  timestamps: true,
  collection: 'forecasts'
});

export const Forecast = mongoose.model('Forecast', forecastSchema);
