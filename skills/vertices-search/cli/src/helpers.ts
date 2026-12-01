export class CliError extends Error {
  constructor(public code: string, message: string, public retryAfterSeconds?: number) { super(message); }
}
export function errorOutput(error: unknown) {
  return error instanceof CliError ? {
    error: error.message, code: error.code,
    ...(error.retryAfterSeconds === undefined ? {} : {retry_after_seconds: error.retryAfterSeconds}),
  } : {error: "Unexpected CLI failure", code: "INTERNAL_ERROR"};
}
export type Obj = Record<string, unknown>;
export function obj(v: unknown): Obj {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new CliError("INVALID_RESPONSE", "Expected an object");
  return v as Obj;
}
export function normalizeMetadata(v: unknown): string | null {
  if (typeof v !== "string" || /[<>]/.test(v)) return null;
  const s = v.replace(/[\p{Cc}\p{Cf}\uFE00-\uFE0F\u{E0100}-\u{E01EF}]/gu, " ").replace(/\s+/g, " ").trim();
  return s || null;
}
export function clean(v: unknown): string | null {
  return normalizeMetadata(v)?.slice(0, 1000) ?? null;
}
export function validId(v: unknown): v is string {
  return typeof v === "string" && /^[A-Za-z0-9:_-]{1,128}$/.test(v);
}
export function resolveId(value: string): {jobId:string;slug?:string} {
  if (validId(value)) return { jobId: value };
  let u: URL;
  try { u = new URL(value); } catch { throw new CliError("BAD_ID", "Use a job ID or Vertices job URL"); }
  if (u.origin !== "https://www.verticeshq.com" || u.username || u.password)
    throw new CliError("BAD_ID", "Use a job ID or Vertices job URL");
  // Observed canonical slugs have a numeric job ID prefix. Never guess
  // the ID from a nonnumeric slug or follow a URL to resolve it.
  const m = /^\/job\/view\/((\d{1,128})-[A-Za-z0-9_-]{1,512})\/?$/.exec(u.pathname);
  if (m) return {jobId:m[2],slug:m[1]};
  const id = u.searchParams.get("jobId");
  if (u.pathname === "/jobs/search" && u.searchParams.getAll("jobId").length === 1 && validId(id)) return { jobId: id };
  throw new CliError("BAD_ID", "Use a job ID or Vertices URL with a numeric ID prefix");
}
export function isoDate(v: unknown): string | null {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/.test(v)) return null;
  const ms=Date.parse(v);
  if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0,19)!==v.slice(0,19)) return null;
  return v;
}
export function project(value: unknown, detail = false) {
  const j = obj(value), c = j.company && typeof j.company === "object" && !Array.isArray(j.company) ? obj(j.company) : {};
  if (!validId(j.jobId) || !clean(j.title)) throw new CliError("INVALID_RESPONSE","Missing job ID or title");
  const locations = Array.isArray(j.locations) ? j.locations.map(clean).filter((x):x is string=>x!==null).slice(0,50) : [];
  const slug = typeof j.slug === "string" && /^[A-Za-z0-9_-]{1,640}$/.test(j.slug) ? j.slug : null;
  const numericPrefix = slug ? /^(\d+)(?:-|$)/.exec(slug)?.[1] : undefined;
  const canonical = slug && (numericPrefix === undefined || numericPrefix === j.jobId)
    ? "https://www.verticeshq.com/job/view/" + slug : null;
  // Only emit a URL that agrees with both the canonical slug and its job identity.
  const url = canonical && j.url===canonical ? canonical : null;
  const published_at=isoDate(j.publishedAt), updated_at=isoDate(j.updatedAt);
  return {
    id:j.jobId,title:clean(j.title)!,company:clean(c.name),location:locations.join(", ")||null,
    date:published_at?.slice(0,10)??null,date_label:null,url,
    published_at,updated_at,expires_at:isoDate(j.expiresAt),
    company_id:validId(c.id)?c.id:null,locations,
    workplace:clean(j.workplaceType),employment_type:clean(j.employmentType),experience:clean(j.experience),
    ...(detail?{description:null}:{}),
  };
}
export type Job = ReturnType<typeof project>;
export type Fetcher = typeof fetch;
export const API_BASE = "https://api.verticeshq.com";
export function apiConfig(env: Record<string, string | undefined> = process.env) {
  if (env.VERTICES_ENVIRONMENT !== undefined && env.VERTICES_ENVIRONMENT !== "production")
    throw new CliError("BAD_CONFIGURATION", "Only anonymous production is supported");
  // Fail closed on obsolete configuration rather than silently sending a request
  // to production from a shell configured for a removed mode. Never send or log their values.
  for (const key of ["VERTICES_AGENT_PREVIEW_TOKEN", "VERTICES_ENABLE_EXPERIMENTAL", "VERTICES_APPROVED_DETAIL_PREVIEW"])
    if (Object.prototype.hasOwnProperty.call(env, key) && env[key] !== undefined)
      throw new CliError("BAD_CONFIGURATION", "Remove obsolete access settings; this CLI uses anonymous production only");
  return {environment: "production" as const, baseUrl: API_BASE};
}
export type ContentMode = false | "public";

const PREFIX="/v1/agents";
export async function request(path: string, body: Obj | undefined, fetcher: Fetcher = fetch, sleep = (ms: number) => new Promise<void>(r => setTimeout(r,ms)), attemptTimeoutMs = 15000): Promise<Obj> {
  // Only the seven dedicated routes, no arbitrary hosts, legacy fallback or redirects.
  if (!/^\/v1\/agents\/(?:jobs\/(?:search|batch|[A-Za-z0-9_%:-]+(?:\/similar)?)|search-filters|(?:companies|locations)\/search\?[^#]*)$/.test(path) || !path.startsWith(PREFIX+"/"))
    throw new CliError("BAD_ARGUMENT","Unsupported API route");
  // Validate once per operation; every attempt uses the same fixed public host.
  const config = apiConfig();
  for(let attempt=0;attempt<3;attempt++){
    // The same attempt deadline covers response headers and the entire body.
    const signal = AbortSignal.timeout(attemptTimeoutMs);
    let response: Response;
    try {
      response=await fetcher(config.baseUrl+path,{
        method:body===undefined?"GET":"POST",
        headers:{accept:"application/json","user-agent":"Mozilla/5.0 (compatible; vertices-search-cli/0.3)",...(body===undefined?{}:{"content-type":"application/json"})},
        ...(body===undefined?{}:{body:JSON.stringify(body)}),credentials:"omit",redirect:"error",signal
      });
    } catch {
      if (signal.aborted) throw new CliError("TIMEOUT","Vertices request timed out");
      throw new CliError("NETWORK_ERROR","Could not reach Vertices; redirects are not followed");
    }
    if(response.status===429 || response.status>=500){
      const retry=response.headers.get("retry-after"),seconds=retry===null?NaN:Number(retry);
      const wait=Number.isFinite(seconds)&&seconds>=0?seconds*1000:retry?Date.parse(retry)-Date.now():NaN;
      if(attempt===2||(Number.isFinite(wait)&&wait>10000)){
        await response.body?.cancel();
        throw new CliError(response.status===429?"RATE_LIMITED":"UPSTREAM_UNAVAILABLE","Service unavailable or rate limited; try later",
          Number.isFinite(wait) ? Math.max(0, Math.ceil(wait / 1000)) : undefined);
      }
      await response.body?.cancel();
      await sleep(Math.max(Number.isFinite(wait)?wait:0,250*2**attempt+Math.random()*150));
      continue;
    }
    if(response.status!==200){
      await response.body?.cancel();
      if(response.status===403) throw new CliError("SOURCE_ELIGIBILITY_UNVERIFIED","Agent catalogue access is not approved");
      if(response.status===404) throw new CliError("NOT_FOUND","Agent route or job unavailable");
      if(response.status===400) throw new CliError("BAD_ARGUMENT","API rejected request parameters");
      throw new CliError("HTTP_ERROR","Unexpected HTTP status "+response.status);
    }
    try {
      const reader=response.body?.getReader();
      if(!reader)throw new Error("empty");
      const decoder=new TextDecoder("utf-8",{fatal:true});let raw="",size=0;
      try{
        while(true){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.byteLength;
          if(size>1_000_000){await reader.cancel();throw new Error("too large");}
          raw+=decoder.decode(chunk.value,{stream:true});}
        raw+=decoder.decode();
      }finally{reader.releaseLock();}
      const envelope=obj(JSON.parse(raw));
      if(envelope.code!==200)throw new Error("mismatch");
      return obj(envelope.data);
    }catch{
      if (signal.aborted) throw new CliError("TIMEOUT","Vertices response timed out");
      throw new CliError("INVALID_RESPONSE","Unrecognized Vertices response");
    }
  }
  throw new CliError("UPSTREAM_UNAVAILABLE","Service unavailable");
}
