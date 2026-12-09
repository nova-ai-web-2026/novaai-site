import assert from "node:assert/strict";
import {spawn} from "node:child_process";import {setTimeout as sleep} from "node:timers/promises";
const real=process.env.NOVA_REAL_TEST==="1",url=process.env.NOVA_TEST_URL||"http://127.0.0.1:31987/",port=9229;let server,browser,ws;const errors=[],requests=[];
if(!process.env.NOVA_TEST_URL)server=spawn(process.execPath,["server.mjs"],{env:{...process.env,PORT:"31987",NOVA_LIVE_ENABLED:"false"},stdio:"ignore"});
async function until(fn,timeout=15000){const end=Date.now()+timeout;let last;while(Date.now()<end){try{const x=await fn();if(x)return x}catch(e){last=e}await sleep(250)}throw Error("Timeout "+(last?.message||""))}
try{
 const h=await until(async()=>{const r=await fetch(url);return r.ok&&await r.text()});assert.ok(h.includes('content="1.2.0"'));
 browser=spawn(process.env.CHROME||"google-chrome",["--headless","--no-sandbox","--disable-dev-shm-usage","--remote-debugging-port="+port,"--remote-debugging-address=127.0.0.1","--user-data-dir=/tmp/nova-12-"+Date.now(),"--window-size=1280,800","about:blank"],{stdio:"ignore"});
 const page=await until(async()=>{const r=await fetch("http://127.0.0.1:"+port+"/json");return (await r.json()).find(p=>p.type==="page")});
 ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{ws.addEventListener("open",resolve,{once:true});ws.addEventListener("error",reject,{once:true})});let id=0;const pending=new Map();ws.addEventListener("message",e=>{const r=JSON.parse(e.data);if(r.method==="Runtime.exceptionThrown")errors.push(r.params.exceptionDetails.text);if(r.method==="Network.requestWillBeSent")requests.push(r.params.request.url);if(pending.has(r.id)){const f=pending.get(r.id);pending.delete(r.id);r.error?f.reject(Error(r.error.message)):f.resolve(r.result)}});
 const cdp=(method,params={})=>new Promise((resolve,reject)=>{const i=++id;pending.set(i,{resolve,reject});ws.send(JSON.stringify({id:i,method,params}))});
 const ev=async expression=>{const r=await cdp("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 const click=async id=>ev('document.getElementById('+JSON.stringify(id)+').click();true');const select=async(id,v)=>ev('document.getElementById('+JSON.stringify(id)+').value='+JSON.stringify(v)+';document.getElementById('+JSON.stringify(id)+').dispatchEvent(new Event("change"));true');
 const send=async text=>ev('document.getElementById("prompt").value='+JSON.stringify(text)+';document.getElementById("prompt").dispatchEvent(new Event("input"));document.getElementById("send").click();true');
 await cdp("Runtime.enable");await cdp("Page.enable");await cdp("Network.enable");await cdp("Page.navigate",{url});
 await until(()=>ev('document.getElementById("healthText")?.textContent==="نموذج غير محمّل" && !document.getElementById("send").hidden'));
 assert.equal(await ev("document.title"),"NOVA AI 1.2");assert.equal(await ev('document.querySelector("#send").disabled'),true);
 await send("احسب (12+8)*3");await until(()=>ev('document.querySelector(".msg.assistant .body")?.textContent==="الناتج: 60"'));
 await click("new");await send("عدد الكلمات: one two three");await until(()=>ev('document.querySelector(".msg.assistant .body")?.textContent.includes("عدد الكلمات: 3")'));
 await click("theme");assert.ok(await ev('document.body.classList.contains("dark")'));await click("settings");assert.ok(await ev('document.querySelector("#prefs").open'));await click("closePrefs");
 await cdp("Emulation.setDeviceMetricsOverride",{width:360,height:780,deviceScaleFactor:1,mobile:true});await click("menu");assert.ok(await ev('document.body.classList.contains("drawer-open")'));await click("close");assert.ok(await ev('!document.body.classList.contains("drawer-open")'));assert.ok(await ev('document.documentElement.scrollWidth<=innerWidth'));
 await click("new");await send("Reply in English with a friendly greeting.");await until(()=>ev('document.querySelector("#downloadConsent").open'));assert.equal(requests.filter(u=>u.includes("huggingface.co/")).length,0);await click("cancelDownload");assert.ok(await ev('!document.querySelector("#downloadConsent").open'));assert.equal(await ev('document.querySelectorAll(".msg.assistant").length'),0);
 await click("new");
 if(real){
 await click("settings");await select("profile","fast");await select("localDevice","cpu");await click("loadModel");await click("approveDownload");
 await until(async()=>{const s=await ev('document.querySelector("#healthText")?.textContent');if(s==="محلي جاهز")return true;const t=await ev('document.querySelector("#modelStatus")?.textContent');if(t?.startsWith("فشل")||t?.startsWith("تعذر"))throw Error(t);return false},300000);
 await select("mode","fast");await send("Reply in English: what is the opposite of hot? Answer with one word.");await until(()=>ev('document.querySelector(".msg.assistant .body")?.textContent'),150000);
 let answer=await ev('document.querySelector(".msg.assistant .body").textContent');assert.ok(/cold/i.test(answer),"Unexpected answer: "+answer);assert.ok(await ev('document.querySelector(".assistant-label").textContent.includes("Qwen2.5")'));console.log("REAL LOCAL QWEN ENGLISH:",answer.slice(0,200));
 await click("new");await send("قل مرحبا بالعربية في جملة قصيرة.");await until(()=>ev('document.querySelector(".msg.assistant .body")?.textContent'),150000);answer=await ev('document.querySelector(".msg.assistant .body").textContent');assert.ok(/[\u0600-\u06ff]/.test(answer),"Expected Arabic answer");console.log("REAL LOCAL QWEN ARABIC:",answer.slice(0,200));
 assert.ok(!requests.some(u=>u.includes("ai-gateway.vercel.sh")));
 }
 assert.deepEqual(errors,[]);console.log("PASS browser "+(real?"real Qwen inference and ":"")+"mobile controls, arithmetic, text, settings, consent, no fabricated reply");
}finally{ws?.close();browser?.kill();server?.kill()}
