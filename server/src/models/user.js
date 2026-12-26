import { model, Schema } from 'mongoose';

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true }, // лише хеш, див. services/passwords.js
    name: { type: String, default: '' },
    gender: { type: String, enum: ['woman', 'man'], default: 'woman' },
    avatar: { type: String, default: null }, // data:image/… (160×160, кілька КБ)
    norma: { type: Number, default: 1500 }, // мл на день
  },
  { timestamps: true }
);

export const User = model('User', userSchema);

// Те, що можна показати клієнту: без пароля
export const toPublicUser = user => ({
  id: String(user._id),
  email: user.email,
  name: user.name || user.email.split('@')[0],
  gender: user.gender,
  avatar: user.avatar,
  norma: user.norma,
});
