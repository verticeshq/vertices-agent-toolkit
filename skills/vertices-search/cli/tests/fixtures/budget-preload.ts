// Synthetic daily-budget failure, intercepted without network access.
globalThis.fetch=async()=>Response.json({code:429,error:"UNTRUSTED_RESPONSE"},{status:429,headers:{"retry-after":"43200"}});
