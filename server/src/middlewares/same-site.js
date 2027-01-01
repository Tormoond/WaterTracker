import { HttpError } from '../http-error.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const OWN = new Set(['same-origin', 'none']);

// Браузер сам пише в Sec-Fetch-Site, звідки запит, і сторінка не може це
// підробити. Чужий сайт не має нічого змінювати: ні вийти за користувача, ні
// витратити його спроби входу. Застосунок цього заголовка не надсилає
export const rejectOtherSites = (req, res, next) => {
  const site = req.get('Sec-Fetch-Site');
  if (!SAFE_METHODS.has(req.method) && site && !OWN.has(site)) {
    throw new HttpError(403, 'This request came from another site');
  }
  next();
};
