import { Router } from "express";
import { validate } from "../../middleware/validate.middleware";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import {
  createEventSchema,
  updateEventSchema,
  eventIdParamSchema,
} from "./event.schema";
import * as eventController from "./events.controller";

const router = Router();

router.get("/", eventController.index);
router.get("/:id", validate(eventIdParamSchema), eventController.show);

router.post(
  "/",
  authenticate,
  authorize("CREATOR", "ADMIN"),
  validate(createEventSchema),
  eventController.create
);

router.patch(
  "/:id",
  authenticate,
  authorize("CREATOR", "ADMIN"),
  validate(updateEventSchema),
  eventController.update
);

router.delete(
  "/:id",
  authenticate,
  authorize("CREATOR", "ADMIN"),
  validate(eventIdParamSchema),
  eventController.remove
);

export default router;
