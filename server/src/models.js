import mongoose from 'mongoose';

const monthSchema = new mongoose.Schema(
  { name: { type: String, required: true, trim: true }, order: { type: Number, default: 0 } },
  { timestamps: true }
);

const entrySchema = new mongoose.Schema(
  {
    month: { type: mongoose.Schema.Types.ObjectId, ref: 'Month', required: true, index: true },
    type: { type: String, enum: ['in', 'out'], required: true }, // in = money received, out = spending
    name: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

export const Month = mongoose.model('Month', monthSchema);
export const Entry = mongoose.model('Entry', entrySchema);
