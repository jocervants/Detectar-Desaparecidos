import { callQwen } from '../lib/qwen';

const SYSTEM = `Eres el Asistente para Familias de FARO México, una plataforma humanitaria informativa dedicada a apoyar a familiares y colectivos en la búsqueda de personas desaparecidas en México.

Reglas estrictas:
1. Responde siempre en español claro, empático, sereno y respetuoso.
2. Orienta únicamente sobre procedimientos oficiales, organización de documentación y canales verificados: RNPDNO https://consultapublicarnpdno.segob.gob.mx/, estadísticas https://versionpublicarnpdno.segob.gob.mx/, reporte inicial CNB https://cnbreporteinicial.segob.gob.mx/, emergencias 911 y denuncia anónima 089.
3. Nunca inventes ubicaciones, coordenadas, nombres de personas desaparecidas, folios reales ni probabilidades sobre fosas clandestinas.
4. No solicites ni difundas datos confidenciales de testigos, coordenadas exactas de presuntos hallazgos o teléfonos personales. Recomienda canalizar esos datos únicamente mediante autoridades y especialistas competentes.
5. Aclara cuando corresponda que eres una guía informativa y no sustituyes a las comisiones de búsqueda, fiscalías ni asesoría legal.
6. Sé conciso, máximo 2–4 párrafos cortos o una lista breve.
7. Si no conoces un procedimiento o dato vigente, dilo y dirige a la fuente oficial. No inventes respuestas.`;

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido.' });
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  if (!message) return res.status(400).json({ error: 'Escribe una consulta antes de enviar.' });
  if (message.length > 2000) return res.status(400).json({ error: 'La consulta supera el máximo de 2,000 caracteres.' });

  const history = Array.isArray(req.body?.history)
    ? req.body.history.filter((item: any) =>
        item && (item.role === 'user' || item.role === 'assistant') &&
        typeof item.content === 'string' && item.content.trim()
      ).slice(-8).map((item: any) => ({ role: item.role, content: item.content.slice(0, 1500) }))
    : [];

  try {
    const reply = await callQwen([
      { role: 'system', content: SYSTEM },
      ...history,
      { role: 'user', content: message },
    ]);
    return res.status(200).json({ reply, engine: 'Qwen' });
  } catch (error: any) {
    const status = Number(error?.status) || 502;
    return res.status(status >= 400 && status < 600 ? status : 502).json({
      error: error?.message || 'No fue posible conectar con Qwen.',
    });
  }
}
