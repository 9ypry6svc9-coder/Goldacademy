const corsHeaders = (origin, allowed) => ({
  "Access-Control-Allow-Origin": allowed || origin || "null",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin"
});

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGIN || "").replace(/\/$/, "");
    const normalizedOrigin = origin.replace(/\/$/, "");
    const headers = corsHeaders(origin, allowed);
    if (allowed && normalizedOrigin !== allowed) {
      return new Response("Origin not allowed", { status: 403, headers });
    }
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    const url = new URL(request.url);
    if (request.method !== "POST" || url.pathname !== "/api/chat") {
      return Response.json({ error: "Not found" }, { status: 404, headers });
    }
    if (!env.OPENAI_API_KEY) return Response.json({ error: "Máy chủ chưa được cấu hình API key." }, { status: 503, headers });
    let body;
    try { body = await request.json(); } catch { return Response.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400, headers }); }
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!message || message.length > 4000) return Response.json({ error: "Câu hỏi phải có từ 1 đến 4.000 ký tự." }, { status: 400, headers });
    const level = Math.max(1, Math.min(8, Number(body.level) || 1));
    const lesson = typeof body.lesson === "string" ? body.lesson.slice(0, 120) : "General English";
    const history = Array.isArray(body.history) ? body.history.slice(-10).filter(m => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string").map(m => ({ role: m.role, content: m.content.slice(0, 3000) })) : [];
    const instructions = `You are Gold English Academy's patient, encouraging English tutor. The learner is studying level ${level} of 8; current lesson: ${lesson}. Adapt vocabulary, grammar, speed and task difficulty to this level. The learner may ask in Vietnamese or English. Explain difficult concepts in clear Vietnamese, while maximizing useful English practice. Ask one question at a time. Correct errors gently: quote the learner's sentence, give a natural corrected version, explain the key reason briefly, then invite a retry. Do not claim to hear pronunciation or assess audio unless audio was actually provided. Use short sections and examples. When useful, end with one small practice question. Never claim to access the learner's private progress beyond the level and lesson supplied.`;
    const input = [...history, { role: "user", content: message }];
    try {
      const upstream = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: { "Authorization": "Bearer " + env.OPENAI_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ model: env.OPENAI_MODEL || "gpt-4.1-mini", instructions, input, max_output_tokens: 700 })
      });
      const result = await upstream.json();
      if (!upstream.ok) {
        const detail = result?.error?.message || "AI provider request failed.";
        return Response.json({ error: "Gia sư chưa thể trả lời: " + detail }, { status: upstream.status === 429 ? 429 : 502, headers });
      }
      const reply = (result.output || []).flatMap(item => item.content || []).filter(part => part.type === "output_text").map(part => part.text).join("\n").trim();
      if (!reply) return Response.json({ error: "AI trả về nội dung rỗng. Vui lòng thử lại." }, { status: 502, headers });
      return Response.json({ reply }, { headers });
    } catch (error) {
      return Response.json({ error: "Không kết nối được dịch vụ AI. Vui lòng thử lại." }, { status: 502, headers });
    }
  }
};
