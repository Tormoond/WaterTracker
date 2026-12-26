import { model, Schema } from 'mongoose';

// Код для скидання пароля. На одного користувача — один чинний код
const resetCodeSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  codeHash: { type: String, required: true },
  sentAt: { type: Date, required: true },
  sentCount: { type: Number, default: 0 }, // скільки листів надіслано поспіль
  attempts: { type: Number, default: 0 }, // скільки разів код вводили
});

// Через годину після останнього листа MongoDB видаляє запис,
// і рахунок листів починається спочатку
resetCodeSchema.index({ sentAt: 1 }, { expireAfterSeconds: 60 * 60 });

export const ResetCode = model('ResetCode', resetCodeSchema);
