import { z } from "zod";

export const createEventSchema = z.object({
  body: z.object({
    title: z.string().min(3, "Title must be at least 3 characters").max(150),
    description: z.string().min(10, "Description must be at least 10 characters"),
    venue: z.string().min(2, "Venue is required"),
    startAt: z.string().datetime({ message: "startAt must be a valid ISO date string" }),
    endAt: z.string().datetime({ message: "endAt must be a valid ISO date string" }).optional(),
    capacity: z.number().int().positive("Capacity must be a positive integer"),
    price: z.number().nonnegative("Price cannot be negative").default(0),
  }),
});

export const updateEventSchema = z.object({
  params: z.object({
    id: z.string().min(1, "Event ID is required"),
  }),
  body: z.object({
    title: z.string().min(3).max(150).optional(),
    description: z.string().min(10).optional(),
    venue: z.string().min(2).optional(),
    startAt: z.string().datetime().optional(),
    endAt: z.string().datetime().optional(),
    capacity: z.number().int().positive().optional(),
    price: z.number().nonnegative().optional(),
  }),
});

export const eventIdParamSchema = z.object({
  params: z.object({
    id: z.string().min(1, "Event ID is required"),
  }),
});

export type CreateEventInput = z.infer<typeof createEventSchema>["body"];
export type UpdateEventInput = z.infer<typeof updateEventSchema>["body"];
