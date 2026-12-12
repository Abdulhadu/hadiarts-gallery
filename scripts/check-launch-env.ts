import { isPublicDeploy } from "@/lib/deploy-context";
import { launchProblems, launchWarnings } from "@/lib/launch-check";

if (process.env.CONTEXT && isPublicDeploy()) {
  for (const warning of launchWarnings(process.env)) console.warn(`  Launch warning: ${warning}`);
  const problems = launchProblems(process.env);
  if (problems.length) {
    for (const problem of problems) console.error(`  Launch check failed: ${problem}`);
    process.exit(1);
  }
  console.log("  Launch check passed");
}
