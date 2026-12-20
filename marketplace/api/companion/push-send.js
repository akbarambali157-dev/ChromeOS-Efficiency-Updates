'use strict';
const webPush=require('web-push');
const {send,cors,redis,readSession,bearer,readBody,apiError}=require('./_shared');
module.exports=async function(req,res){
 if(cors(req,res))return;
 if(req.method!=='POST')return send(res,405,{ok:false,error:'method_not_allowed'});
 try{
  const body=req.body&&typeof req.body==='object'?req.body:await readBody(req,3000);
  const sid=String(body.sid||''),secret=bearer(req);
  if(!sid||!secret)return send(res,401,{ok:false,error:'unauthorized'});
  const session=await readSession(sid,secret,'desktop');
  if(!session)return send(res,404,{ok:false,error:'pairing_session_expired'});
  const subscriptionRaw=await redis(['GET','launcher:companion:push:'+sid]);
  if(!subscriptionRaw)return send(res,404,{ok:false,error:'phone_not_subscribed',message:'The phone has not enabled push notifications for this pairing.'});
  if(!process.env.VAPID_PUBLIC_KEY||!process.env.VAPID_PRIVATE_KEY||!process.env.VAPID_SUBJECT)
    return send(res,503,{ok:false,error:'push_not_configured',message:'Phone push notifications are not configured on this deployment.'});
  const rateKey='launcher:companion:push-rate:'+sid+':'+Math.floor(Date.now()/60000);
  const hits=Number(await redis(['INCR',rateKey]))||0;if(hits===1)await redis(['EXPIRE',rateKey,120]);
  if(hits>30)return send(res,429,{ok:false,error:'rate_limited'});
  let subscription;try{subscription=JSON.parse(subscriptionRaw);}catch(ignore){subscription=null;}
  if(!subscription)return send(res,500,{ok:false,error:'invalid_saved_subscription'});
  webPush.setVapidDetails(String(process.env.VAPID_SUBJECT),String(process.env.VAPID_PUBLIC_KEY),String(process.env.VAPID_PRIVATE_KEY));
  const title=String(body.title||'Claude task finished').replace(/\s+/g,' ').trim().slice(0,100);
  const message=String(body.message||'Your laptop AI workspace has finished a task.').replace(/\s+/g,' ').trim().slice(0,220);
  const payload=JSON.stringify({title:title||'Claude task finished',body:message||'Your laptop AI workspace has finished a task.',url:'/companion/'});
  try{
   await webPush.sendNotification(subscription,payload,{TTL:3600,urgency:'high'});
  }catch(error){
   const status=Number(error&&error.statusCode)||0;
   if(status===404||status===410){await redis(['DEL','launcher:companion:push:'+sid]);return send(res,410,{ok:false,error:'subscription_expired',message:'The phone push subscription expired. Enable notifications again on the phone.'});}
   return send(res,502,{ok:false,error:'push_provider_error',message:'The phone push service did not accept the notification.'});
  }
  return send(res,200,{ok:true,sent:true});
 }catch(error){apiError(res,error);}
};
