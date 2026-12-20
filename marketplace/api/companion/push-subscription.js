'use strict';
const {send,cors,redis,readSession,bearer,readBody,apiError}=require('./_shared');
module.exports=async function(req,res){
 if(cors(req,res))return;
 if(req.method!=='POST')return send(res,405,{ok:false,error:'method_not_allowed'});
 try{
  const body=req.body&&typeof req.body==='object'?req.body:await readBody(req,12000);
  const sid=String(body.sid||''),secret=bearer(req);
  if(!sid||!secret)return send(res,401,{ok:false,error:'unauthorized'});
  const session=await readSession(sid,secret,'phone');
  if(!session)return send(res,404,{ok:false,error:'pairing_session_expired'});
  const subscription=body.subscription;
  if(!subscription||typeof subscription!=='object'||!/^https:\/\//i.test(String(subscription.endpoint||''))||
     !subscription.keys||typeof subscription.keys.p256dh!=='string'||typeof subscription.keys.auth!=='string')
    return send(res,400,{ok:false,error:'invalid_subscription'});
  if(JSON.stringify(subscription).length>9000)return send(res,413,{ok:false,error:'subscription_too_large'});
  await redis(['SET','launcher:companion:push:'+sid,JSON.stringify(subscription),'EX',60*60*24*30]);
  return send(res,200,{ok:true,saved:true,expiresAt:Date.now()+60*60*24*30*1000});
 }catch(error){apiError(res,error);}
};
