'use strict';
const crypto=require('node:crypto');
const {send,cors,redis}=require('./_shared');
function safeEqual(a,b){
 if(typeof a!=='string'||typeof b!=='string'||!a||!b)return false;
 const left=crypto.createHash('sha256').update(a).digest(),right=crypto.createHash('sha256').update(b).digest();
 return crypto.timingSafeEqual(left,right);
}
function body(req){
 if(req.body&&typeof req.body==='object')return Promise.resolve(req.body);
 return new Promise((resolve,reject)=>{
  let raw='',size=0;
  req.on('data',chunk=>{size+=chunk.length;if(size>5000){reject(new Error('Request too large.'));req.destroy();return;}raw+=chunk.toString('utf8');});
  req.on('end',()=>{try{resolve(JSON.parse(raw||'{}'));}catch(ignore){reject(new Error('Invalid request.'));}});
  req.on('error',reject);
 });
}
module.exports=async function(req,res){
 if(cors(req,res))return;
 if(req.method!=='POST')return send(res,405,{ok:false,error:'method_not_allowed'});
 const expected=process.env.WHATSAPP_TRIGGER_SECRET||'',provided=String(req.headers.authorization||'').replace(/^Bearer\s+/i,'');
 if(!safeEqual(provided,expected))return send(res,401,{ok:false,error:'unauthorized',message:'WhatsApp alert authorization failed.'});
 const token=process.env.WHATSAPP_ACCESS_TOKEN||'',phoneId=process.env.WHATSAPP_PHONE_NUMBER_ID||'',recipient=process.env.WHATSAPP_RECIPIENT||'',template=process.env.WHATSAPP_TEMPLATE_NAME||'',language=process.env.WHATSAPP_TEMPLATE_LANGUAGE||'en_US',version=process.env.WHATSAPP_GRAPH_API_VERSION||'';
 if(!token||!phoneId||!recipient||!template||!version||process.env.WHATSAPP_RECIPIENT_OPTED_IN!=='true')
  return send(res,503,{ok:false,error:'whatsapp_not_configured',message:'WhatsApp Business alerts are not fully configured or recipient opt-in is not confirmed.'});
 if(!/^[0-9]{6,30}$/.test(phoneId)||!/^[0-9]{8,20}$/.test(recipient)||!/^[a-z0-9_]{1,100}$/.test(template)||!/^v[0-9]{2,3}\.[0-9]+$/.test(version))
  return send(res,503,{ok:false,error:'whatsapp_config_invalid',message:'WhatsApp Business environment settings are invalid.'});
 try{
  const record=await body(req),message=String(record.message||'').replace(/\s+/g,' ').trim().slice(0,300);
  if(!message)return send(res,400,{ok:false,error:'message_required'});
  const rateKey='launcher:whatsapp:minute:'+Math.floor(Date.now()/60000);
  const count=Number(await redis(['INCR',rateKey]))||0;if(count===1)await redis(['EXPIRE',rateKey,120]);
  if(count>10)return send(res,429,{ok:false,error:'rate_limited',message:'Too many WhatsApp alerts. Try again later.'});
  const response=await fetch('https://graph.facebook.com/'+version+'/'+phoneId+'/messages',{
   method:'POST',
   headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
   body:JSON.stringify({
    messaging_product:'whatsapp',recipient_type:'individual',to:recipient,type:'template',
    template:{name:template,language:{code:language},components:[{type:'body',parameters:[{type:'text',text:message}]}]}
   })
  });
  const data=await response.json().catch(()=>({}));
  if(!response.ok)return send(res,502,{ok:false,error:'whatsapp_provider_rejected',message:'WhatsApp Business did not accept the alert ('+response.status+').',providerCode:data&&data.error&&data.error.code||null});
  return send(res,200,{ok:true,accepted:true,messageId:data&&data.messages&&data.messages[0]&&data.messages[0].id||null});
 }catch(error){
  const msg=String(error&&error.message||'');
  return send(res,msg==='Request too large.'?413:msg==='Invalid request.'?400:503,{ok:false,error:'whatsapp_service_error',message:'WhatsApp alert could not be sent. Check relay storage and server configuration.'});
 }
};
