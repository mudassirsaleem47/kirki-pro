import mongoose from 'mongoose';

const PageSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
  },
  slug: {
    type: String,
    required: true,
    trim: true,
  },
  blocks: {
    type: mongoose.Schema.Types.Mixed,
    default: [],
  },
  styles: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  customCss: {
    type: String,
    default: '',
  },
  customJs: {
    type: String,
    default: '',
  },
  seoSettings: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  disabledPageSymbols: {
    type: [String],
    default: [],
  },
  stagedVersions: [{
    versionId: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      default: '',
    },
    blocks: mongoose.Schema.Types.Mixed,
    styles: mongoose.Schema.Types.Mixed,
    createdAt: {
      type: Date,
      default: Date.now,
    },
  }],
  publishedData: {
    blocks: mongoose.Schema.Types.Mixed,
    styles: mongoose.Schema.Types.Mixed,
    publishedAt: Date,
  },
}, {
  timestamps: true,
});

// Compound index to ensure slug is unique per project
PageSchema.index({ projectId: 1, slug: 1 }, { unique: true });

export default mongoose.model('Page', PageSchema);
