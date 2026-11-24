import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema(
  {
    tipo: {
      type: String,
      enum: ['comprobante_pago', 'recibo_compra', 'factura', 'otro'],
      required: true,
    },
    cloudinary_public_id: {
      type: String,
      required: true,
    },
    resource_type: {
      type: String,
      required: true,
    },
    nombre_original: {
      type: String,
      required: true,
    },
    tamano: {
      type: Number,
      default: null,
    },
    fecha_documento: {
      type: Date,
      default: null,
    },
    pedido_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
    },
    product_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    notas: {
      type: String,
      default: '',
    },
    subido_por: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    collection: 'documents',
  }
);

documentSchema.index({ tipo: 1, fecha_documento: -1 });

const Document = mongoose.model('Document', documentSchema);

export default Document;
