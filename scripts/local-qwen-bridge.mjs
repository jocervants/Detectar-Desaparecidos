import http from 'node:http';
const PORT = Number(process.env.QWEN_BRIDGE_PORT || 8787);
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://127.0.0.1:11434/api/chat';
const MODEL = process.env.QWEN_LOCAL_MODEL || 'qwen2.5:3b';
const ALLOWED = new Set(['https://sosmx.vercel.app','https://dondeestas-wexicos-9628.vercel.app','https://dondeestas-seven.vercel.app','http://localhost:5173','http://127.0.0.1:5173']);
const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin || '';
  if (ALLOWED.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  }
  if (req.method === 'OPTIONS') { res.writeHead(204).end(); return; }
  if (req.url === '/health' && req.method === 'GET') {
    res.writeHead(200, {'Content-Type':'application/json'});
    res.end(JSON.stringify({ok:true,model:MODEL,engine:'ollama-local'})); return;
  }
  if (req.url !== '/api/chat' || req.method !== 'POST') { res.writeHead(404).end('Not found'); return; }
  if (origin && !ALLOWED.has(origin)) {
    res.writeHead(403, {'Content-Type':'application/json'}); res.end(JSON.stringify({error:'Origen no autorizado.'})); return;
  }
  let body = '';
  for await (const chunk of req) { body += chunk; if (body.length > 1000000) { res.writeHead(413).end('Payload too large'); return; } }
  try {
    const input = JSON.parse(body || '{}');
    if (!Array.isArray(input.messages) || !input.messages.length) throw new Error('Falta el historial de conversación.');
    const upstream = await fetch(OLLAMA_URL, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:MODEL,messages:input.messages,stream:false,...(input.json?{format:'json'}:{}),options:{temperature:0.25,num_ctx:8192}})});
    const data = await upstream.json();
    if (!upstream.ok) throw new Error(data?.error || 'Ollama no respondió correctamente.');
    const reply = data?.message?.content?.trim();
    if (!reply) throw new Error('Qwen local devolvió una respuesta vacía.');
    res.writeHead(200, {'Content-Type':'application/json; charset=utf-8'});
    res.end(JSON.stringify({reply,model:MODEL,engine:'ollama-local'}));
  } catch (error) {
    res.writeHead(502, {'Content-Type':'application/json; charset=utf-8'});
    res.end(JSON.stringify({error:error instanceof Error?error.message:'No se pudo consultar Ollama.'}));
  }
});
server.listen(PORT,'127.0.0.1',()=>{console.log('SOSmx Qwen local bridge: http://127.0.0.1:'+PORT);console.log('Modelo: '+MODEL+'. Mantén esta terminal abierta mientras uses Qwen offline.');});
