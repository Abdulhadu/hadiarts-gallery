import { existsSync, readFileSync, writeFileSync } from "node:fs";

const ENV_FILE = ".env.local";
const NEON_ENV_FILE = ".env";
const PROJECT_NAME = "hadiarts-gallery";
const API = "https://api.vercel.com";

const SHARED = [
  "NEXT_PUBLIC_WHATSAPP_NUMBER",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
  "RESEND_API_KEY",
  "EMAIL_FROM",
  "ADMIN_EMAIL",
  "AUTH_SECRET",
  "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
  "TURNSTILE_SECRET_KEY",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
];

function readEnv(path) {
  const text = readFileSync(path, "utf8");
  const entries = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#") && line.includes("="))
    .map((line) => {
      const index = line.indexOf("=");
      const value = line
        .slice(index + 1)
        .trim()
        .replace(/^"(.*)"$/, "$1");
      return [line.slice(0, index).trim(), value];
    });
  return { text, values: Object.fromEntries(entries) };
}

async function vercel(path, token, teamId, init = {}) {
  const url = `${API}${path}${path.includes("?") ? "&" : "?"}teamId=${teamId}`;
  const response = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  });
  const body = await response.json().catch(() => ({}));
  return { status: response.status, body };
}

async function ensureProject(token, teamId) {
  const existing = await vercel(`/v9/projects/${PROJECT_NAME}`, token, teamId);
  if (existing.status === 200) return existing.body.id;
  const created = await vercel("/v11/projects", token, teamId, {
    method: "POST",
    body: JSON.stringify({ name: PROJECT_NAME, framework: "nextjs" }),
  });
  if (created.status >= 300) throw new Error(`Could not create project: ${JSON.stringify(created.body.error)}`);
  console.log(`Created Vercel project ${PROJECT_NAME}`);
  return created.body.id;
}

function buildVariables(values) {
  const variables = [];
  const add = (key, value, target) => value && variables.push({ key, value, type: "encrypted", target });
  for (const key of SHARED) add(key, values[key], ["production", "preview", "development"]);
  add("DATABASE_URL", values.DATABASE_URL, ["preview", "development"]);
  add("DATABASE_URL_UNPOOLED", values.DATABASE_URL_UNPOOLED, ["preview", "development"]);
  add("DATABASE_URL", values.DATABASE_URL_PRODUCTION, ["production"]);
  add("DATABASE_URL_UNPOOLED", values.DATABASE_URL_PRODUCTION_UNPOOLED, ["production"]);
  return variables;
}

async function main() {
  const neon = existsSync(NEON_ENV_FILE) ? readEnv(NEON_ENV_FILE).values : {};
  const local = readEnv(ENV_FILE);
  const text = local.text;
  const values = { ...neon, ...Object.fromEntries(Object.entries(local.values).filter(([, v]) => v)) };
  const token = values.VERCEL_TOKEN;
  const teamId = values.VERCEL_ORG_ID;
  if (!token || !teamId) throw new Error("VERCEL_TOKEN and VERCEL_ORG_ID must be set in .env.local");

  const projectId = await ensureProject(token, teamId);
  if (values.VERCEL_PROJECT_ID !== projectId) {
    const updated = /^VERCEL_PROJECT_ID=.*$/m.test(text)
      ? text.replace(/^VERCEL_PROJECT_ID=.*$/m, `VERCEL_PROJECT_ID=${projectId}`)
      : `${text.trimEnd()}\nVERCEL_PROJECT_ID=${projectId}\n`;
    writeFileSync(ENV_FILE, updated);
    console.log("Saved VERCEL_PROJECT_ID to .env.local");
  }

  const variables = buildVariables(values);
  for (const variable of variables) {
    const result = await vercel(`/v10/projects/${projectId}/env?upsert=true`, token, teamId, {
      method: "POST",
      body: JSON.stringify(variable),
    });
    const ok = result.status < 300;
    console.log(`${ok ? "set " : "FAIL"} ${variable.key} -> ${variable.target.join(", ")}`);
    if (!ok) console.log(`     ${result.body.error?.message ?? result.status}`);
  }
  const missing = [...SHARED, "DATABASE_URL", "DATABASE_URL_PRODUCTION"].filter((key) => !values[key]);
  if (missing.length) console.log(`Not set yet: ${missing.join(", ")}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
