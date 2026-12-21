import { z } from "@/lib/zod";
import { AppError } from "@/lib/errors";

export type Cursor = { sortOrder: number; id: string };

const INT4_MIN = -2_147_483_648;
const INT4_MAX = 2_147_483_647;

const wire = z.object({ s: z.number().int().min(INT4_MIN).max(INT4_MAX), i: z.uuid() });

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

export function isCursor(raw: string): boolean {
  try {
    decodeCursor(raw);
    return true;
  } catch {
    return false;
  }
}
