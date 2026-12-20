'use strict';
const crypto=require('node:crypto');
const {send,cors,redis,apiError}=require('./_shared');
function rawBody(req){
 if(req.rawBody)return Promise.resolve(Buffer.isBuffer(req.rawBody)?req.rawBody:Buffer.from(String(req.rawBody)));
 return new Promise((resolve,reject)=>{
  const chunks=[];let size=0;
  req.on('data',chunk=>{size+=chunk.length;if(size>2*1024*1024){reject(Object.assign(new Error('Webhook body too large.'),{code:'body_too_large'}));req.destroy();return;}chunks.push(chunk);});
  req.on('end',()=>resolve(Buffer.concat(chunks)));
  req.on('error',reject);
 });
}
function equalHex(a,b){
 if(typeof a!=='string'||typeof b!=='string'||!/^[a-f0-9]{64}$/i.test(a)||!/^[a-f0-9]{64}$/i.test(b))return false;
 return crypto.timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'));
}
function textOf(message){
 if(message.type==='text')return String(message.text&&message.text.body||'').slice(0,4000);
 if(message.type==='button')return String(message.button&&message.button.text||'').slice(0,1000);
 if(message.type==='interactive'){
  const interactive=message.interactive||{};
  return String(interactive.button_reply&&interactive.button_reply.title||interactive.list_reply&&interactive.list_reply.title||'').slice(0,1000);
 }
 if(message.type==='image')return String(message.image&&message.image.caption||'[Image message]').slice(0,1000);
 if(message.type==='document')return String(message.document&&message.document.caption||'[Document message]').slice(0,1000);
 return '['+String(message.type||'unsupported')+' message]';
}
function appSecret(){return String(process.env.WHATSAPP_APP_SECRET||'');}
module.exports=async function(req,res){
 if(cors(req,res))return;
 if(req.method==='GET'){
  const q=req.query||{},mode=String(q['hub.mode']||q['hub[mode]']||''),token=String(q['hub.verify_token']||q['hub[verify_token]']||''),challenge=String(q['hub.challenge']||q['hub[challenge]']||'');
  const expected=String(process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN||'');
  if(mode==='subscribe'&&expected&&token===expected&&challenge){
   res.statusCode=200;res.setHeader('Content-Type','text/plain; charset=utf-8');res.setHeader('Cache-Control','no-store');return res.end(challenge);
  }
  return send(res,403,{ok:false,error:'webhook_verification_failed'});
 }
 if(req.method!=='POST')return send(res,405,{ok:false,error:'method_not_allowed'});
 try{
  const secret=appSecret();if(!secret)return send(res,503,{ok:false,error:'webhook_not_configured',message:'WhatsApp inbound webhooks are not configured.'});
  const raw=await rawBody(req),header=String(req.headers['x-hub-signature-256']||'');
  const match=header.match(/^sha256=([a-f0-9]{64})$/i);
  if(!match)return send(res,401,{ok:false,error:'invalid_signature'});
  const calculated=crypto.createHmac('sha256',secret).update(raw).digest('hex');
  if(!equalHex(match[1],calculated))return send(res,401,{ok:false,error:'invalid_signature'});
  let payload;try{payload=JSON.parse(raw.toString('utf8'));}catch(ignore){return send(res,400,{ok:false,error:'invalid_json'});}
  if(payload.object!=='whatsapp_business_account')return send(res,200,{ok:true,ignored:true});
  const phoneId=String(process.env.WHATSAPP_PHONE_NUMBER_ID||'');
  const entries=Array.isArray(payload.entry)?payload.entry:[];
  let stored=0;
  for(const entry of entries){
   for(const change of (Array.isArray(entry.changes)?entry.changes:[])){
    const value=change&&change.value||{},metadata=value.metadata||{};
    if(phoneId&&String(metadata.phone_number_id||'')!==phoneId)continue;
    const contacts=Array.isArray(value.contacts)?value.contacts:[];
    const names=Object.create(null);contacts.forEach(c=>{if(c&&c.wa_id)names[String(c.wa_id)]=String(c.profile&&c.profile.name||'').slice(0,80);});
    for(const message of (Array.isArray(value.messages)?value.messages:[])){
     const from=String(message&&message.from||'');
     if(!/^[0-9]{8,20}$/.test(from))continue;
     const stamp=Number(message.timestamp)||Math.floor(Date.now()/1000);
     const record={id:String(message.id||crypto.randomBytes(8).toString('hex')).slice(0,160),from:from,name:names[from]||'',timestamp:stamp,type:String(message.type||'unknown').slice(0,30),text:textOf(message),receivedAt:Date.now()};
     await redis(['LPUSH','launcher:whatsapp:inbox',JSON.stringify(record)]);
     await redis(['LTRIM','launcher:whatsapp:inbox','0','99']);
     await redis(['EXPIRE','launcher:whatsapp:inbox',60*60*24*7]);
     const senderKey=crypto.createHash('sha256').update(from).digest('hex');
     await redis(['SET','launcher:whatsapp:last-inbound:'+senderKey,String(stamp),'EX',60*60*24*30]);
     stored++;
    }
   }
  }
  return send(res,200,{ok:true,accepted:true,stored:stored});
 }catch(error){apiError(res,error);}
};
module.exports.config={api:{bodyParser:false}};
