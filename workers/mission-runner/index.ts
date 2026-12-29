// Cloudflare entry point: run by the cron trigger, no HTTP surface.
import type { Env } from "../../src/lib/server/http";
import { runPending } from "../../src/lib/server/mission-runner";
import { traced } from "../../src/lib/server/telemetry";

export default {
  async scheduled(
    _event: unknown,
    env: Env,
    context: { waitUntil(promise: Promise<unknown>): void },
  ) {
    context.waitUntil(traced("mission-tick", (fetcher) => runPending(env, fetcher)));
  },
};
