const QWEN_ENDPOINT = 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions';

export async function callQwen(messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>, options: { json?: boolean } = {}) {
  const apiKey = process.env.QWEN_API_KEY || process.env.DASHSCOPE_API_KEY;
  if (!apiKey) {
    const error = new Error('Qwen no está configurado. Agrega QWEN_API_KEY en Vercel → Settings → Environment Variables.');
    (error as any).status = 503;
    throw error;
  }

  const response = await fetch(QWEN_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: process.env.QWEN_MODEL || 'qwen-plus',
      messages,
      temperature: 0.2,
      max_tokens: 1800,
      ...(options.json ? { response_format: { type: 'json_object' } } : {}),
    }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error('[QWEN API]', response.status, payload?.message || payload?.error?.message || 'Provider error');
    const error = new Error(response.status === 429
      ? 'Qwen alcanzó temporalmente su límite de solicitudes. Intenta de nuevo en unos momentos.'
      : 'No fue posible conectar con Qwen. Revisa la clave y el estado del servicio.');
    (error as any).status = response.status;
    throw error;
  }

  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    const error = new Error('Qwen no devolvió una respuesta válida.');
    (error as any).status = 502;
    throw error;
  }
  return content.trim();
}
