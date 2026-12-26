import { Router } from 'express';
import { isValidObjectId } from 'mongoose';
import { z } from 'zod';
import { HttpError } from '../http-error.js';
import { authenticate } from '../middlewares/authenticate.js';
import { Entry, toPublicEntry } from '../models/entry.js';
import { getDay, getMonth, keepDayNorma } from '../services/water.js';
import { amount, date, month, time, validate } from '../validate.js';

const daySchema = z.object({ date });
const monthSchema = z.object({ month });
const createSchema = z.object({ amount, time, date });
const updateSchema = z.object({ amount, time });

export const waterRouter = Router();
waterRouter.use(authenticate);

const notFound = () => new HttpError(404, 'This entry no longer exists');

// Чужий запис виглядає так само, як неіснуючий
const getFilter = req => {
  if (!isValidObjectId(req.params.id)) throw notFound();
  return { _id: req.params.id, user: req.user._id };
};

waterRouter.get('/day', async (req, res) => {
  const query = validate(daySchema, req.query);
  res.json(await getDay(req.user, query.date));
});

waterRouter.get('/month', async (req, res) => {
  const query = validate(monthSchema, req.query);
  res.json({ days: await getMonth(req.user, query.month) });
});

waterRouter.post('/', async (req, res) => {
  const data = validate(createSchema, req.body);
  const entry = await Entry.create({ ...data, user: req.user._id });
  await keepDayNorma(req.user, data.date);
  res.status(201).json({ entry: toPublicEntry(entry) });
});

waterRouter.patch('/:id', async (req, res) => {
  const data = validate(updateSchema, req.body);
  const entry = await Entry.findOneAndUpdate(
    getFilter(req),
    { $set: data },
    { returnDocument: 'after' }
  );
  if (!entry) throw notFound();
  res.json({ entry: toPublicEntry(entry) });
});

waterRouter.delete('/:id', async (req, res) => {
  const { deletedCount } = await Entry.deleteOne(getFilter(req));
  if (!deletedCount) throw notFound();
  res.status(204).end();
});
