'use strict';
const {send,cors}=require('./_shared');
module.exports=function(req,res){
 if(cors(req,res))return;
 if(req.method!=='GET')return send(res,405,{ok:false,error:'method_not_allowed'});
 const publicKey=String(process.env.VAPID_PUBLIC_KEY||'');
 const ready=!!(publicKey&&process.env.VAPID_PRIVATE_KEY&&process.env.VAPID_SUBJECT);
 return send(res,200,{ok:true,enabled:ready,publicKey:ready?publicKey:'',message:ready?'Phone push notifications are configured.':'Phone push requires VAPID server settings.'});
};
