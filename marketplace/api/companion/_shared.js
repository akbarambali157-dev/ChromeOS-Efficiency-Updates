'use strict';
const crypto = require('node:crypto');
function send(res,status,body){
 res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');res.setHeader('Access-Control-Allow-Headers','Authorization,Content-Type');res.end(JSON.stringify(body));
}
function cors(req,res){res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');res.setHeader('Access-Control-Allow-Headers','Authorization,Content-Type');res.setHeader('Cache-Control','no-store');if(req.method==='OPTIONS'){res.statusCode=204;res.end();return true;}return false;}
function config(){const url=process.env.UPSTASH_REDIS_REST_URL,token=process.env.UPSTASH_REDIS_REST_TOKEN;if(!url||!token)return null;return{url:url.replace(/\/+$/,''),token};}
async function redis(command){
 const cfg=config();if(!cfg)throw Object.assign(new Error('Companion relay storage is not configured.'),{code:'relay_backend_not_configured'});
 const response=await fetch(cfg.url,{method:'POST',headers:{Authorization:'Bearer '+cfg.token,'Content-Type':'application/json'},body:JSON.stringify(command)});
 const body=await response.json().catch(()=>null);
 if(!response.ok||!body||body.error)throw Object.assign(new Error('Companion relay storage request failed.'),{code:'relay_storage_error'});
 return body.result;
}
function hashSecret(secret){return crypto.createHash('sha256').update(String(secret)).digest();}
function sameSecret(secret,hashHex){
 if(typeof hashHex!=='string'||!/^[a-f0-9]{64}$/i.test(hashHex))return false;
 return crypto.timingSafeEqual(hashSecret(secret),Buffer.from(hashHex,'hex'));
}
async function readSession(sid,secret,role){
 if(!/^[a-f0-9]{32}$/.test(String(sid||'')))return null;
 const raw=await redis(['GET','launcher:companion:session:'+sid]);
 if(!raw)return null;
 let data;try{data=JSON.parse(raw);}catch(ignore){return null;}
 if(!data||data.expiresAt<Date.now())return null;
 if(role==='desktop'&&!sameSecret(secret,data.desktopSecretHash))return null;
 if(role==='phone'&&!sameSecret(secret,data.phoneSecretHash))return null;
 if(role!=='desktop'&&role!=='phone')return null;
 return data;
}
function bearer(req){
 const value=String(req.headers.authorization||'');
 const m=value.match(/^Bearer ([A-Za-z0-9_-]{32,100})$/);return m?m[1]:'';
}
async function readBody(req,maxBytes){
 return new Promise((resolve,reject)=>{
  let raw='',bytes=0;
  req.on('data',chunk=>{bytes+=chunk.length;if(bytes>maxBytes){reject(Object.assign(new Error('Request body is too large.'),{code:'body_too_large'}));req.destroy();return;}raw+=chunk.toString('utf8');});
  req.on('end',()=>{try{resolve(raw?JSON.parse(raw):{});}catch(e){reject(Object.assign(new Error('Invalid JSON request body.'),{code:'invalid_json'}));}});
  req.on('error',reject);
 });
}
function apiError(res,error){
 const code=error&&error.code;
 const status=code==='relay_backend_not_configured'?503:code==='body_too_large'?413:code==='invalid_json'?400:500;
 send(res,status,{ok:false,error:code||'companion_service_error',message:status===503?'Phone companion relay is not configured on this deployment.':status===413?'Request exceeds the size limit.':status===400?'Request body must be valid JSON.':'The companion service could not complete this request.'});
}
module.exports={crypto,send,cors,redis,hashSecret,readSession,bearer,readBody,apiError};
