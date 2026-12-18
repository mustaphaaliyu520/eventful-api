import Redis from "ioredis";
import { env } from "./env";

const redisUrl = process.env.REDIS_URL || env.REDIS_URL;

if (!redisUrl && process.env.NODE_ENV === "production") {
  throw new Error("REDIS_URL is required in production");
}

const resolvedUrl = redisUrl || "redis://127.0.0.1:6379";

export const redis = new Redis(resolvedUrl, {
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  tls: resolvedUrl.startsWith("rediss://") ? {} : undefined,
});

redis.on("connect", () => {
  console.log("Connected to Redis");
});

redis.on("error", (err) => {
  console.error("Redis connection error:", err.message);
});
