const EVENTS = [
  "commission_started",
  "commission_sent",
  "contact_sent",
  "whatsapp_clicked",
  "shipping_estimated",
  "virtual_gallery_opened",
  "painting_opened_3d",
] as const;

export type AnalyticsEvent = (typeof EVENTS)[number];

function isEvent(value: unknown): value is AnalyticsEvent {
  return typeof value === "string" && (EVENTS as readonly string[]).includes(value);
}

type Value = string | number | boolean;

const ALLOWED = new Set(["source", "category", "size", "country", "room", "step", "sharp", "painting"]);
const EMAIL = /@/;
const PHONE = /\d[\d\s()+-]{6,}\d/;
const MAX_TEXT = 60;

export function safeProps(props: Record<string, unknown>): Record<string, Value> {
  const clean: Record<string, Value> = {};
  for (const [key, value] of Object.entries(props)) {
    if (!ALLOWED.has(key)) continue;
    if (typeof value === "number" || typeof value === "boolean") clean[key] = value;
    else if (typeof value === "string" && value.length <= MAX_TEXT && !EMAIL.test(value) && !PHONE.test(value))
      clean[key] = value;
  }
  return clean;
}

type Recorder = {
  hadiartsEvents?: { event: AnalyticsEvent; props: Record<string, Value> }[];
  umami?: { track: (event: string, data: Record<string, Value>) => void };
};

export function track(event: AnalyticsEvent, props: Record<string, unknown> = {}): void {
  if (typeof window === "undefined") return;
  const clean = safeProps(props);
  const page = window as unknown as Recorder;
  page.hadiartsEvents?.push({ event, props: clean });
  try {
    page.umami?.track(event, clean);
  } catch {}
}

export function eventFromElement(
  data: Record<string, string | undefined>,
): { event: AnalyticsEvent; props: Record<string, Value> } | null {
  if (!isEvent(data.event)) return null;
  return { event: data.event, props: safeProps({ source: data.source }) };
}
