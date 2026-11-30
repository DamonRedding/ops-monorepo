/** Test adapter: records dial() calls in memory and in STUB_DIAL_LOG. It never contacts anything. */
import { appendFileSync } from "node:fs";
export const calls = [];
export async function dial(args) {
  calls.push(args);
  if (process.env.STUB_DIAL_LOG) appendFileSync(process.env.STUB_DIAL_LOG, JSON.stringify(args) + "\n");
  return { vendor_call_id: `stub-${calls.length}`, status: "queued" };
}
