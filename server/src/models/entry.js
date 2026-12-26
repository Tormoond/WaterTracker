import { model, Schema } from 'mongoose';

const entrySchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD за часом користувача
    time: { type: String, required: true }, // HH:MM
    amount: { type: Number, required: true }, // мл
  },
  { timestamps: true }
);

entrySchema.index({ user: 1, date: 1 });

export const Entry = model('Entry', entrySchema);

export const toPublicEntry = ({ _id, date, time, amount }) => ({
  id: String(_id),
  date,
  time,
  amount,
});
