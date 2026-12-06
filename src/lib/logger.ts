import pino from "pino";

export const logger = pino({
  level: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === "production" ? "info" : "debug"),
  base: { app: "hadiarts-gallery" },
  redact: {
    paths: ["email", "*.email", "whatsapp", "*.whatsapp", "customerName", "*.customerName", "phone", "*.phone"],
    censor: "[redacted]",
  },
});
