import { messageFor, whatsappParams, failureState } from './messages.mjs';
import { emailDestination } from './email-policy.mjs';
import { emailProvider, gmailConfigured, createGmailSender } from './gmail.mjs';
import { DEFAULT_TEMPLATES, templateMessage, effectiveStatus } from '../_shared/whatsapp.mjs';
import { sameSecret } from '../_shared/secret.mjs';
import { yesUrl } from '../_shared/email-yes.mjs';

const env=(key:string)=>Deno.env.get(key)||'';
const base=env('SUPABASE_URL');
const service=env('SUPABASE_SERVICE_ROLE_KEY');
const sendGmail=createGmailSender(env);
const template=(event:string)=>env('WHATSAPP_TEMPLATE_'+event.toUpperCase())||(DEFAULT_TEMPLATES as Record<string,string>)[event]||'';
async function db(path:string,method='GET',body?:unknown) {
  const r=await fetch(`${base}/rest/v1/${path}`,{method,headers:{apikey:service,Authorization:`Bearer ${service}`,'Content-Type':'application/json',Prefer:'return=representation'},body:body===undefined?undefined:JSON.stringify(body)});
  if(!r.ok) throw new Error(`Database operation failed (${r.status})`);
  return r.status===204?null:await r.json();
}
async function update(id:string, values:unknown) { await db(`notification_queue?id=eq.${id}`,'PATCH',values); }
Deno.serve(async request=>{
  if(request.method!=='POST' || !sameSecret(request.headers.get('x-worker-secret'),env('NOTIFICATION_WORKER_SECRET'))) return new Response('Unauthorized',{status:401});
  if(!env('SITE_URL').startsWith('https://')) return new Response('Configure SITE_URL',{status:503});
  // Links in emails always use the current domain, even if SITE_URL still holds the old kompetenzentech.com address.
  const site=env('SITE_URL').replace(/\/$/,'').replace(/^https:\/\/(www\.)?kompetenzentech\.com$/i,'https://www.kompetenzen.in');
  let processed=0;
  try {
    // TEMPORARILY OFF: new listings are no longer sent to matching candidates automatically, because the match score
    // is being reviewed. HR sends a listing with "Notify matching candidates" in the HR Console (send_job_alert).
    // To turn automatic alerts back on, set the function secret AUTO_JOB_ALERTS=on.
    if((Deno.env.get('AUTO_JOB_ALERTS')||'').toLowerCase()==='on') await db('rpc/queue_job_digests','POST',{});
    // Company applicant summaries (8 am, 2 pm and 7 pm India time). A missing migration must not stop candidate messages.
    try { await db('rpc/queue_employer_digests','POST',{}); } catch(error) { console.error('Employer digests skipped: '+String(error)); }
    // Several lanes drain the queue in parallel (claim_notification uses skip locked, so no message is sent twice).
    const perLane=Math.max(1,parseInt(env('NOTIFICATION_PER_LANE'))||15), lanes=Math.max(1,Math.min(8,parseInt(env('NOTIFICATION_LANES'))||4));
    const lane=async()=>{
    for(let i=0;i<perLane;i++) {
      const [q]=await db('rpc/claim_notification','POST',{}); if(!q) break;
      const provider=q.channel==='email' ? emailProvider(env) : 'whatsapp';
      if(q.channel==='email' && q.delivery && (q.delivery.provider || 'resend')!==provider) {await update(q.id,{state:'review',last_error:'Email provider changed; reconcile previous send before retrying'});continue;}
      if(provider==='resend' && q.attempts>1 && Date.now()-Date.parse(q.first_attempt_at)>23*3600000) {await update(q.id,{state:'review',last_error:'Retry window expired; reconcile with provider'});continue;}
      // Company emails (approval, applicant summary) go to the contact on the company record; they are not opt-in candidate notifications.
      // Temporary pause: set the secret PAUSE_NOT_MATCHED=1 to stop "not eligible" messages (email and WhatsApp). Remove it to resume.
      if(env('PAUSE_NOT_MATCHED')==='1' && q.payload?.event==='not_matched') {await update(q.id,{state:'cancelled',last_error:'Paused: not_matched messages are switched off'});continue;}
      const employerEvent=String(q.payload?.event||'').startsWith('employer_');
      const [p]=employerEvent ? [{email_enabled:true}] : await db(`notification_preferences?user_id=eq.${q.user_id}`);
      if(!p || !p[`${q.channel}_enabled`]) {await update(q.id,{state:'cancelled'});continue;}
      const configured=q.channel==='email' ? (provider==='gmail' ? gmailConfigured(env) : provider==='resend' && env('RESEND_API_KEY') && env('EMAIL_FROM')) : env('WHATSAPP_PHONE_NUMBER_ID') && env('WHATSAPP_ACCESS_TOKEN') && template(q.payload.event);
      if(!configured) {await update(q.id,{state:'pending',attempts:q.attempts-1,first_attempt_at:q.first_attempt_at===q.started_at?null:q.first_attempt_at,available_at:new Date(Date.now()+3600000).toISOString(),last_error:'Provider configuration missing'});continue;}
      let destination=p.whatsapp_number;
      if(q.channel==='email' && employerEvent) destination=q.payload.email||'';
      else if(q.channel==='email') {
        const r=await fetch(`${base}/auth/v1/admin/users/${q.user_id}`,{headers:{apikey:service,Authorization:`Bearer ${service}`}});
        if(!r.ok) throw new Error('Could not load account email');
        const user=await r.json(); destination=emailDestination(user,q.payload.event);
      }
      if(!destination || (q.delivery && q.delivery.destination!==destination)) {await update(q.id,{state:'cancelled',last_error:'Recipient unavailable or changed'});continue;}
      // Email and WhatsApp carry the same full message (name, job, company, status).
      // Matched / not-matched emails get a personal "say YES" link and button (recorded by notification-email-yes).
      const yes=q.channel==='email' ? await yesUrl(site,env('EMAIL_YES_SECRET')||env('NOTIFICATION_WORKER_SECRET'),q.event_key) : '';
      const delivery=q.delivery || {destination,...messageFor(yes?{...q.payload,yes_url:yes}:q.payload,site),...(yes?{cta:{url:yes,label:'Yes, connect with me'}}:{}),...(employerEvent?{brand:'Kompaz Job Portal'}:{}),...(q.channel==='email'?{provider,sender:provider==='gmail'?env('GMAIL_SENDER_EMAIL'):env('EMAIL_FROM')}:{params:whatsappParams(q.payload)})};
      if(provider==='gmail' && delivery.sender!==env('GMAIL_SENDER_EMAIL')) {await update(q.id,{state:'review',last_error:'Gmail sender changed; reconcile previous send before retrying'});continue;}
      if(!q.delivery) await update(q.id,{delivery});
      if(provider==='gmail') {
        const {retrySeconds,...outcome}=await sendGmail(delivery,q.id,q.created_at,q.attempts);
        await update(q.id,{...outcome,...(outcome.state==='pending'?{available_at:new Date(Date.now()+Math.max(retrySeconds||0,Math.min(3600,60*2**q.attempts))*1000).toISOString()}:{})});
        processed++;
        continue;
      }
      let response:Response|undefined;
      try {
        if(q.channel==='email') {
          response=await fetch('https://api.resend.com/emails',{method:'POST',signal:AbortSignal.timeout(15000),headers:{Authorization:`Bearer ${env('RESEND_API_KEY')}`,'Content-Type':'application/json','Idempotency-Key':q.id},body:JSON.stringify({from:env('EMAIL_FROM'),to:[destination],subject:delivery.subject,text:delivery.text})});
        } else {
          const message=templateMessage(destination,template(q.payload.event),env('WHATSAPP_TEMPLATE_LANGUAGE')||'en',delivery.params||[q.payload.title||'',delivery.text]);
          response=await fetch(`https://graph.facebook.com/${env('WHATSAPP_API_VERSION')||'v23.0'}/${env('WHATSAPP_PHONE_NUMBER_ID')}/messages`,{method:'POST',signal:AbortSignal.timeout(15000),headers:{Authorization:`Bearer ${env('WHATSAPP_ACCESS_TOKEN')}`,'Content-Type':'application/json'},body:JSON.stringify(message)});
        }
      } catch { /* A timeout may have been accepted by the provider; classify below. */ }
      if(response?.ok) {
        const result=await response.json();
        await update(q.id,{state:'accepted',provider_id:result.id || result.messages?.[0]?.id,last_error:null});
      } else {
        // Meta returns an error code in the body; only its explicit rate-limit codes are retried.
        const code=response && q.channel==='whatsapp' ? (await response.json().catch(()=>({})))?.error?.code : undefined;
        const status=response ? effectiveStatus(response.status,code) : undefined;
        await update(q.id,{state:failureState(q.channel,status,q.attempts,q.first_attempt_at),last_error:response?`Provider HTTP ${response.status}${code?` (code ${code})`:''}`:'Provider response unknown',available_at:new Date(Date.now()+Math.min(3600,60*2**q.attempts)*1000).toISOString()});
      }
      processed++;
    }
    };
    await Promise.all(Array.from({length:lanes},lane));
    return Response.json({processed});
  } catch(error) { console.error(String(error)); return new Response('Worker failed; inspect notification queue',{status:500}); }
});
