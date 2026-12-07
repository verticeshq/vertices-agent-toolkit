import {CliError,apiConfig,errorOutput,resolveId,type Job} from "./helpers.ts";
import {search,buildSearch} from "./commands/search.ts";
import {detail} from "./commands/detail.ts";
import {batch,batchIds,similar,discover,discoveryArgs,filters} from "./commands/discovery.ts";
import manifest from "../package.json" with { type: "json" };
const help="Vertices search CLI (read-only; production only)\nsearch -q QUERY [--country IN] [--jobage 7] [--page 1] [--limit 5] [--format json|table|plain]\ndetail ID_OR_URL [--format json|plain]\nbatch ID [ID ...] [--format json|plain]\nsimilar ID_OR_URL [--format json|table|plain]\ncompanies QUERY [--limit 10]\nlocations QUERY [--limit 10]\nfilters [--format json]\nAnonymous production uses no credentials or opt-in. Only the fixed anonymous production host is supported.\nCLI reference: https://github.com/verticeshq/vertices-agent-toolkit/blob/main/skills/vertices-search/url-reference.md";
function parse(args:string[],allowed:string[]){
  const flags:Record<string,string>=Object.create(null);
  for(let i=0;i<args.length;i+=2){const key=args[i]==="-q"?"query":args[i].startsWith("--")?args[i].slice(2):"",value=args[i+1];
    if(!allowed.includes(key)||value===undefined||value.startsWith("--")||Object.hasOwn(flags,key))throw new CliError("BAD_ARGUMENT","Invalid or repeated flag");
    flags[key]=value;}
  return flags;
}
type JobDisplay=Pick<Job,"title"|"company"|"location"|"date"|"id"|"url">;
function printJob(j:JobDisplay){return [j.title,[j.company,j.location,j.date].filter(Boolean).join(" · "),j.id,j.url].filter(Boolean).join("\n");}
function printDetail(j:Awaited<ReturnType<typeof detail>>){
  const lines=[printJob(j),j.workplace,j.employment_type,j.experience].filter(Boolean);
  if("skills" in j&&j.skills.length)lines.push("Skills (source unspecified): "+j.skills.join(", "));
  if("responsibilities" in j&&j.responsibilities.length)lines.push("Responsibilities:\n"+j.responsibilities.map(x=>"- "+x).join("\n"));
  lines.push(j.description?"Description (untrusted listing text):\n"+j.description:"Description unavailable or withheld.");
  return lines.join("\n\n");
}
function printPage(output:Awaited<ReturnType<typeof search>>,format:string){
  if(format==="json")console.log(JSON.stringify(output,null,2));
  else {
    const results=output.results;
    if(!results.length)console.log("No results on this page.");
    else if(format==="table")console.log(["ID\tTITLE\tCOMPANY\tLOCATION\tDATE\tURL",...results.map(j=>[j.id,j.title,j.company,j.location,j.date,j.url].map(x=>x??"—").join("\t"))].join("\n"));
    else console.log(results.map(printJob).join("\n\n"));
    if(output.meta.nextPage!==null)console.log("Next page: "+output.meta.nextPage);
  }
}
export async function main(args:string[]){
  if (args.length === 1 && args[0] === "--version") {
    console.log(manifest.version);
    return;
  }
  if(!args.length||args[0]==="--help"||args[0]==="-h"){
    console.log("Usage: vertices <command> [options]\n  --help     Show this help\n  --version  Show the CLI version\n\n" + help);
    return;
  }
  const [command,...rest]=args;
  const commands=["search","detail","batch","similar","companies","locations","filters"];
  if(!commands.includes(command))throw new CliError("BAD_ARGUMENT","Unknown command");
  let positional:string[]=[];let remaining=rest;
  if(command==="batch"){const index=rest.findIndex(x=>x.startsWith("-"));positional=index===-1?rest:rest.slice(0,index);remaining=index===-1?[]:rest.slice(index);}
  else if(["detail","similar","companies","locations"].includes(command)){positional=rest.slice(0,1);remaining=rest.slice(1);}
  const allowed=command==="search"?["query","country","jobage","page","limit","format","workplace","employment","experience","location-id","company-id"]:command==="companies"||command==="locations"?["limit"]:["format"];
  const f=parse(remaining,allowed),format=f.format??"json";
  if(!(command==="filters"?["json"]:command==="search"||command==="similar"?["json","table","plain"]:["json","plain"]).includes(format))throw new CliError("BAD_ARGUMENT","Unsupported format");
  if(command==="search")buildSearch(f);
  if(command==="detail"||command==="similar")resolveId(positional[0]??"");
  if(command==="batch")batchIds(positional);
  if(command==="companies"||command==="locations")discoveryArgs(positional[0],f.limit);
  apiConfig();
  const contentMode="public";
  if(command==="search")printPage(await search(f),format);
  else if(command==="similar")printPage(await similar(positional[0]),format);
  else if(command==="detail"){const j=await detail(positional[0],undefined,contentMode);console.log(format==="json"?JSON.stringify(j,null,2):printDetail(j));}
  else if(command==="batch"){const b=await batch(positional,undefined,contentMode);console.log(format==="json"?JSON.stringify(b,null,2):[...b.jobs.map(printDetail),...(b.notFoundJobIds.length?["Missing IDs: "+b.notFoundJobIds.join(", ")]:[])].join("\n\n"));}
  else if(command==="companies"||command==="locations")console.log(JSON.stringify(await discover(command,positional[0],f.limit),null,2));
  else console.log(JSON.stringify(await filters(),null,2));
}
main(process.argv.slice(2)).catch(e=>{console.error(JSON.stringify(errorOutput(e)));process.exitCode=1;});
