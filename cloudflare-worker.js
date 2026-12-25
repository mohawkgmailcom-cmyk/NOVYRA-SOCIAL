const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type,Authorization",
  "Cache-Control": "no-store"
};
const json = (status, data) => new Response(JSON.stringify(data), {status, headers:{...cors,"Content-Type":"application/json; charset=utf-8"}});
const enc = s => new TextEncoder().encode(s);
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
async function sign(payload, secret){const key=await crypto.subtle.importKey('raw',enc(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return b64u(await crypto.subtle.sign('HMAC',key,enc(payload)));}
async function validToken(token, secret){try{const [p,s]=token.split('.');if(!p||!s||await sign(p,secret)!==s)return false;const data=JSON.parse(atob(p.replace(/-/g,'+').replace(/_/g,'/')));return data.exp>Date.now()}catch{return false}}
export default {
 async fetch(req,env){
  if(req.method==='OPTIONS')return new Response(null,{headers:cors});
  const url=new URL(req.url);
  if(url.pathname==='/config'&&req.method==='GET'){
   const apiBase=await env.NOVYRA_CONFIG.get('apiBase');
   return apiBase?json(200,{apiBase}):json(503,{error:'لم يتم ضبط رابط السيرفر بعد'});
  }
  if(url.pathname==='/admin/login'&&req.method==='POST'){
   let body;try{body=await req.json()}catch{return json(400,{error:'بيانات غير صحيحة'})}
   if(!env.ADMIN_PASSWORD||!env.SIGNING_SECRET)return json(503,{error:'أكمل إعداد أسرار Worker'});
   const ip=req.headers.get('CF-Connecting-IP')||'unknown';const failKey='login-fail:'+ip;const failures=Number(await env.NOVYRA_CONFIG.get(failKey)||'0');if(failures>=6)return json(429,{error:'محاولات كثيرة، انتظر 15 دقيقة'});if(typeof body.password!=='string'||body.password!==env.ADMIN_PASSWORD){await env.NOVYRA_CONFIG.put(failKey,String(failures+1),{expirationTtl:900});return json(401,{error:'كلمة مرور الإدارة غير صحيحة'});}await env.NOVYRA_CONFIG.delete(failKey);
   const payload=b64u(enc(JSON.stringify({exp:Date.now()+2*60*60*1000})));
   return json(200,{token:payload+'.'+await sign(payload,env.SIGNING_SECRET),apiBase:await env.NOVYRA_CONFIG.get('apiBase')||''});
  }
  if(url.pathname==='/admin/url'&&req.method==='POST'){
   const auth=(req.headers.get('Authorization')||'').replace(/^Bearer /,'');
   if(!await validToken(auth,env.SIGNING_SECRET||''))return json(401,{error:'انتهت جلسة الإدارة، سجّل الدخول مجدداً'});
   let body;try{body=await req.json()}catch{return json(400,{error:'بيانات غير صحيحة'})}
   let parsed;try{parsed=new URL(body.url)}catch{return json(400,{error:'الرابط غير صالح'})}
   if(parsed.protocol!=='https:'||parsed.username||parsed.password||parsed.pathname!=='/'||parsed.search||parsed.hash||!/^([a-z0-9-]+\.)*trycloudflare\.com$/i.test(parsed.hostname))return json(400,{error:'أدخل رابط HTTPS من trycloudflare.com دون مسار'});
   await env.NOVYRA_CONFIG.put('apiBase',parsed.origin);
   return json(200,{ok:true,apiBase:parsed.origin});
  }
  return json(404,{error:'غير موجود'});
 }
};
