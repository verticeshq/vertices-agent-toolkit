// Run only after separately approved anonymous production activation.
import {API_BASE, apiConfig, CliError, errorOutput, obj, request, validId, type Fetcher, type Obj} from "../src/helpers.ts";
import {projectDetail} from "../src/commands/detail.ts";
import {prepareDetailContent} from "../src/content.ts";

export async function anonymousSmoke(fetcher: Fetcher = fetch, report = (value: Obj) => console.log(JSON.stringify(value))) {
  apiConfig();

  let calls = 0;
  // Use the CLI's fixed host, user agent, deadline, redirect and size safeguards.
  // Buffer once here to inspect robots/error envelopes as well as JSON success.
  // Throw on unexpected statuses before request() can retry a 429/5xx.
  const once = async (path: string, body?: Obj, expected = 200) => {
    if (++calls > 6) throw new CliError("REQUEST_BOUND", "Six-request bound exceeded");
    const signal = AbortSignal.timeout(15000);
    const response = await fetcher(API_BASE + path, {
      method: body === undefined ? "GET" : "POST",
      headers: {accept: path === "/robots.txt" ? "text/plain" : "application/json",
        "user-agent": "Mozilla/5.0 (compatible; vertices-search-cli/0.3)",
        ...(body === undefined ? {} : {"content-type": "application/json"})},
      ...(body === undefined ? {} : {body: JSON.stringify(body)}),
      credentials: "omit", redirect: "error", signal,
    });
    const diagnostics: Obj = {};
    for (const key of ["x-cache", "x-agent-budget", "x-agent-upstream-calls", "retry-after", "cache-control", "cf-ray"])
      diagnostics[key] = response.headers.get(key)?.replace(/[^\x20-\x7e]/g, "").slice(0, 160) ?? null;
    // Paths contain only constants or a validated selected ID; never listing text.
    report({request: calls, path, status: response.status, headers: diagnostics});
    if (response.status !== expected) {
      await response.body?.cancel();
      throw new CliError("HTTP_ERROR", "Unexpected status; stopped without retrying");
    }
    const reader = response.body?.getReader();
    if (!reader) throw new CliError("INVALID_RESPONSE", "Missing response body");
    let text = "", size = 0;
    const decoder = new TextDecoder("utf-8", {fatal: true});
    try {
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        size += chunk.value.byteLength;
        if (size > 1_000_000) {
          await reader.cancel();
          throw new CliError("INVALID_RESPONSE", "Response exceeds size bound");
        }
        text += decoder.decode(chunk.value, {stream: true});
      }
      text += decoder.decode();
    } finally { reader.releaseLock(); }
    return {response, text};
  };
  const transport: Fetcher = async (url, init) => {
    const target = new URL(String(url));
    if (target.origin !== API_BASE) throw new CliError("BAD_CONFIGURATION", "Unexpected smoke host");
    const {response, text} = await once(target.pathname, init?.body === undefined ? undefined : obj(JSON.parse(String(init.body))));
    return new Response(text, {status: response.status, headers: response.headers});
  };
  const robots = await once("/robots.txt");
  if (robots.text.trim().replace(/\r/g, "") !== "User-agent: *\nAllow: /v1/agents/\nDisallow: /")
    throw new CliError("INVALID_RESPONSE", "Unexpected public robots policy");
  const filters = await request("/v1/agents/search-filters", undefined, transport);
  if (!Array.isArray(filters.countryCodes) || !filters.countryCodes.every(c => typeof c === "string" && /^[A-Z]{2}$/.test(c)))
    throw new CliError("INVALID_RESPONSE", "Invalid advertised countries");
  report({supported_countries: filters.countryCodes});
  if (!filters.countryCodes.includes("IN")) throw new CliError("INCOMPLETE", "India not advertised");
  const search = await request("/v1/agents/jobs/search", {countryCode: "IN", query: "Java", updatedWithinDays: 7, offset: 0}, transport);
  if (!Array.isArray(search.jobs) || search.jobs.length === 0) throw new CliError("INCOMPLETE", "Empty search; detail and cache checks not exercised");
  const selected = obj(search.jobs[0]);
  if (!validId(selected.jobId)) throw new CliError("INVALID_RESPONSE", "Invalid selected identity");
  report({search_count: search.jobs.length, selected_id: selected.jobId});
  const path = "/v1/agents/jobs/" + encodeURIComponent(selected.jobId);
  const raw = obj((await request(path, undefined, transport)).job);
  const detail = projectDetail(raw, "public");
  if (detail.id !== selected.jobId || !detail.url) throw new CliError("INVALID_RESPONSE", "Detail identity or canonical URL mismatch");
  const content = prepareDetailContent(raw);
  report({detail_identity: "PASS", content_scope: "public", content_status: content.content_status,
    description_characters: content.description?.length ?? 0, skills_count: content.skills.length,
    responsibilities_count: content.responsibilities.length});
  const repeat = await once(path);
  const repeated = obj(obj(JSON.parse(repeat.text)).data);
  if (obj(repeated.job).jobId !== selected.jobId) throw new CliError("INVALID_RESPONSE", "Repeated detail identity mismatch");
  const cache = repeat.response.headers;
  const cacheVerified = cache.get("x-cache") === "HIT" && cache.get("x-agent-budget") === "CACHE_HIT" && cache.get("x-agent-upstream-calls") === "0";
  const invalid = await once("/v1/agents/jobs/search", {query: "Java"}, 400);
  const rejected = obj(JSON.parse(invalid.text));
  if (rejected.code !== 400 || rejected.error !== "INVALID_ARGUMENTS" || invalid.response.headers.get("x-agent-upstream-calls") !== "0")
    throw new CliError("INVALID_RESPONSE", "Invalid search rejection or zero upstream work not verified");
  report({invalid_search: "PASS", repeat_cache: cacheVerified ? "PASS" : "NOT_EXERCISED", requests: calls});
  if (!cacheVerified || content.content_status !== "returned")
    throw new CliError("INCOMPLETE", "Cache reuse or available rich content remains unverified; investigate without rerunning automatically");
  report({status: "PASS", environment: "production", anonymous: true, requests: calls});
}

if (import.meta.main) {
  const run = process.argv.slice(2);
  if (run.length !== 1 || run[0] !== "--after-activation") {
    console.error(JSON.stringify({code: "ACTIVATION_REQUIRED", error: "Run with --after-activation only after separate production approval"}));
    process.exitCode = 1;
  } else {
    anonymousSmoke().catch(error => { console.error(JSON.stringify(errorOutput(error))); process.exitCode = 1; });
  }
}
