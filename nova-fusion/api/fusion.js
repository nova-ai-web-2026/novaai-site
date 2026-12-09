import { timingSafeEqual } from "node:crypto";
import { orchestrate, gatewayCall } from "../lib/fusion.mjs";
export const config={maxDuration:60};
function enabled(){return process.env.NOVA_LIVE_ENABLED==="true"&&(process.env.NOVA_ACCESS_TOKEN||"").length>=24&&!!(process.env.AI_GATEWAY_API_KEY||process.env.VERCEL_OIDC_TOKEN)}
function authorized(req){const a=Buffer.from(req.headers.authorization||""), b=Buffer.from("Bearer "+(process.env.NOVA_ACCESS_TOKEN||""));return a.length===b.length&&timingSafeEqual(a,b)}
export default async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 if(req.method==="GET")return res.status(200).json({name:"Nova Fusion 1",live:enabled(),kind:"experimental orchestration",trainedWeights:false});
 if(req.method!=="POST")return res.status(405).json({error:"Method not allowed"});
 if(!enabled())return res.status(503).json({error:"Live inference is disabled. Configure access and an approved gateway budget first."});
 if(!authorized(req))return res.status(401).json({error:"Invalid access code"});
 let body=req.body;
 try{if(typeof body==="string")body=JSON.parse(body)}catch{return res.status(400).json({error:"Invalid JSON"})}
 if(!body||typeof body.prompt!=="string"||body.prompt.length>6000||!body.prompt.trim()||!["fast","deep","max","glm","sol","astra"].includes(body.mode))return res.status(400).json({error:"Invalid question or mode"});
 try {const result=await orchestrate(body.prompt,body.mode,gatewayCall);return res.status(result.answer?200:502).json(result)}
 catch{return res.status(502).json({error:"Inference failed"})}
}
