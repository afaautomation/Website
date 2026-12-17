// WhatsApp Cloud API webhook. Meta's X-Hub-Signature-256 prevents forged opt-out requests.
import { validSignature, optOutSenders, failedDeliveries, quickReplies, textMessage, thanksForReply } from '../_shared/whatsapp.mjs';

const env=(key:string)=>Deno.env.get(key)||'';
async function db(path:string,body:unknown) {
  const service=env('SUPABASE_SERVICE_ROLE_KEY');
  const r=await fetch(`${env('SUPABASE_URL')}/rest/v1/${path}`,{method:'PATCH',headers:{apikey:service,Authorization:`Bearer ${service}`,'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(!r.ok) throw new Error(`Database operation failed (${r.status})`);
}

async function find(path:string) {
  const service=env('SUPABASE_SERVICE_ROLE_KEY');
  const r=await fetch(`${env('SUPABASE_URL')}/rest/v1/${path}`,{headers:{apikey:service,Authorization:`Bearer ${service}`}});
  if(!r.ok) throw new Error(`Database operation failed (${r.status})`);
  return await r.json();
}

Deno.serve(async request => {
  // One-time subscription check when the webhook URL is saved in the Meta app dashboard.
  if(request.method==='GET') {
    const q=new URL(request.url).searchParams;
    const token=env('WHATSAPP_VERIFY_TOKEN');
    if(token && q.get('hub.mode')==='subscribe' && q.get('hub.verify_token')===token) return new Response(q.get('hub.challenge')||'');
    return new Response('Forbidden',{status:403});
  }
  if(request.method!=='POST') return new Response('Method not allowed',{status:405});
  if(!env('WHATSAPP_APP_SECRET')) return new Response('Not configured',{status:503});
  const raw=await request.text();
  if(!await validSignature(env('WHATSAPP_APP_SECRET'),raw,request.headers.get('x-hub-signature-256')||'')) return new Response('Invalid signature',{status:403});
  let payload:unknown;
  try { payload=JSON.parse(raw); } catch { return new Response('Bad request',{status:400}); }
  try {
    // STOP and similar replies disable WhatsApp for that number. Re-enabling requires website consent.
    for(const phone of optOutSenders(payload)) {
      await db(`notification_preferences?whatsapp_number=eq.${encodeURIComponent(phone)}`,{whatsapp_enabled:false});
    }
    // YES on the matched / not-matched message: mark the application so the team knows who wants a call.
    // The reply carries the id of the message it answers; that id is stored on the queue row (event_key = "<application id>:hr_<event>").
    for(const {from,replyTo,text} of quickReplies(payload)) {
      // A tap on the button names the message it answers. A typed "Yes" does not, so use the latest matched /
      // not-matched message sent to that number.
      let [row]=replyTo ? await find(`notification_queue?provider_id=eq.${encodeURIComponent(replyTo)}&select=event_key`) : [];
      if(!row) [row]=await find(`notification_queue?channel=eq.whatsapp&state=eq.accepted&event_key=like.*:hr_*&delivery-%3E%3Edestination=eq.${encodeURIComponent(from)}&order=created_at.desc&limit=1&select=event_key`);
      const appId=String(row?.event_key||'').split(':')[0];
      if(!/^[0-9a-f-]{36}$/i.test(appId)) continue;
      const [app]=await find(`job_applications?id=eq.${appId}&select=name,wa_reply_at`);
      await db(`job_applications?id=eq.${appId}`,{wa_reply_at:new Date().toISOString(),wa_reply:text});
      // Thank them once, on their first YES. A failed thank-you must not make Meta resend the webhook.
      if(app && !app.wa_reply_at && env('WHATSAPP_PHONE_NUMBER_ID') && env('WHATSAPP_ACCESS_TOKEN')) {
        try {
          await fetch(`https://graph.facebook.com/${env('WHATSAPP_API_VERSION')||'v23.0'}/${env('WHATSAPP_PHONE_NUMBER_ID')}/messages`,{method:'POST',signal:AbortSignal.timeout(10000),headers:{Authorization:`Bearer ${env('WHATSAPP_ACCESS_TOKEN')}`,'Content-Type':'application/json'},body:JSON.stringify(textMessage(from,thanksForReply(app.name)))});
        } catch { /* the reply is already recorded */ }
      }
    }
    // "accepted" only meant Meta took the message; record later delivery failures.
    for(const {id,code} of failedDeliveries(payload)) {
      // OTP codes are not queued, so the log is the only record of their delivery failures.
      console.warn(`WhatsApp delivery failed: Meta code ${code ?? 'unknown'}`);
      await db(`notification_queue?provider_id=eq.${encodeURIComponent(id)}&state=eq.accepted`,{state:'failed',last_error:`WhatsApp delivery failed${code?` (code ${code})`:''}`});
    }
  } catch(error) { console.error(String(error)); return new Response('Try again',{status:500}); }
  return new Response('OK');
});
