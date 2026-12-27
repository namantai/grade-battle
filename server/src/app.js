import express from "express";
import { fileURLToPath } from "node:url";
import router from "./routes/cards.js";
import { logger, notFound, errorHandler } from "./middleware/middleware.js";

const app = express();
const client = fileURLToPath(new URL("../../client/", import.meta.url));

app.use(logger);
app.use(express.json());
app.use(express.static(client));
app.use("/api", router);
app.use(notFound);
app.use(errorHandler);

export default app;