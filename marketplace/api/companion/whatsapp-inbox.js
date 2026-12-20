'use strict';
const {send,cors,redis}=require('./_shared');
const crypto=require('node:crypto');
function safeEqual(a,b){
 if(typeof a!=='string'||typeof b!=='string'||!a||!b)return false;
 const x=crypto.createHash('sha256').update(a).digest(),y=crypto.createHash('sha256').update(b).digest();
 return crypto.timingSafeEqual(x,y);
}
module.exports=async function(req,res){
 if(cors(req,res))return;
 if(req.method!=='GET')return send(res,405,{ok:false,error:'method_not_allowed'});
 const expected=String(process.env.WHATSAPP_TRIGGER_SECRET||''),provided=String(req.headers.authorization||'').replace(/^Bearer\s+/i,'');
 if(!safeEqual(provided,expected))return send(res,401,{ok:false,error:'unauthorized'});
 try{
  const limit=Math.min(100,Math.max(1,Number(req.query&&req.query.limit)||50));
  const result=await redis(['LRANGE','launcher:whatsapp:inbox','0',String(limit-1)]);
  const messages=(Array.isArray(result)?result:[]).map(function(value){try{return JSON.parse(value);}catch(ignore){return null;}}).filter(Boolean);
  return send(res,200,{ok:true,messages:messages});
 }catch(error){return send(res,503,{ok:false,error:'inbox_unavailable',message:'WhatsApp inbox is temporarily unavailable.'});}
};
