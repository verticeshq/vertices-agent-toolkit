import {CliError, project, request, validId, type Fetcher, type Obj} from "../helpers.ts";
export function integer(v:string|undefined,fallback:number,max:number){
  if(v===undefined)return fallback;
  if(!/^\d+$/.test(v)||Number(v)<1||Number(v)>max)throw new CliError("BAD_ARGUMENT","Expected integer 1–"+max);
  return Number(v);
}
export function buildSearch(f:Record<string,string>):{body:Obj,page:number,limit:number}{
  const country=f.country?.toUpperCase();
  if(country!==undefined&&!/^[A-Z]{2}$/.test(country))throw new CliError("BAD_ARGUMENT","Use a two-letter ISO --country code");
  const page=integer(f.page,1,75),limit=integer(f.limit,10,10);
  const body:Obj={...(country===undefined?{}:{countryCode:country}),offset:(page-1)*10};
  if(f.query!==undefined){if(!f.query.trim()||f.query.length>200)throw new CliError("BAD_ARGUMENT","Query must be 1–200 characters");body.query=f.query.trim();}
  if(f.jobage!==undefined)body.updatedWithinDays=integer(f.jobage,7,60);
  for(const [flag,target,values] of [["workplace","workplaceType",["remote","hybrid","onsite"]],["employment","employmentType",["full_time","part_time","contract","internship"]]] as const){
    if(f[flag]!==undefined){if(!(values as readonly string[]).includes(f[flag]))throw new CliError("BAD_ARGUMENT","Unsupported --"+flag);body[target]=f[flag];}
  }
  if(f.experience!==undefined){if(!/^\d{1,2}-\d{1,2}$/.test(f.experience))throw new CliError("BAD_ARGUMENT","Use MIN-MAX experience");const [min,max]=f.experience.split("-").map(Number);if(min>=max)throw new CliError("BAD_ARGUMENT","Experience min must be below max");body.experience=f.experience;}
  for(const [flag,target] of [["location-id","locationId"],["company-id","companyId"]]){
    if(f[flag]!==undefined){if(!validId(f[flag]))throw new CliError("BAD_ARGUMENT","Invalid --"+flag);body[target]=f[flag];}
  }
  return {body,page,limit};
}
export function pageOutput(data:Obj,offset:number,limit=10,similar=false){
  if(!Array.isArray(data.jobs)||data.jobs.length>10||data.offset!==offset||data.pageSize!==10||
     !(data.nextOffset===null||(!similar&&offset<740&&data.nextOffset===offset+10)))
    throw new CliError("INVALID_RESPONSE","Unexpected agent pagination");
  const seen=new Set<string>(),results=data.jobs.map(j=>project(j)).filter(j=>!seen.has(j.id)&&!!seen.add(j.id)).slice(0,limit);
  const nextOffset=data.nextOffset as number|null;
  return {meta:{count:results.length,page:offset/10+1,pageSize:10,offset,nextOffset,nextPage:nextOffset===null?null:nextOffset/10+1},results};
}
export async function search(f:Record<string,string>,fetcher?:Fetcher){
  const {body,limit}=buildSearch(f);
  return pageOutput(await request("/v1/agents/jobs/search",body,fetcher),Number(body.offset),limit);
}
