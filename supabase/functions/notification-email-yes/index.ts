// Records a candidate's YES from the personal link in a matched / not-matched email (page: email-yes.html).
// The page asks the candidate to press a button before calling this, so mail scanners that only open links
// cannot record a YES for them. Shows up on the HR Console "YES replies" page like a WhatsApp YES.
import { validYesToken } from '../_shared/email-yes.mjs';

const env=(key:string)=>Deno.env.get(key)||'';
const secret=()=>env('EMAIL_YES_SECRET')||env('NOTIFICATION_WORKER_SECRET');
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
async function rest(path:string,method='GET',body?:unknown) {
  const service=env('SUPABASE_SERVICE_ROLE_KEY');
  const r=await fetch(`${env('SUPABASE_URL')}/rest/v1/${path}`,{method,headers:{apikey:service,Authorization:`Bearer ${service}`,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
  if(!r.ok) throw new Error(`Database operation failed (${r.status})`);
  return method==='GET'?await r.json():null;
}

Deno.serve(async request=>{
  if(request.method!=='POST') return json({error:'Method not allowed'},405);
  let a='',t='';
  try { const b=await request.json(); a=String(b?.a||''); t=String(b?.t||''); } catch { return json({error:'Bad request'},400); }
  if(!await validYesToken(secret(),a,t)) return json({error:'This link is not valid. Please use the link from your email.'},403);
  try {
    const [app]=await rest(`job_applications?id=eq.${a}&select=name,wa_reply_at`);
    if(!app) return json({error:'We could not find your application.'},404);
    // Keep the first reply time if they press more than once; the thank-you is shown either way.
    if(!app.wa_reply_at) await rest(`job_applications?id=eq.${a}`,'PATCH',{wa_reply_at:new Date().toISOString(),wa_reply:'Yes (email)'});
    return json({ok:true,first:String(app.name||'').trim().split(/\s+/)[0]||''});
  } catch(error) { console.error(String(error)); return json({error:'Something went wrong. Please try again.'},500); }
});
