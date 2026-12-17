import { randomUUID } from "node:crypto";
import { prisma } from "../../config/db";
import { CreateEventInput, UpdateEventInput } from "./event.schema";

interface ListEventsQuery {
  page?: number;
  limit?: number;
  search?: string;
}

export const createEvent = async (creatorId: string, data: CreateEventInput) => {
  const startDate = new Date(data.startAt);
  const endDate = data.endAt ? new Date(data.endAt) : undefined;

  if (endDate && endDate <= startDate) {
    const err = new Error("endAt must be after startAt") as Error & { statusCode: number };
    err.statusCode = 400;
    throw err;
  }

  return prisma.event.create({
    data: {
      title: data.title,
      description: data.description,
      venue: data.venue,
      startAt: startDate,
      endAt: endDate,
      capacity: data.capacity,
      priceMinor: Math.round(data.price * 100),
      shareSlug: randomUUID().replace(/-/g, ""),
      creatorId,
    },
    include: {
      creator: {
        select: { id: true, name: true, email: true, role: true },
      },
    },
  });
};

export const listEvents = async ({ page = 1, limit = 10, search }: ListEventsQuery) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const skip = (safePage - 1) * safeLimit;

  const where = search
    ? {
        OR: [
          { title: { contains: search, mode: "insensitive" as const } },
          { venue: { contains: search, mode: "insensitive" as const } },
          { description: { contains: search, mode: "insensitive" as const } },
        ],
      }
    : {};

  const [events, total] = await Promise.all([
    prisma.event.findMany({
      where,
      skip,
      take: safeLimit,
      orderBy: { startAt: "asc" },
      include: {
        creator: {
          select: { id: true, name: true, role: true },
        },
      },
    }),
    prisma.event.count({ where }),
  ]);

  return {
    events,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
};

export const getEventById = async (id: string) => {
  const event = await prisma.event.findUnique({
    where: { id },
    include: {
      creator: {
        select: { id: true, name: true, role: true },
      },
    },
  });

  if (!event) {
    const err = new Error("Event not found") as Error & { statusCode: number };
    err.statusCode = 404;
    throw err;
  }

  return event;
};

export const updateEvent = async (
  id: string,
  userId: string,
  userRole: string,
  data: UpdateEventInput
) => {
  const event = await prisma.event.findUnique({ where: { id } });

  if (!event) {
    const err = new Error("Event not found") as Error & { statusCode: number };
    err.statusCode = 404;
    throw err;
  }

  if (event.creatorId !== userId && userRole !== "ADMIN") {
    const err = new Error("Forbidden: you do not own this event") as Error & {
      statusCode: number;
    };
    err.statusCode = 403;
    throw err;
  }

  return prisma.event.update({
    where: { id },
    data: {
      ...data,
      startAt: data.startAt ? new Date(data.startAt) : undefined,
      endAt: data.endAt ? new Date(data.endAt) : undefined,
      priceMinor: data.price === undefined ? undefined : Math.round(data.price * 100),
    },
  });
};

export const deleteEvent = async (id: string, userId: string, userRole: string) => {
  const event = await prisma.event.findUnique({ where: { id } });

  if (!event) {
    const err = new Error("Event not found") as Error & { statusCode: number };
    err.statusCode = 404;
    throw err;
  }

  if (event.creatorId !== userId && userRole !== "ADMIN") {
    const err = new Error("Forbidden: you do not own this event") as Error & {
      statusCode: number;
    };
    err.statusCode = 403;
    throw err;
  }

  await prisma.event.delete({ where: { id } });
};
