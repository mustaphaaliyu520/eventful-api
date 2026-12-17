import { Router } from "express";
import { validate } from "../../middleware/validate.middleware";
import { authenticate } from "../../middleware/auth.middleware";
import { createReminderSchema, reminderIdParamSchema } from "./reminder.schema";
import * as reminderController from "./reminder.controller";

const router = Router();

router.use(authenticate);

router.get("/", reminderController.index);
router.post("/", validate(createReminderSchema), reminderController.create);
router.delete("/:id", validate(reminderIdParamSchema), reminderController.remove);

export default router;
