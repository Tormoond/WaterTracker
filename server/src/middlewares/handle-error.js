import { HttpError } from '../http-error.js';

// next потрібен: за чотирма аргументами Express впізнає обробник помилок
// eslint-disable-next-line no-unused-vars
export const handleError = (error, req, res, next) => {
  if (error instanceof HttpError) {
    res
      .status(error.status)
      .json({ message: error.message, field: error.field });
    return;
  }
  // Помилки розбору запиту від самого Express: зламаний JSON, завелике тіло
  if (error.expose && error.status >= 400 && error.status < 500) {
    const message =
      error.status === 413 ? 'The request is too large' : 'Invalid request';
    res.status(error.status).json({ message, field: null });
    return;
  }
  console.error(error);
  res.status(500).json({ message: 'Something went wrong', field: null });
};
