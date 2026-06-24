import mongoose from 'mongoose';

const ProjectSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    default: '',
  },
  globalStyles: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  customFonts: {
    type: [mongoose.Schema.Types.Mixed],
    default: [],
  },
  userSavedData: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
}, {
  timestamps: true,
});

export default mongoose.model('Project', ProjectSchema);
