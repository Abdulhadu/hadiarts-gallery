import { z } from "zod";
import { AppError } from "@/lib/errors";

export type Cursor = { sortOrder: number; id: string };

const wire = z.object({ s: z.number().int(), i: z.uuid() });

export function encodeCursor(cursor: Cursor): string {
  return Buffer.from(JSON.stringify({ s: cursor.sortOrder, i: cursor.id })).toString("base64url");
}

export function decodeCursor(raw: string): Cursor {
  try {
    const parsed = wire.parse(JSON.parse(Buffer.from(raw, "base64url").toString("utf8")));
    return { sortOrder: parsed.s, id: parsed.i };
  } catch {
    throw new AppError("VALIDATION", "Invalid page cursor");
  }
}
