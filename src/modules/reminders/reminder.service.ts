import { prisma } from "../../config/db";
import { redis } from "../../config/redis";
import { CreateReminderInput } from "./reminder.schema";

const userRemindersCacheKey = (userId: string) => `reminders:user:${userId}`;

export const createReminder = async (userId: string, data: CreateReminderInput) => {
  const event = await prisma.event.findUnique({ where: { id: data.eventId } });
  if (!event) {
    const err = new Error("Event not found") as Error & { statusCode: number };
    err.statusCode = 404;
    throw err;
  }

  const remindDate = new Date(data.remindAt);
  if (Number.isNaN(remindDate.getTime())) {
    const err = new Error("Invalid remindAt date") as Error & { statusCode: number };
    err.statusCode = 400;
    throw err;
  }

  const reminder = await prisma.reminder.create({
    data: {
      userId,
      eventId: data.eventId,
      remindAt: remindDate,
      channel: data.channel,
      source: "EVENTEE_CUSTOM",
    },
    include: {
      event: {
        select: {
          id: true,
          title: true,
          venue: true,
          startAt: true,
        },
      },
    },
  });

  // Store scheduled reminder timestamp in Redis sorted set for worker/cron pickup
  try {
    await redis.zadd("reminders:due", remindDate.getTime(), reminder.id);
    await redis.del(userRemindersCacheKey(userId));
  } catch {
    // Non-fatal if Redis is temporarily unreachable during local dev
  }

  return reminder;
};

export const getUserReminders = async (userId: string) => {
  const cacheKey = userRemindersCacheKey(userId);

  try {
    const cached = await redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }
  } catch {
    // Fall back to database if Redis read fails
  }

  const reminders = await prisma.reminder.findMany({
    where: { userId },
    orderBy: { remindAt: "asc" },
    include: {
      event: {
        select: {
          id: true,
          title: true,
          venue: true,
          startAt: true,
        },
      },
    },
  });

  try {
    await redis.set(cacheKey, JSON.stringify(reminders), "EX", 120);
  } catch {
    // Ignore cache write errors
  }

  return reminders;
};

export const deleteReminder = async (id: string, userId: string) => {
  const reminder = await prisma.reminder.findUnique({ where: { id } });

  if (!reminder) {
    const err = new Error("Reminder not found") as Error & { statusCode: number };
    err.statusCode = 404;
    throw err;
  }

  if (reminder.userId !== userId) {
    const err = new Error("Forbidden: you do not own this reminder") as Error & {
      statusCode: number;
    };
    err.statusCode = 403;
    throw err;
  }

  await prisma.reminder.delete({ where: { id } });

  try {
    await redis.zrem("reminders:due", id);
    await redis.del(userRemindersCacheKey(userId));
  } catch {
    // Ignore Redis cleanup errors
  }
};
