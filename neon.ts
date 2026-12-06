import { defineConfig } from "@neon/config/v1";

const PERMANENT_BRANCHES = new Set(["staging"]);

export default defineConfig({
  auth: false,
  branch: (branch) => {
    if (branch.isDefault || PERMANENT_BRANCHES.has(branch.name) || branch.exists) return {};
    return { ttl: "7d" };
  },
});
