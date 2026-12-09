import {orchestrate,gatewayCall} from "../lib/fusion.mjs";
if(process.env.NOVA_RUN_PAID_BENCHMARK!=="yes"){console.error("Paid calls disabled. Set NOVA_RUN_PAID_BENCHMARK=yes only with an approved budget.");process.exit(1)}
const cases=[
["Compute 17*23. Return only the integer.", "391"],
["How many subsets of size 3 does an 8-element set have? Return only the integer.", "56"],
["Find the smallest positive integer n with 7n ≡ 1 mod 19. Return only the integer.","11"],
["How many trailing zeroes does 100! have? Return only the integer.","24"],
["The roots of x^2-7x+12=0 are a and b. Compute a^3+b^3. Return only the integer.","91"],
["Compute the sum of the first 20 positive odd integers. Return only the integer.","400"]
];
for(const mode of ["glm","sol","astra","deep","max"]){let correct=0,complete=0,totalMs=0,totalTokens=0;for(const [p,expected] of cases){const r=await orchestrate(p,mode,gatewayCall);complete+=Number(r.status==="complete");correct+=Number(r.status==="complete"&&r.answer?.trim()===expected);totalMs+=r.elapsedMs;totalTokens+=r.stages.reduce((s,x)=>s+(x.usage?.total||0),0)}console.log(JSON.stringify({mode,correct,complete,total:cases.length,totalMs,totalTokens,warning:"Tiny arithmetic smoke suite; not evidence of general superiority."}))}
