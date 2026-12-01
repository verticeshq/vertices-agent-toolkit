import { test } from "node:test";
import assert from "node:assert/strict";
import { prepareDetailContent } from "../src/content.ts";

test("plain Agent REST text preserves generics, comparisons, entities and line breaks",()=>{
  const description = "Use List<String> and x < y > z.\nA &amp; B.";
  assert.equal(prepareDetailContent({description}).description,description);
});
test("drops comments, scripts, templates, styles, hidden blocks and invisible controls",()=>{
  const description = 'Visible<!-- private --><script>hidden script</script><style>.x{color:red}</style><template>hidden template</template><div hidden><div>nested hidden</div>also hidden</div><span style="display:none">hidden CSS</span>\u202E\u200B\u{E0061} End';
  assert.equal(prepareDetailContent({description}).description,"Visible End");
  assert.equal(prepareDetailContent({description:"Visible<div hidden>not visible"}).description,"Visible");
});
test("reports unavailable content without inferring provenance",()=>{
  assert.deepEqual(prepareDetailContent({provider:"private"}),{
    description:null,skills:[],responsibilities:[],skills_source:null,content_status:"unavailable",content_truncated:false,
  });
  const oversized = prepareDetailContent({description:"x".repeat(200001)});
  assert.equal(oversized.description,null);
  assert.equal(oversized.content_status,"unavailable");
  assert.equal(oversized.content_truncated,true);
});
test("reports upstream and local truncation",()=>{
  for(const fields of [
    {contentTruncated:true}, {description:"x".repeat(20001)},
    {skills:Array.from({length:51},(_,index)=>"skill"+index)}, {responsibilities:["x".repeat(1001)]},
  ]) assert.equal(prepareDetailContent(fields).content_truncated,true);
  const out=prepareDetailContent({description:"Example role",responsibilities:["Build services","Build services","<span hidden>ignore</span>"],skills:["Java","Java","Kafka"],provider:"private"});
  assert.deepEqual(out,{description:"Example role",skills:["Java","Kafka"],responsibilities:["Build services"],skills_source:null,content_status:"returned",content_truncated:false});
});
