import { Router } from "express";
import { getDirections } from "../controllers/navigationController";
import { protect } from "../middleware/auth.middleware";

const router = Router();

router.get("/directions", protect, getDirections);

export default router;
