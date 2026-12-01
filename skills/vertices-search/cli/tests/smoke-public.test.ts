import assert from "node:assert/strict";
import {test} from "node:test";
import {anonymousSmoke} from "../scripts/smoke-public.ts";
import {type Fetcher, type Obj} from "../src/helpers.ts";

const keys = ["VERTICES_ENVIRONMENT", "VERTICES_AGENT_PREVIEW_TOKEN", "VERTICES_ENABLE_EXPERIMENTAL", "VERTICES_APPROVED_DETAIL_PREVIEW"];
const job = {jobId: "123", title: "Fixture role", slug: "123-fixture", url: "https://www.verticeshq.com/job/view/123-fixture", description: "Synthetic content, never print this"};
function cleanEnvironment() {
  const before = keys.map(key => process.env[key]);
  keys.forEach(key => delete process.env[key]);
  return () => keys.forEach((key, i) => { if (before[i] === undefined) delete process.env[key]; else process.env[key] = before[i]; });
}
function fixture(change?: (index: number) => Response | undefined) {
  let calls = 0;
  const fetcher: Fetcher = async (url, init) => {
    const index = ++calls;
    assert.equal(new URL(String(url)).origin, "https://api.verticeshq.com");
    const headers = new Headers(init?.headers);
    assert.equal(headers.get("x-vertices-agent-preview"), null);
    assert.equal(headers.get("authorization"), null);
    assert.equal(headers.get("cookie"), null);
    assert.equal(init?.credentials, "omit");
    assert.equal(init?.redirect, "error");
    assert.ok(init?.signal instanceof AbortSignal);
    const changed = change?.(index);
    if (changed) return changed;
    if (index === 1) return new Response("User-agent: *\nAllow: /v1/agents/\nDisallow: /\n");
    if (index === 6) {
      assert.deepEqual(JSON.parse(String(init?.body)), {query: "Java"});
      return Response.json({code: 400, error: "INVALID_ARGUMENTS"}, {status: 400, headers: {"x-agent-upstream-calls": "0"}});
    }
    const data = index === 2 ? {countryCodes: ["IN"]} : index === 3 ? {jobs: [job]} : {job};
    if (index === 3) assert.equal(JSON.parse(String(init?.body)).countryCode, "IN");
    return Response.json({code: 200, data}, {headers: {"x-cache": "HIT", "x-agent-budget": "CACHE_HIT", "x-agent-upstream-calls": "0"}});
  };
  return {fetcher, calls: () => calls};
}

test("anonymous smoke uses six fixed-host credential-free requests and never emits listing text", async () => {
  const restore = cleanEnvironment();
  try {
    const f = fixture(), output: Obj[] = [];
    await anonymousSmoke(f.fetcher, value => output.push(value));
    assert.equal(f.calls(), 6);
    assert.equal(output.at(-1)?.status, "PASS");
    assert.ok(!JSON.stringify(output).includes(job.description));
    assert.ok(!JSON.stringify(output).includes(job.title));
  } finally { restore(); }
});

test("unsupported access settings are refused before any network work", async () => {
  const restore = cleanEnvironment();
  try {
    for (const key of keys) {
      process.env[key] = key === "VERTICES_ENVIRONMENT" ? "unsupported" : "";
      const f = fixture();
      await assert.rejects(anonymousSmoke(f.fetcher, () => {}), {code: "BAD_CONFIGURATION"});
      assert.equal(f.calls(), 0);
      delete process.env[key];
    }
  } finally { restore(); }
});

test("redirects, rate limits and unavailable responses stop without retries", async () => {
  const restore = cleanEnvironment();
  try {
    for (const status of [302, 429, 503]) {
      const f = fixture(index => index === 2 ? new Response(null, {status}) : undefined);
      await assert.rejects(anonymousSmoke(f.fetcher, () => {}), {code: "NETWORK_ERROR"});
      assert.equal(f.calls(), 2);
    }
  } finally { restore(); }
});

test("missing content/cache and empty searches cannot pass acceptance", async () => {
  const restore = cleanEnvironment();
  try {
    for (const at of [3, 4, 5]) {
      const f = fixture(index => index !== at ? undefined : Response.json({code: 200, data:
        at === 3 ? {jobs: []} : {job: at === 4 ? {...job, description: null} : job}}));
      await assert.rejects(anonymousSmoke(f.fetcher, () => {}), {code: "INCOMPLETE"});
      assert.equal(f.calls(), at === 3 ? 3 : 6);
    }
  } finally { restore(); }
});

test("invalid search requires the server error code and zero upstream work", async () => {
  const restore = cleanEnvironment();
  try {
    const f = fixture(index => index === 6 ? Response.json({code: 400, error: "INVALID_ARGUMENTS"}, {status: 400, headers: {"x-agent-upstream-calls": "1"}}) : undefined);
    await assert.rejects(anonymousSmoke(f.fetcher, () => {}), {code: "INVALID_RESPONSE"});
    assert.equal(f.calls(), 6);
  } finally { restore(); }
});

test("oversize responses and mismatched job identities fail closed", async () => {
  const restore = cleanEnvironment();
  try {
    for (const response of [new Response("x".repeat(1_000_001)), Response.json({code: 200, data: {job: {...job, jobId: "wrong"}}})]) {
      const f = fixture(index => index === 4 ? response : undefined);
      await assert.rejects(anonymousSmoke(f.fetcher, () => {}));
      assert.equal(f.calls(), 4);
    }
  } finally { restore(); }
});
