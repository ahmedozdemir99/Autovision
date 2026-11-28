export function onRequestGet({env}) {
 return Response.json({status:'ok',environment:'production',runtime:'cloudflare-pages',geminiConfigured:!!env.GEMINI_API_KEY,youtubeConfigured:!!env.YOUTUBE_API_KEY,geminiModel:env.GEMINI_MODEL||'gemini-2.5-flash',youtubeQuotaLimit:Number(env.YOUTUBE_DAILY_QUOTA_LIMIT)||10000},{headers:{'Cache-Control':'no-store'}});
}
