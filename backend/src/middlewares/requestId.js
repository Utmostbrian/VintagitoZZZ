import crypto from 'node:crypto';

export function requestId(req, _res, next) {
  const id = crypto.randomUUID();
  req.id = id;
  _res.setHeader('X-Request-Id', id);
  next();
}
