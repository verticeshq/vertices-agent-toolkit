import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { apiConfig, errorOutput, request, type Fetcher } from "../src/helpers.ts";

function environment(values: Record<string, string | undefined>) {
  const previous = {VERTICES_ENVIRONMENT: process.env.VERTICES_ENVIRONMENT, VERTICES_AGENT_PREVIEW_TOKEN: process.env.VERTICES_AGENT_PREVIEW_TOKEN};
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) delete process.env[key]; else process.env[key] = value;
  }
  return () => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  };
}
const success = () => Response.json({code: 200, data: {fixture: true}});

test("only fixed anonymous production is supported; obsolete settings fail closed", () => {
  assert.equal(apiConfig({}).baseUrl, "https://api.verticeshq.com");
  assert.equal(apiConfig({VERTICES_ENVIRONMENT: "production"}).baseUrl, "https://api.verticeshq.com");
  for (const value of ["", "staging", "Production", "https://evil.example", "production/../other"])
    assert.throws(() => apiConfig({VERTICES_ENVIRONMENT: value}), {code: "BAD_CONFIGURATION"});
  for (const key of ["VERTICES_AGENT_PREVIEW_TOKEN", "VERTICES_ENABLE_EXPERIMENTAL", "VERTICES_APPROVED_DETAIL_PREVIEW"])
    for (const value of ["", "0", "1", "a".repeat(64)])
      assert.throws(() => apiConfig({[key]: value}), {code: "BAD_CONFIGURATION"});
});

test("requests are credential-free and obsolete credentials fail before transport", async () => {
  const restore = environment({VERTICES_ENVIRONMENT: undefined, VERTICES_AGENT_PREVIEW_TOKEN: undefined});
  let calls = 0;
  try {
    const fetcher: Fetcher = async (url, init) => {
      calls++;
      assert.equal(url, "https://api.verticeshq.com/v1/agents/search-filters");
      assert.equal(new Headers(init?.headers).get("x-vertices-agent-preview"), null);
      assert.equal(new Headers(init?.headers).get("authorization"), null);
      assert.equal(new Headers(init?.headers).get("cookie"), null);
      assert.equal(init?.redirect, "error");
      assert.equal(init?.credentials, "omit");
      assert.ok(init?.signal instanceof AbortSignal);
      return success();
    };
    await request("/v1/agents/search-filters", undefined, fetcher);
    process.env.VERTICES_AGENT_PREVIEW_TOKEN = randomBytes(32).toString("hex");
    await assert.rejects(request("/v1/agents/search-filters", undefined, fetcher), {code: "BAD_CONFIGURATION"});
    assert.equal(calls, 1);
  } finally { restore(); }
});

test("daily budget Retry-After is surfaced without a retry or sleep", async () => {
  const restore = environment({VERTICES_ENVIRONMENT: undefined, VERTICES_AGENT_PREVIEW_TOKEN: undefined});
  let calls = 0, sleeps = 0;
  try {
    const fetcher: Fetcher = async () => {
      calls++;
      return Response.json({error: "AGENT_DAILY_BUDGET_EXHAUSTED"}, {status: 429, headers: {"retry-after": "43200"}});
    };
    await assert.rejects(request("/v1/agents/search-filters", undefined, fetcher, async () => { sleeps++; }), error => {
      assert.deepEqual(errorOutput(error), {code: "RATE_LIMITED", error: "Service unavailable or rate limited; try later", retry_after_seconds: 43200});
      return true;
    });
    assert.equal(calls, 1);
    assert.equal(sleeps, 0);
    const until = new Date(Date.now() + 60000).toUTCString();
    await assert.rejects(request("/v1/agents/search-filters", undefined, async () => new Response(null, {status: 429, headers: {"retry-after": until}})), error => {
      const output = errorOutput(error);
      assert.ok("retry_after_seconds" in output && output.retry_after_seconds! >= 58 && output.retry_after_seconds! <= 60);
      return true;
    });
  } finally { restore(); }
});

test("retry count stays bounded and in-flight configuration cannot change the host", async () => {
  const restore = environment({VERTICES_ENVIRONMENT: "production", VERTICES_AGENT_PREVIEW_TOKEN: undefined});
  let calls = 0, sleeps = 0;
  try {
    await assert.rejects(request("/v1/agents/search-filters", undefined, async (url, init) => {
      calls++;
      assert.equal(url, "https://api.verticeshq.com/v1/agents/search-filters");
      assert.equal(new Headers(init?.headers).get("x-vertices-agent-preview"), null);
      process.env.VERTICES_ENVIRONMENT = "unsupported";
      return new Response(null, {status: 503, headers: {"retry-after": "0"}});
    }, async () => { sleeps++; }), {code: "UPSTREAM_UNAVAILABLE"});
    assert.equal(calls, 3);
    assert.equal(sleeps, 2);
  } finally { restore(); }
});

test("network failures cannot leak credentials or follow redirects; response bound remains enforced", async () => {
  const token = randomBytes(32).toString("hex");
  const restore = environment({VERTICES_ENVIRONMENT: "production", VERTICES_AGENT_PREVIEW_TOKEN: undefined});
  try {
    await assert.rejects(request("/v1/agents/search-filters", undefined, async () => { throw new Error(token); }), error => {
      assert.ok(!JSON.stringify(errorOutput(error)).includes(token));
      assert.equal(errorOutput(error).code, "NETWORK_ERROR"); return true;
    });
    await assert.rejects(request("/v1/agents/search-filters", undefined, async () => new Response(null, {status: 302, headers: {location: "https://evil.example"}})), {code: "HTTP_ERROR"});
    await assert.rejects(request("/v1/agents/search-filters", undefined, async () => new Response("x".repeat(1_000_001))), {code: "INVALID_RESPONSE"});
    for (const path of ["https://evil.example/v1/agents/search-filters", "/v1/jobs/search", "/v1/agents/search-filters#x"])
      await assert.rejects(request(path, undefined, async () => { assert.fail("Unexpected request"); }), {code: "BAD_ARGUMENT"});
  } finally { restore(); }
});

test("attempt deadline covers real loopback headers and response stream", async () => {
  const restore=environment({VERTICES_ENVIRONMENT:undefined,VERTICES_AGENT_PREVIEW_TOKEN:undefined});
  let calls=0;
  const server=createServer((request,response)=>{
    if(request.url==="/body"){
      response.writeHead(200,{"content-type":"application/json"});
      response.write('{"code":200,');
    }
    const timer=setTimeout(()=>response.end('{"code":200,"data":{}}'),700);
    response.on("close",()=>clearTimeout(timer));
  });
  try {
    await new Promise<void>((resolve,reject)=>{
      server.once("error",reject);
      server.listen(0,"127.0.0.1",resolve);
    });
    const address=server.address();
    assert.ok(address && typeof address!=="string");
    const origin=`http://127.0.0.1:${address.port}/`;
    for(const part of ["headers","body"]){
      const routed:Fetcher=(_url,init)=>{calls++;return fetch(new URL(part,origin),init);};
      await assert.rejects(request("/v1/agents/search-filters",undefined,routed,undefined,250),{code:"TIMEOUT"});
    }
    assert.equal(calls,2);
  } finally { server.closeAllConnections(); server.close(); restore(); }
});
