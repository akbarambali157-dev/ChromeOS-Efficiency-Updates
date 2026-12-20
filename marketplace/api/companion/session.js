'use strict';
const {crypto,send,cors,redis,hashSecret,apiError}=require('./_shared');
module.exports=async function(req,res){
 if(cors(req,res))return;
 if(req.method!=='POST')return send(res,405,{ok:false,error:'method_not_allowed'});
 try{
  const sid=crypto.randomBytes(16).toString('hex'),secret=crypto.randomBytes(32).toString('base64url'),ttl=3600;
  const data={secretHash:hashSecret(secret).toString('hex'),createdAt:Date.now(),expiresAt:Date.now()+ttl*1000};
  const result=await redis(['SET','launcher:companion:session:'+sid,JSON.stringify(data),'EX',ttl,'NX']);
  if(result!=='OK')throw new Error('Could not reserve a unique companion session.');
  const base=String(process.env.COMPANION_PUBLIC_BASE_URL||'https://chromeos-efficiency-marketplace.vercel.app').replace(/\/+$/,'');
  const pairUrl=base+'/companion/#sid='+encodeURIComponent(sid)+'&secret='+encodeURIComponent(secret);
  send(res,201,{ok:true,sid:sid,secret:secret,pairUrl:pairUrl,expiresAt:data.expiresAt,expiresInSeconds:ttl,transport:'WebRTC data channel; signalling relay only'});
 }catch(error){apiError(res,error);}
};
