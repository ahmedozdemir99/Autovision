export async function onRequestGet({env}) {
 const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
 if(!env.GEMINI_API_KEY)return json({error:'API anahtarı eksik'},503);
 if(env.API_ACCESS_ENABLED!=='true')return json({error:'API erişimi kapalı'},503);
 try{
 const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=100',{headers:{'x-goog-api-key':env.GEMINI_API_KEY},signal:AbortSignal.timeout(10000)});
 if(!r.ok)return json({error:'Google API hatası',upstreamStatus:r.status},502);
 const d=await r.json();
 return json({configuredModel:env.GEMINI_MODEL||'gemini-2.5-flash',models:(d.models||[]).filter(m=>m.supportedGenerationMethods?.includes('generateContent')).map(m=>m.name.replace(/^models\//,'')),hasMore:!!d.nextPageToken});
 }catch{return json({error:'Google bağlantısı başarısız'},502)}
}