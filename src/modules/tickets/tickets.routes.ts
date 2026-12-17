import express, { Router } from "express";
import { validate } from "../../middleware/validate.middleware";
import { authenticate } from "../../middleware/auth.middleware";
import { bookTicketSchema, verifyPaymentSchema } from "./ticket.schema";
import * as ticketController from "./tickets.controller";

const router = Router();

// Webhook uses raw body so HMAC-SHA512 signature verification matches Paystack's payload
router.post(
  "/webhook/paystack",
  express.raw({ type: "application/json" }),
  ticketController.webhook
);

router.get("/me", authenticate, ticketController.myTickets);
router.post("/book", authenticate, validate(bookTicketSchema), ticketController.book);
router.get(
  "/verify/:reference",
  authenticate,
  validate(verifyPaymentSchema),
  ticketController.verify
);

export default router;
