import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {setTimeout as sleep} from "node:timers/promises";
const port=31987,base="http://127.0.0.1:"+port;
const proc=spawn(process.execPath,["server.mjs"],{env:{...process.env,PORT:String(port),NOVA_LIVE_ENABLED:"false"},stdio:"ignore"});
let browser;
async function eventually(fn){for(let i=0;i<100;i++){try{const x=await fn();if(x)return x}catch{}await sleep(100)}throw Error("Timed out")}
try{
 await eventually(async()=> (await fetch(base+"/api/chat")).ok);
 const h=await (await fetch(base+"/api/chat")).json();assert.equal(h.live,false);assert.equal(h.signedIn,false);
 const denied=await fetch(base+"/api/chat",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"chat",mode:"max",messages:[{role:"user",content:"test"}]})});assert.equal(denied.status,503);
 const forbidden=await fetch(base+"/api/chat",{method:"POST",headers:{"content-type":"application/json",origin:"https://example.com"},body:'{"action":"chat"}'});assert.equal(forbidden.status,403);
 for(const p of ["/","/app.js","/style.css","/manifest.webmanifest","/sw.js","/icon.svg"])assert.equal((await fetch(base+p)).status,200);
 console.log("HTTP health, protected inference, cross-origin rejection and all assets: PASS");
 browser=spawn(process.env.CHROME||"google-chrome",["--headless","--no-sandbox","--disable-dev-shm-usage","--remote-debugging-port=9229","--remote-debugging-address=127.0.0.1","--user-data-dir=/tmp/nova-browser-ci-"+Date.now(),"--window-size=1280,800",base],{stdio:"ignore"});
 const page=await eventually(async()=>{const r=await fetch("http://127.0.0.1:9229/json");return (await r.json()).find(p=>p.type==="page"&&p.url.startsWith(base))});
 const ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{ws.addEventListener("open",resolve,{once:true});ws.addEventListener("error",reject,{once:true})});let id=0;const pending=new Map();ws.addEventListener("message",e=>{const r=JSON.parse(e.data);if(pending.has(r.id)){const f=pending.get(r.id);pending.delete(r.id);r.error?f.reject(Error(r.error.message)):f.resolve(r.result)}});
 const cdp=(method,params={})=>new Promise((resolve,reject)=>{const i=++id;pending.set(i,{resolve,reject});ws.send(JSON.stringify({id:i,method,params}))});
 const ev=async expression=>{const r=await cdp("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 await eventually(()=>ev('document.getElementById("health")?.textContent.includes("offline")'));
 await ev('document.querySelector("#mode").value="max";document.querySelector("#mode").dispatchEvent(new Event("change"));document.querySelector("#prompt").value="Browser smoke test";document.querySelector("#composer").requestSubmit();true');
 await eventually(()=>ev('document.querySelector(".msg.assistant")?.textContent.includes("demonstration")'));
 assert.equal(await ev('document.querySelectorAll(".msg").length'),2);
 assert.equal(await ev('document.querySelector("#effort").textContent'),"3 candidates + review");
 await ev('document.querySelector("#new").click();true');
 assert.equal(await ev('document.querySelector(".welcome h1").textContent'),"What can I help with?");
 await ev('document.querySelector("#search").value="Browser smoke";document.querySelector("#search").dispatchEvent(new Event("input"));document.querySelector("#history button").click();true');
 assert.equal(await ev('document.querySelectorAll(".msg").length'),2);
 await ev('document.querySelector("#theme").click();true');assert.equal(await ev('document.body.classList.contains("dark")'),true);
 await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await ev('document.querySelector("#menu").click();true');assert.equal(await ev('document.body.classList.contains("sidebar-open")'),true);
 await ev('document.querySelector("#close").click();true');assert.equal(await ev('document.body.classList.contains("sidebar-open")'),false);
 ws.close();console.log("Browser: chat demo, reasoning selector, new chat, search, history, theme, mobile navigation: PASS");
}finally{browser?.kill();proc.kill()}
