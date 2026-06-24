import mongoose from 'mongoose';

const FormSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true,
  },
  pageId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Page',
    required: true,
  },
  formId: {
    type: String,
    required: true,
  },
  formName: {
    type: String,
    default: 'Default Form',
  },
  data: {
    type: mongoose.Schema.Types.Mixed,
    required: true,
  },
  submittedAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

export default mongoose.model('Form', FormSchema);
