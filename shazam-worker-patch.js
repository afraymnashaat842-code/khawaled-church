/* ============================================================================
   شازام قبطي (المستوى ٢) — مسار POST /shazam لـ Cloudflare Worker
   طريقة الإضافة داخل Worker «khawaled-ai» الحالي بدون تعديل المساعد الذكي:
   1) أضف السطرين التاليين في أول دالة async fetch(request, env, ctx):

      const url = new URL(request.url);
      if (url.pathname === '/shazam') return handleCopticShazam(request, env);

   2) الصق الدالة handleCopticShazam بالأسفل في آخر ملف الـ Worker واضغط Deploy.
   ============================================================================ */

async function handleCopticShazam(request, env) {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json; charset=utf-8',
  };

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ ok: false, error: 'Method not allowed' }), { status: 405, headers: corsHeaders });
  }

  try {
    const apiKey = env.GEMINI_API_KEY || env.API_KEY || env.GOOGLE_API_KEY || '';
    if (!apiKey) {
      return new Response(JSON.stringify({ ok: false, error: 'Missing GEMINI_API_KEY secret' }), { status: 500, headers: corsHeaders });
    }

    const rawBody = await request.text();
    if (!rawBody || rawBody.length > 2600000) {
      return new Response(JSON.stringify({ ok: false, error: 'Payload too large or empty' }), { status: 400, headers: corsHeaders });
    }

    const body = JSON.parse(rawBody);
    const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64.trim() : '';
    const mimeType = typeof body.mimeType === 'string' && body.mimeType ? body.mimeType.split(';')[0] : 'audio/webm';
    const textHint = typeof body.textHint === 'string' ? body.textHint.trim() : '';

    if (!audioBase64 && !textHint) {
      return new Response(JSON.stringify({ ok: false, error: 'No audio or text provided' }), { status: 400, headers: corsHeaders });
    }

    const instruction = [
      'أنت خبير متخصص جداً في الألحان القبطية الأرثوذكسية والتسبحة والمدائح والترانيم المسيحية العربية (ماهر فايز، الحياة الأفضل، بولس ملاك، فيفيان السودانية، فاديا بزي، ليديا شديد، كورالات الكنيسة القبطية، المعلم إبراهيم عياد، إلخ).',
      audioBase64
        ? 'استمع جيداً للمقطع الصوتي المرفق (سواء كان غناءً حياً في اجتماع، أو لحناً قبطياً داخل الكنيسة، أو تسجيلاً بموسيقى) وتعرّف على الترنيمة أو اللحن القبطي أو المديح.'
        : 'تعرّف على الترنيمة المسيحية أو اللحن القبطي أو المديح من الجملة المكتوبة التالية.',
      'أعد الرد بصيغة JSON صافية فقط بدون أي نص خارج الـ JSON وبدون علامات ``` وبنفس المفاتيح التالية بالضبط:',
      '{',
      '  "found": true أو false,',
      '  "title": "الاسم الأشهر للترنيمة أو اللحن بالعربي",',
      '  "copticName": "الاسم القبطي المعرّب إن كان لحناً قبطياً وإلا سلسلة فارغة",',
      '  "type": "ترنيمة" أو "لحن قبطي" أو "مديح" أو "تسبحة",',
      '  "artist": "اسم المرنم أو الكورال الأشهر إن أمكن وإلا سلسلة فارغة",',
      '  "occasion": "المناسبة الطقسية إن كان لحناً (مثل كيهك، البصخة، سنوي، القيامة) وإلا سلسلة فارغة",',
      '  "heardLyrics": "أوضح جملة أو مقطع سمعته من الصوت",',
      '  "youtubeQuery": "أفضل جملة بحث دقيقة لإيجاد هذا اللحن أو الترنيمة على يوتيوب",',
      '  "confidence": "عالية" أو "متوسطة" أو "منخفضة",',
      '  "note": "ملاحظة قصيرة لو الصوت غير واضح"',
      '}',
      'مهم: لا تخترع أسماء غير موجودة. إذا كان الصوت صمتاً أو ضوضاء غير مفهومة اجعل found=false.'
    ].join('\n');

    const parts = [{ text: instruction }];
    if (textHint) {
      parts.push({ text: 'الكلمات أو الوصف الذي كتبه المستخدم: ' + textHint });
    }
    if (audioBase64) {
      parts.push({ inline_data: { mime_type: mimeType, data: audioBase64 } });
    }

    const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];
    let geminiData = null;
    let lastStatus = 500;

    for (const model of models) {
      const gRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts }],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: 'application/json',
            },
          }),
        }
      );
      lastStatus = gRes.status;
      if (gRes.ok) {
        geminiData = await gRes.json();
        break;
      }
    }

    if (!geminiData) {
      return new Response(JSON.stringify({ ok: false, error: 'Gemini API failed (' + lastStatus + ')' }), { status: 502, headers: corsHeaders });
    }

    const rawText = (geminiData.candidates && geminiData.candidates[0] && geminiData.candidates[0].content && geminiData.candidates[0].content.parts || [])
      .map(p => p.text || '')
      .join('\n')
      .trim();

    let parsed = null;
    try {
      const cleaned = rawText.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
      parsed = JSON.parse(cleaned);
    } catch (e) {
      const m = rawText.match(/\{[\s\S]*\}/);
      parsed = m ? JSON.parse(m[0]) : { found: false, note: 'تعذّر قراءة نتيجة التحليل.' };
    }

    // دعم اختياري: لو أضفت YOUTUBE_API_KEY لاحقاً في Secrets سيُرجع أول 3 فيديوهات يوتيوب تلقائياً
    let youtubeVideos = [];
    if (parsed && parsed.found && env.YOUTUBE_API_KEY) {
      try {
        const yq = parsed.youtubeQuery || parsed.title || '';
        if (yq) {
          const ytUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=3&q=${encodeURIComponent(yq)}&key=${encodeURIComponent(env.YOUTUBE_API_KEY)}`;
          const ytRes = await fetch(ytUrl);
          if (ytRes.ok) {
            const ytJson = await ytRes.json();
            youtubeVideos = (ytJson.items || []).map(it => ({
              videoId: it.id && it.id.videoId ? it.id.videoId : '',
              title: it.snippet ? it.snippet.title : '',
              channel: it.snippet ? it.snippet.channelTitle : '',
            })).filter(v => v.videoId);
          }
        }
      } catch (e) {}
    }

    return new Response(JSON.stringify({
      ok: true,
      found: Boolean(parsed && parsed.found),
      title: (parsed && parsed.title) || '',
      copticName: (parsed && parsed.copticName) || '',
      type: (parsed && parsed.type) || '',
      artist: (parsed && parsed.artist) || '',
      occasion: (parsed && parsed.occasion) || '',
      heardLyrics: (parsed && parsed.heardLyrics) || '',
      youtubeQuery: (parsed && parsed.youtubeQuery) || '',
      confidence: (parsed && parsed.confidence) || '',
      note: (parsed && parsed.note) || '',
      youtubeVideos,
    }), { status: 200, headers: corsHeaders });
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: err && err.message ? err.message : 'Internal error' }), { status: 500, headers: corsHeaders });
  }
}
