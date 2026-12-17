import { z } from "zod";

export const createReminderSchema = z.object({
  body: z.object({
    eventId: z.string().min(1, "Event ID is required"),
    remindAt: z.string().datetime({ message: "remindAt must be a valid ISO date string" }),
    channel: z.enum(["EMAIL", "IN_APP"]).optional().default("EMAIL"),
  }),
});

export const reminderIdParamSchema = z.object({
  params: z.object({
    id: z.string().min(1, "Reminder ID is required"),
  }),
});

export type CreateReminderInput = z.infer<typeof createReminderSchema>["body"];
