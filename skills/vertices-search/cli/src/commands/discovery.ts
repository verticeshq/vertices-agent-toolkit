import {CliError,clean,obj,request,resolveId,validId,type ContentMode,type Fetcher} from "../helpers.ts";
import {projectDetail} from "./detail.ts";
import {integer,pageOutput} from "./search.ts";

export function batchIds(values:string[]){
  if(!values.length||values.length>10||!values.every(validId)||new Set(values).size!==values.length)
    throw new CliError("BAD_ARGUMENT","Batch requires 1–10 unique job IDs");
  return values;
}
export async function batch(values:string[],fetcher?:Fetcher,contentMode:ContentMode="public"){
  const ids=batchIds(values);
  const data=await request("/v1/agents/jobs/batch",{jobIds:ids},fetcher);
  if(!Array.isArray(data.jobs)||!Array.isArray(data.notFoundJobIds))throw new CliError("INVALID_RESPONSE","Invalid batch");
  const jobs=data.jobs.map(j=>projectDetail(j,contentMode));
  const all=[...jobs.map(j=>j.id),...data.notFoundJobIds];
  if(all.length!==ids.length||new Set(all).size!==ids.length||all.some(id=>!validId(id)||!ids.includes(id)))
    throw new CliError("INVALID_RESPONSE","Batch ID mismatch");
  const byId=new Map(jobs.map(j=>[j.id,j]));
  return {jobs:ids.flatMap(id=>byId.has(id)?[byId.get(id)!]:[]),notFoundJobIds:ids.filter(id=>!byId.has(id))};
}
export async function similar(value:string,fetcher?:Fetcher){
  const {jobId}=resolveId(value);
  return pageOutput(await request("/v1/agents/jobs/"+encodeURIComponent(jobId)+"/similar",undefined,fetcher),0,10,true);
}
export function discoveryArgs(query:string,limit?:string){
  if(!query?.trim()||query.length>200)throw new CliError("BAD_ARGUMENT","Discovery query must be 1–200 characters");
  return {query:query.trim(),limit:integer(limit,10,10)};
}
export async function discover(kind:"companies"|"locations",query:string,limit?:string,fetcher?:Fetcher){
  const args=discoveryArgs(query,limit);
  const data=await request("/v1/agents/"+kind+"/search?"+new URLSearchParams({query:args.query,limit:String(args.limit)}),undefined,fetcher);
  const rows=data[kind];
  if(!Array.isArray(rows)||rows.length>args.limit)throw new CliError("INVALID_RESPONSE","Invalid discovery results");
  return {[kind]:rows.map(value=>{
    const row=obj(value);
    if(!validId(row.id)||!clean(row.name))throw new CliError("INVALID_RESPONSE","Invalid discovery row");
    if(kind==="locations"&&!/^(gn:\d+|pc:[A-Z]{2}:[0-9A-Z-]+|rg:[a-z]+)$/.test(row.id))throw new CliError("INVALID_RESPONSE","Invalid location ID");
    return {id:row.id,name:clean(row.name),...(kind==="companies"?{domain:clean(row.domain)}:{countryCode:clean(row.countryCode),level:clean(row.level)})};
  })};
}
function exactSet(value:unknown,expected:string[]){
  if(!Array.isArray(value)||value.length!==expected.length||new Set(value).size!==expected.length||value.some(x=>!expected.includes(x)))throw new CliError("INVALID_RESPONSE","Unexpected filter values");
  return value as string[];
}
export async function filters(fetcher?:Fetcher){
  const d=await request("/v1/agents/search-filters",undefined,fetcher);
  const u=obj(d.updatedWithinDays),e=obj(d.experience),p=obj(d.pagination),countries=d.countryCodes;
  if(u.min!==1||u.max!==60||u.field!=="dates.updated"||u.unit!=="rolling_24_hours"||u.boundaries!=="exclusive"||
    e.format!=="min-max"||e.example!=="2-5"||e.min!==0||e.max!==99||e.minLessThanMax!==true||
    p.pageSize!==10||p.offsetMin!==0||p.offsetMax!==740||p.offsetStep!==10||
    !Array.isArray(countries)||countries.length<1||countries.length>249||new Set(countries).size!==countries.length||countries.some(x=>typeof x!=="string"||!/^[A-Z]{2}$/.test(x)))
    throw new CliError("INVALID_RESPONSE","Unexpected filter contract");
  return {countryCodes:countries,workplaceTypes:exactSet(d.workplaceTypes,["remote","hybrid","onsite"]),employmentTypes:exactSet(d.employmentTypes,["full_time","part_time","contract","internship"]),
    updatedWithinDays:{min:1,max:60,field:"dates.updated",unit:"rolling_24_hours",boundaries:"exclusive"},
    experience:{format:"min-max",example:"2-5",min:0,max:99,minLessThanMax:true},
    pagination:{pageSize:10,offsetMin:0,offsetMax:740,offsetStep:10}};
}
