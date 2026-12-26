import { model, Schema } from 'mongoose';

// Норма, що діяла певного дня: зміна норми не переписує минулі дні
const dayNormaSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true },
  norma: { type: Number, required: true },
});

dayNormaSchema.index({ user: 1, date: 1 }, { unique: true });

export const DayNorma = model('DayNorma', dayNormaSchema);
