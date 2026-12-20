import { callQwen } from '../lib/qwen';

const SYSTEM = `Eres el Motor de Análisis Documental de FARO México. Analizas textos públicos o borradores documentales para revisión humana.
No inventes hechos que no estén en el texto. Usa "No especificado" cuando falte un campo.
Detecta inconsistencias, datos faltantes y riesgos de privacidad. No reproduzcas innecesariamente teléfonos, correos, direcciones exactas ni coordenadas sensibles. Responde únicamente con un objeto JSON válido con estas claves:
resumen (string), nombreReferencia (string), fechaReferencia (string), entidadMunicipio (string), fuenteOCanal (string), datosFaltantes (array de strings), inconsistencias (array de strings), alertasPrivacidad (array de strings), accionesSugeridas (array de strings).`;

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido.' });
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (text.length < 20) return res.status(400).json({ error: 'Ingresa al menos 20 caracteres de texto para analizar.' });
  if (text.length > 6000) return res.status(400).json({ error: 'El texto supera el límite de 6,000 caracteres.' });

  try {
    const output = await callQwen([
      { role: 'system', content: SYSTEM },
      { role: 'user', content: 'Analiza este texto sin agregar hechos no presentes:\n\n' + text },
    ], { json: true });
    const json = output.replace(/^\s*```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '');
    const analysis = JSON.parse(json);
    return res.status(200).json({ analysis, engine: 'Qwen' });
  } catch (error: any) {
    const status = Number(error?.status) || 502;
    return res.status(status >= 400 && status < 600 ? status : 502).json({
      error: error instanceof SyntaxError
        ? 'Qwen devolvió un análisis con formato no válido. Intenta de nuevo.'
        : error?.message || 'No fue posible analizar el documento con Qwen.',
    });
  }
}
