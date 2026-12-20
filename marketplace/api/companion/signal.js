'use strict';
const {crypto,send,cors,redis,readSession,bearer,readBody,apiError}=require('./_shared');
module.exports=async function(req,res){
 if(cors(req,res))return;
 try{
  const body=req.method==='GET'?{}:(req.body&&typeof req.body==='object'?req.body:await readBody(req,20000));
  const sid=String((req.method==='GET'?req.query.sid:body.sid)||req.query.sid||'');
  const from=String((req.method==='GET'?req.query.from:body.from)||'');
  const secret=bearer(req);
  if(!sid||!secret||['desktop','phone'].indexOf(from)<0)return send(res,401,{ok:false,error:'unauthorized'});
  const session=await readSession(sid,secret,from);
  if(!session)return send(res,404,{ok:false,error:'session_not_found_or_expired'});
  if(session.pairExpiresAt&&session.pairExpiresAt<Date.now()&&!session.pairedAt)return send(res,404,{ok:false,error:'pairing_link_expired'});
  const rateKey='launcher:companion:rate:'+sid+':'+(req.method==='GET'?'read':'write')+':'+from+':'+Math.floor(Date.now()/60000);
  const hits=Number(await redis(['INCR',rateKey]))||0;
  if(hits===1)await redis(['EXPIRE',rateKey,120]);
  if(hits>(req.method==='GET'?90:90))return send(res,429,{ok:false,error:'rate_limited'});
  const listKey='launcher:companion:signals:'+sid;
  if(req.method==='GET'){
   const result=await redis(['LRANGE',listKey,'-80','-1']);
   const events=(Array.isArray(result)?result:[]).map(function(x){try{return JSON.parse(x);}catch(ignore){return null;}}).filter(Boolean);
   return send(res,200,{ok:true,events:events,expiresAt:session.expiresAt});
  }
  if(req.method!=='POST')return send(res,405,{ok:false,error:'method_not_allowed'});
  const type=body.type,payload=body.payload;
  if(['desktop','phone'].indexOf(from)<0||['offer','answer','ice'].indexOf(type)<0||!payload||typeof payload!=='object')return send(res,400,{ok:false,error:'invalid_signal'});
  const encoded=JSON.stringify(payload);
  const limit=type==='ice'?5000:15000;
  if(encoded.length>limit)return send(res,413,{ok:false,error:'signal_too_large'});
  const event={id:crypto.randomBytes(10).toString('hex'),from:from,type:type,payload:payload,createdAt:Date.now()};
  await redis(['RPUSH',listKey,JSON.stringify(event)]);
  await redis(['LTRIM',listKey,'-100','-1']);
  await redis(['EXPIRE',listKey,3600]);
  if(from==='phone'&&type==='answer'&&!session.pairedAt){
   session.pairedAt=Date.now();
   const ttl=Math.max(60,Math.ceil((session.expiresAt-Date.now())/1000));
   await redis(['SET','launcher:companion:session:'+sid,JSON.stringify(session),'EX',ttl]);
  }
  return send(res,202,{ok:true,accepted:true,eventId:event.id});
 }catch(error){apiError(res,error);}
};
