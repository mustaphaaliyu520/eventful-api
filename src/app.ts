import express from "express";
import cors from "cors";
import helmet from "helmet";
import authRoutes from "./modules/auth/auth.routes";
import eventRoutes from "./modules/events/events.routes";
import ticketRoutes from "./modules/tickets/tickets.routes";
import reminderRoutes from "./modules/reminders/reminder.routes";
import { notFoundHandler, errorHandler } from "./middleware/error.middleware";

const app = express();

app.use(helmet());
app.use(cors());

// Mount ticketRoutes so /api/v1/tickets/webhook/paystack can access raw body when needed,
// while JSON parsing handles all standard JSON endpoints
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    service: "Eventful API",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/events", eventRoutes);
app.use("/api/v1/tickets", ticketRoutes);
app.use("/api/v1/reminders", reminderRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
