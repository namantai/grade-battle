export function logger(req, res, next) {
  const start = Date.now();

  res.on("finish", () => {
    const time = Date.now() - start;
    console.log(req.method, req.originalUrl, res.statusCode, time + "ms");
  });

  next();
}

export function validateId(req, res, next, id) {
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) {
    return res.status(400).json({ error: "Invalid card id" });
  }

  req.cardId = Number(id);
  next();
}

export function notFound(req, res) {
  res.status(404).json({ error: "Route not found" });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const status = err.status || 500;
  let error = "Bad request";

  if (err.type === "entity.parse.failed") error = "Invalid JSON";
  if (status >= 500) error = "Internal server error";

  res.status(status).json({ error });
}