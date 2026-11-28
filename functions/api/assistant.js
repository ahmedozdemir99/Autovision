export async function onRequestPost({request,env}) {
 const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
 if(!env.GEMINI_API_KEY)return json({error:'Gemini anahtarı eksik'},503);
 if(env.API_ACCESS_ENABLED!=='true')return json({error:'API erişimi henüz etkinleştirilmedi'},503);
 let body;try{body=await request.json()}catch{return json({error:'Geçersiz JSON'},400)}
 const command=typeof body.command==='string'?body.command.trim():'';
 if(!command||command.length>500)return json({error:'Komut 1–500 karakter olmalıdır'},400);
 const model=env.GEMINI_MODEL||'gemini-2.5-flash';
 if(!/^gemini-[a-z0-9.-]+$/.test(model))return json({error:'Geçersiz model'},500);
 try{
 const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},signal:AbortSignal.timeout(20000),body:JSON.stringify({systemInstruction:{parts:[{text:'AutoVision X Türkçe otomotiv asistanısın. Kısa yanıt ver. Araç kontrolü yapma, sensör verisi uydurma, sürüş sırasında video önerme. Yalnızca bilgilendir.'}]},contents:[{parts:[{text:command}]}]})});
 if(!r.ok)return json({error:'Gemini API hatası ('+r.status+')'},502);
 const d=await r.json();return json({model,reply:d.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('')||'Yanıt alınamadı.',action:'NONE'});
 }catch{return json({error:'Gemini bağlantısı başarısız'},502)}
}