import {test} from "node:test";
import assert from "node:assert/strict";
import {orchestrate} from "../lib/fusion.mjs";
const mock=async ({model})=>({text:"fixture",model,finishReason:"stop"});
for(const [mode,n] of [["fast",1],["deep",3],["max",4],["sol",1],["astra",1]])test(mode,async()=>{const r=await orchestrate("fixture",mode,mock);assert.equal(r.status,"complete");assert.equal(r.stages.length,n)});
test("review fails",async()=>assert.equal((await orchestrate("fixture","max",async x=>{if(x.model==="openai/gpt-6.2-astra")throw Error();return mock(x)})).status,"degraded-no-review"));
test("truncated answer rejected",async()=>assert.equal((await orchestrate("fixture","deep",async()=>({text:"partial",finishReason:"length"}))).answer,null));
test("single survivor",async()=>assert.equal((await orchestrate("fixture","deep",async x=>{if(x.model==="zai/glm-5.4")throw Error();return mock(x)})).status,"degraded-single-model"));
test("invalid mode",async()=>assert.rejects(orchestrate("fixture","bogus",mock)));
