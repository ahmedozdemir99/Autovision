export async function onRequestGet({request,env}) {
 const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
 const p=new URL(request.url).searchParams,q=(p.get('q')||'').trim(),type=['channel','playlist'].includes(p.get('type'))?p.get('type'):'video';
 if(!q||q.length>120)return json({error:'Geçersiz arama sorgusu'},400);
 if(!env.YOUTUBE_API_KEY)return json({configured:false,error:'API anahtarı eksik'},503);
 if(env.API_ACCESS_ENABLED!=='true')return json({configured:true,error:'API erişimi henüz etkinleştirilmedi'},503);
 const url=new URL('https://www.googleapis.com/youtube/v3/search');
 for(const [k,v] of Object.entries({part:'snippet',maxResults:'12',q,type,relevanceLanguage:'tr',key:env.YOUTUBE_API_KEY}))url.searchParams.set(k,v);
 try {
 const r=await fetch(url,{signal:AbortSignal.timeout(8000)});if(!r.ok)return json({configured:true,error:'YouTube API hatası ('+r.status+')'},r.status);
 const d=await r.json();
 return json({configured:true,items:(d.items||[]).map(i=>({id:i.id?.videoId||i.id?.channelId||i.id?.playlistId||'',kind:type,title:i.snippet?.title||'',channelTitle:i.snippet?.channelTitle||'',publishedAt:i.snippet?.publishedAt||'',thumbnail:i.snippet?.thumbnails?.medium?.url||''}))});
 }catch{return json({configured:true,error:'YouTube bağlantısı başarısız'},502)}
}