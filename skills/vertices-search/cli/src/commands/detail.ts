import {CliError,project,request,resolveId,obj,type ContentMode,type Fetcher} from "../helpers.ts";
import {prepareDetailContent} from "../content.ts";
export function projectDetail(raw:unknown,contentMode:ContentMode="public"){
  const result=project(raw,true);
  if (!contentMode) return result;
  return {...result,...prepareDetailContent(raw),content_scope:contentMode};
}
export async function detail(id:string,fetcher?:Fetcher,contentMode:ContentMode="public"){
  const ref=resolveId(id);
  const raw=obj((await request("/v1/agents/jobs/"+encodeURIComponent(ref.jobId),undefined,fetcher)).job);
  if(raw.jobId!==ref.jobId||(ref.slug&&raw.slug!==ref.slug))throw new CliError("INVALID_RESPONSE","Job identifier mismatch");
  return projectDetail(raw,contentMode);
}
