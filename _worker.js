// Fit Way — קוד קטן שרץ ב-Cloudflare Pages, רק על הסרטונים (ראו _routes.json). עודכן 08/12: האתר האמיתי עובר ל-Cloudflare.
// Cloudflare מתעלם מבקשות בחתיכות (Range) ומחזיר תמיד את כל הקובץ, ו-Safari באייפון לא מנגן ככה וידאו.
// הקובץ הזה עונה לבקשות כאלה ב-206 עם החתיכה המבוקשת.
// הסרטונים לא עוברים דרך _headers, אז זמן השמירה בדפדפן מוגדר כאן: 30 יום.
const VIDEO_CACHE = 'public, max-age=2592000';
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const range = request.headers.get('Range');
    // תמונות הפתיחה (poster) שבתיקיית הסרטונים: מגישים כמו שהן, רק עם זמן שמירה (_headers לא חל על הקוד הזה)
    if (!url.pathname.endsWith('.mp4')) {
      const r = await env.ASSETS.fetch(request);
      if (!r.ok) return r;
      const h = new Headers(r.headers); h.set('Cache-Control', VIDEO_CACHE);
      return new Response(r.body, { status: r.status, headers: h });
    }
    const full = await env.ASSETS.fetch(new Request(url.toString(), { method: 'GET' }));
    if (!full.ok || !range) {
      const h = new Headers(full.headers); h.set('Accept-Ranges', 'bytes'); if (full.ok) h.set('Cache-Control', VIDEO_CACHE);
      return new Response(request.method === 'HEAD' ? null : full.body, { status: full.status, headers: h });
    }
    const buf = await full.arrayBuffer();
    const size = buf.byteLength;
    const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    let start, end;
    if (!m || (m[1] === '' && m[2] === '')) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    if (m[1] === '') { start = Math.max(0, size - Number(m[2])); end = size - 1; }
    else { start = Number(m[1]); end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1); }
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    return new Response(request.method === 'HEAD' ? null : buf.slice(start, end + 1), {
      status: 206,
      headers: { 'Content-Type': 'video/mp4', 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes', 'Cache-Control': VIDEO_CACHE },
    });
  },
};
