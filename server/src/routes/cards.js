import { Router } from "express";
import { validateId } from "../middleware/middleware.js";
import * as cards from "../controllers/cards.js";

const router = Router();

router.param("id", validateId);

router.get("/cards", cards.list);
router.get("/cards/:id", cards.get);
router.post("/cards", cards.create);
router.patch("/cards/:id", cards.update);
router.delete("/cards/:id", cards.remove);

router.post("/battles", cards.battle);

export default router;
