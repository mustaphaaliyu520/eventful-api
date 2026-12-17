import { z } from "zod";

export const bookTicketSchema = z.object({
  body: z.object({
    eventId: z.string().min(1, "Event ID is required"),
    quantity: z.number().int().min(1).max(20).default(1),
  }),
});

export const verifyPaymentSchema = z.object({
  params: z.object({
    reference: z.string().min(1, "Payment reference is required"),
  }),
});

export type BookTicketInput = z.infer<typeof bookTicketSchema>["body"];
