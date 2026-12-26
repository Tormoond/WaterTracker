import { HttpError } from '../http-error.js';
import { findSession, readToken } from '../services/sessions.js';

export const authenticate = async (req, res, next) => {
  const session = await findSession(readToken(req));
  if (!session) throw new HttpError(401, 'Please sign in again');
  req.user = session.user;
  req.sessionId = session._id;
  next();
};
