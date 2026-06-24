import mongoose from 'mongoose';

const SymbolSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  type: {
    type: String,
    enum: ['header', 'footer', 'section', 'component'],
    default: 'section',
  },
  blocks: {
    type: mongoose.Schema.Types.Mixed,
    default: [],
  },
  styles: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  previewImg: {
    type: String,
    default: '',
  },
}, {
  timestamps: true,
});

export default mongoose.model('Symbol', SymbolSchema);
