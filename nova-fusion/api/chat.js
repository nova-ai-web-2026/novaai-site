import {createHmac,timingSafeEqual} from "node:crypto";
import {orchestrate,gatewayCall,cleanMessages,plans} from "../lib/fusion.mjs";
const owner=()=>process.env.NOVA_OWNER_PASSWORD||"";
const ready=()=>process.env.NOVA_LIVE_ENABLED==="true"&&process.env.NOVA_GATEWAY_BUDGET_APPROVED==="true"&&owner().length>=24&&!!(process.env.AI_GATEWAY_API_KEY||process.env.VERCEL_OIDC_TOKEN);
const eq=(a,b)=>{const x=Buffer.from(String(a||"")),y=Buffer.from(String(b||""));return x.length===y.length&&timingSafeEqual(x,y)};
const sign=s=>createHmac("sha256",owner()).update(s).digest("hex");
const authorized=req=>{if(owner().length<24)return false;const s=(req.headers.cookie||"").match(/(?:^|; )nova_session=([^;]+)/)?.[1]||"";const [expiry,mac]=s.split(".");return /^\d+$/.test(expiry)&&Number(expiry)>Date.now()&&eq(mac,sign(expiry))};
const cookie=(v,age)=>"nova_session="+v+"; Path=/; HttpOnly; SameSite=Strict; Max-Age="+age+(process.env.VERCEL?" ; Secure":"");
export function makeHandler(call=gatewayCall){return async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 if(req.method==="GET")return res.status(200).json({live:ready(),signedIn:authorized(req),version:"1.1.0"});
 if(req.method!=="POST")return res.status(405).json({error:"Method not allowed"});
 const origin=req.headers.origin; if(origin){try{const u=new URL(origin);if(u.host!==req.headers.host||!["https:","http:"].includes(u.protocol))throw Error()}catch{return res.status(403).json({error:"Origin rejected"})}}
 if(!String(req.headers["content-type"]||"").startsWith("application/json"))return res.status(415).json({error:"JSON required"});
 let b=req.body;try{if(typeof b==="string")b=JSON.parse(b)}catch{return res.status(400).json({error:"Invalid JSON"})}
 if(!b||typeof b!=="object")return res.status(400).json({error:"Invalid request"});
 if(b.action==="logout"){res.setHeader("Set-Cookie",cookie("",0));return res.status(200).json({ok:true})}
 if(!ready())return res.status(503).json({error:"Live AI is not configured. Preview is available without model calls."});
 if(b.action==="login"){if(typeof b.password!=="string"||b.password.length>256||!eq(b.password,owner()))return res.status(401).json({error:"Incorrect owner password"});const expiry=String(Date.now()+8*3600000);res.setHeader("Set-Cookie",cookie(expiry+"."+sign(expiry),28800));return res.status(200).json({ok:true})}
 if(!authorized(req))return res.status(401).json({error:"Sign in as the owner first"});
 if(b.action!=="chat"||!Object.hasOwn(plans,b.mode))return res.status(400).json({error:"Invalid mode or action"});
 let messages;try{messages=cleanMessages(b.messages)}catch{return res.status(400).json({error:"Conversation too long or invalid"})}
 res.statusCode=200;res.setHeader("Content-Type","application/x-ndjson; charset=utf-8");res.setHeader("X-Accel-Buffering","no");const write=x=>{if(!res.destroyed&&!res.writableEnded)res.write(JSON.stringify(x)+"\n")};
 try{const result=await orchestrate(messages,b.mode,call,event=>write({type:"stage",event}));write({type:"result",result})}catch{write({type:"error",error:"Inference failed. No answer verified."})}finally{res.end()}
}}
export default makeHandler();

