import { test } from "node:test";
import assert from "node:assert/strict";
import {buildSearch,search} from "../src/commands/search.ts";
import {detail} from "../src/commands/detail.ts";
import {batch,similar,discover,filters} from "../src/commands/discovery.ts";
import {API_BASE,project,request,resolveId,type Fetcher} from "../src/helpers.ts";
const mock=(data:unknown,code=200)=>Response.json({code,data},{status:code});
const job={jobId:"123",slug:"123-fixture-engineer",title:"Example Java Engineer",company:{id:"fixture-company",name:"Example employer"},locations:["Example city"],publishedAt:"2026-11-25T12:00:00Z",updatedAt:"2026-11-26T01:00:00.123Z",workplaceType:"On-site",employmentType:"Full-time",experience:"2 - 5 yrs",url:"https://www.verticeshq.com/job/view/123-fixture-engineer",provider:"private",description:"Build Java services",skills:["Java"],responsibilities:["Build services"]};
const page=(jobs:unknown[],offset=0,nextOffset:number|null=null)=>({jobs,offset,pageSize:10,nextOffset});
test("maps readable filters without legacy or candidate fields",()=>{
  assert.deepEqual(buildSearch({country:"in",query:"Java",jobage:"5",page:"2",limit:"5",workplace:"remote",employment:"internship",experience:"0-2","company-id":"co1","location-id":"gn:123"}),{body:{countryCode:"IN",query:"Java",offset:10,updatedWithinDays:5,workplaceType:"remote",employmentType:"internship",experience:"0-2",companyId:"co1",locationId:"gn:123"},page:2,limit:5});
});
test("rejects invalid country, unsupported age, pagination, and reversed experience",()=>{
  for(const f of ([{country:"India"},{country:"IN",jobage:"61"},{country:"IN",page:"76"},{country:"IN",limit:"11"},{country:"IN",experience:"5-2"}] as Record<string,string>[]))assert.throws(()=>buildSearch(f));
});
test("omitted country searches globally and explicit country is preserved",async()=>{
  for(const country of [undefined,"IN","US"]){
    const flags:Record<string,string>={query:"Java"};
    if(country!==undefined)flags.country=country;
    await search(flags,async(u,init)=>{
      assert.equal(u,API_BASE+"/v1/agents/jobs/search");
      assert.deepEqual(JSON.parse(String(init?.body)),{query:"Java",offset:0,...(country?{countryCode:country}:{})});
      return mock(page([]));
    });
  }
});
test("short page retains continuation and emits only projected fields",async()=>{
  const fetcher:Fetcher=async(u,init)=>{
    assert.equal(u,API_BASE+"/v1/agents/jobs/search");assert.equal(init?.method,"POST");
    assert.deepEqual(JSON.parse(String(init?.body)),{countryCode:"IN",offset:0});
    return mock(page([job,job],0,10));
  };
  const r=await search({country:"IN"},fetcher);
  assert.equal(r.meta.count,1);assert.equal(r.meta.nextPage,2);
  assert.equal(r.results[0].date,"2026-11-25");assert.equal(r.results[0].updated_at,job.updatedAt);
  assert.equal(r.results[0].url,job.url);assert.equal("provider" in r.results[0],false);
  assert.equal("description" in r.results[0],false);
  const empty=await search({country:"IN",page:"2"},async()=>mock(page([],10,20)));
  assert.equal(empty.meta.nextOffset,20);assert.equal(empty.meta.count,0);
  await assert.rejects(search({country:"IN"},async()=>mock(page([],0,20))),{code:"INVALID_RESPONSE"});
});
test("GET detail checks numeric URL identity and returns public content",async()=>{
  const fetcher:Fetcher=async(u,init)=>{assert.equal(u,API_BASE+"/v1/agents/jobs/123");assert.equal(init?.method,"GET");assert.equal(init?.body,undefined);return mock({job});};
  assert.equal((await detail(job.url,fetcher)).description,"Build Java services");
  assert.deepEqual(resolveId(job.url),{jobId:"123",slug:job.slug});
  assert.throws(()=>resolveId("https://other.example/job/view/123-engineer"));
  assert.throws(()=>resolveId("https://www.verticeshq.com/job/view/fixture-engineer"));
  assert.throws(()=>resolveId("https://www.verticeshq.com/jobs/search?jobId=one&jobId=two"));
  await assert.rejects(detail("other-id",async()=>mock({job})),{code:"INVALID_RESPONSE"});
  assert.equal((await detail("123",async()=>mock({job}),"public")).description,"Build Java services");
});
test("missing fields, invalid timestamps and untrusted links are not invented",()=>{
  const j=project({jobId:"123",title:"Example",publishedAt:"2026-02-30T00:00:00Z",url:"https://evil.example"});
  assert.equal(j.date,null);assert.equal(j.workplace,null);assert.equal(j.url,null);
  assert.equal(project({...job,company:{name:"A\u200bB"}}).company,"A B");
  assert.throws(()=>project({...job,title:"<span hidden>bad</span>"}));
});
test("batch validates requested identity partition and preserves order",async()=>{
  const r=await batch(["123","456"],async(u,init)=>{assert.equal(u,API_BASE+"/v1/agents/jobs/batch");assert.deepEqual(JSON.parse(String(init?.body)),{jobIds:["123","456"]});return mock({jobs:[job],notFoundJobIds:["456"]});});
  assert.deepEqual(r.notFoundJobIds,["456"]);assert.equal(r.jobs[0].description,"Build Java services");
  await assert.rejects(batch(["123","123"],async()=>{throw Error("no network")}),{code:"BAD_ARGUMENT"});
  await assert.rejects(batch(["123"],async()=>mock({jobs:[job],notFoundJobIds:["123"]})),{code:"INVALID_RESPONSE"});
});
test("similar and discovery use dedicated GET routes and validate response",async()=>{
  assert.equal((await similar("123",async(u,init)=>{assert.equal(u,API_BASE+"/v1/agents/jobs/123/similar");assert.equal(init?.method,"GET");return mock(page([job]));})).meta.count,1);
  assert.deepEqual(await discover("companies","Citi & Co","2",async(u,init)=>{assert.equal(u,API_BASE+"/v1/agents/companies/search?query=Citi+%26+Co&limit=2");assert.equal(init?.method,"GET");return mock({companies:[{id:"co1",name:"Example",token:"secret"}]});}),{companies:[{id:"co1",name:"Example",domain:null}]});
  assert.deepEqual(await discover("locations","Pune",undefined,async()=>mock({locations:[{id:"gn:123",name:"Example city",countryCode:"IN",level:"city"}]})),{locations:[{id:"gn:123",name:"Example city",countryCode:"IN",level:"city"}]});
});
test("filters discover advertised countries and enforce verified pagination contract",async()=>{
  const fixture={countryCodes:["IN"],workplaceTypes:["remote","hybrid","onsite"],employmentTypes:["full_time","part_time","contract","internship"],updatedWithinDays:{min:1,max:60,field:"dates.updated",unit:"rolling_24_hours",boundaries:"exclusive"},experience:{format:"min-max",example:"2-5",min:0,max:99,minLessThanMax:true},pagination:{pageSize:10,offsetMin:0,offsetMax:740,offsetStep:10}};
  assert.deepEqual(await filters(async(u,init)=>{assert.equal(u,API_BASE+"/v1/agents/search-filters");assert.equal(init?.method,"GET");return mock(fixture);}),fixture);
  assert.deepEqual((await filters(async()=>mock({...fixture,countryCodes:[]}))).countryCodes,[]);
  await assert.rejects(filters(async()=>mock({...fixture,pagination:{...fixture.pagination,pageSize:25}})),{code:"INVALID_RESPONSE"});
});
test("bounded retries and distinct access, missing and malformed response errors",async()=>{
  let calls=0;
  const f:Fetcher=async()=>++calls===1?new Response(null,{status:429,headers:{"retry-after":"0"}}):mock(page([]));
  assert.deepEqual(await request("/v1/agents/jobs/search",{},f,async()=>{}),page([]));assert.equal(calls,2);
  await assert.rejects(request("/v1/agents/jobs/search",{},async()=>new Response(null,{status:429,headers:{"retry-after":"60"}}),async()=>{}),{code:"RATE_LIMITED"});
  await assert.rejects(search({country:"IN"},async()=>mock({},403)),{code:"SOURCE_ELIGIBILITY_UNVERIFIED"});
  await assert.rejects(detail("123",async()=>mock({},404)),{code:"NOT_FOUND"});
  await assert.rejects(search({country:"IN"},async()=>new Response("bad",{status:200})),{code:"INVALID_RESPONSE"});
  await assert.rejects(request("/v1/jobs/search",{},async()=>{throw Error("no network")}),{code:"BAD_ARGUMENT"});
});
