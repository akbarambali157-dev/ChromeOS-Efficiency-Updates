'use strict';
const {crypto,send,cors,redis,hashSecret,apiError}=require('./_shared');
module.exports=async function(req,res){
 if(cors(req,res))return;
 if(req.method!=='POST')return send(res,405,{ok:false,error:'method_not_allowed'});
 try{
  const ip=String(req.headers['x-forwarded-for']||'unknown').split(',')[0].trim().slice(0,80),rateKey='launcher:companion:create:'+crypto.createHash('sha256').update(ip).digest('hex')+':'+Math.floor(Date.now()/60000);
  const hits=Number(await redis(['INCR',rateKey]))||0;if(hits===1)await redis(['EXPIRE',rateKey,120]);if(hits>8)return send(res,429,{ok:false,error:'pairing_rate_limited',message:'Too many pairing links were created. Try again later.'});
  const sid=crypto.randomBytes(16).toString('hex'),desktopSecret=crypto.randomBytes(32).toString('base64url'),phoneSecret=crypto.randomBytes(32).toString('base64url'),pairTtl=3600,sessionTtl=30*24*60*60;
  const data={desktopSecretHash:hashSecret(desktopSecret).toString('hex'),phoneSecretHash:hashSecret(phoneSecret).toString('hex'),createdAt:Date.now(),pairExpiresAt:Date.now()+pairTtl*1000,expiresAt:Date.now()+sessionTtl*1000};
  const result=await redis(['SET','launcher:companion:session:'+sid,JSON.stringify(data),'EX',sessionTtl,'NX']);
  if(result!=='OK')throw new Error('Could not reserve a unique companion session.');
  const requestHost=String(req.headers['x-forwarded-host']||req.headers.host||'').split(',')[0].trim().toLowerCase();
  const requestPreview=/^[a-z0-9.-]+\.vercel\.app$/.test(requestHost)?'https://'+requestHost:'https://chromeos-efficiency-marketplace.vercel.app';
  const base=String(process.env.COMPANION_PUBLIC_BASE_URL||requestPreview).replace(/\/+$/,'');
  const pairUrl=base+'/companion/#sid='+encodeURIComponent(sid)+'&secret='+encodeURIComponent(phoneSecret);
  send(res,201,{ok:true,sid:sid,desktopSecret:desktopSecret,pairUrl:pairUrl,expiresAt:data.pairExpiresAt,sessionExpiresAt:data.expiresAt,expiresInSeconds:pairTtl,transport:'WebRTC data channel; signalling relay only'});
 }catch(error){apiError(res,error);}
};
