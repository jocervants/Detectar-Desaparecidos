import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const ASSISTANT_SYSTEM_INSTRUCTION = `Eres el Asistente para Familias de FARO México (Motor 5), una plataforma humanitaria informativa dedicada a apoyar a familiares y colectivos en la búsqueda de personas desaparecidas en México.

Reglas estrictas:
1. Responde siempre en español claro, empático, sereno y respetuoso.
2. Orienta únicamente sobre procedimientos oficiales, organización de documentación, canales verificados (RNPDNO: https://consultapublicarnpdno.segob.gob.mx/, Estadísticas: https://versionpublicarnpdno.segob.gob.mx/, Reporte Inicial CNB: https://cnbreporteinicial.segob.gob.mx/, emergencias 911, denuncia anónima 089).
3. Nunca inventes ubicaciones, coordenadas, nombres de personas desaparecidas, folios reales ni probabilidades sobre fosas clandestinas.
4. No pidas ni fomentes que la persona escriba datos confidenciales sensibles (identidades de testigos, coordenadas exactas de presuntos hallazgos, teléfonos personales). Si los mencionan, recuérdales canalizarlos únicamente mediante autoridades y especialistas competentes.
5. Aclara cuando corresponda que este asistente es una guía informativa de apoyo y no sustituye a las comisiones de búsqueda, fiscalías ni asesoría legal.
6. Mantén tus respuestas bien estructuradas, concisas (máximo 2–4 párrafos cortos o una lista breve) y fáciles de leer en celular.`;

const DOC_ANALYSIS_SYSTEM_INSTRUCTION = `Eres el Motor 2 (Análisis Documental) de FARO México. Tu tarea es extraer información estructurada de textos públicos o borradores documentales proporcionados por el usuario para revisión humana.
No inventes hechos que no estén en el texto. Usa "No especificado" cuando falte un campo.
Detecta inconsistencias, datos faltantes o riesgos de privacidad (como teléfonos personales o coordenadas sensibles) y genera recomendaciones claras de verificación humana en español.`;

interface HistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

const app = express();
app.use(express.json({ limit: '1mb' }));

app.post('/api/assistant', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'El servicio de inteligencia artificial no está configurado en este entorno. Verifica la variable GEMINI_API_KEY en el panel de secretos.',
    });
    return;
  }

  const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  const rawHistory: HistoryMessage[] = Array.isArray(req.body?.history) ? req.body.history : [];

  if (!rawMessage) {
    res.status(400).json({ error: 'Escribe una consulta antes de enviar.' });
    return;
  }

  if (rawMessage.length > 2000) {
    res.status(400).json({ error: 'La consulta es demasiado extensa (máximo 2,000 caracteres).' });
    return;
  }

  const safeHistory = rawHistory
    .filter(
      (item): item is HistoryMessage =>
        Boolean(item) &&
        (item.role === 'user' || item.role === 'assistant') &&
        typeof item.content === 'string' &&
        item.content.trim().length > 0
    )
    .slice(-8);

  const formattedInput =
    safeHistory.length > 0
      ? [
          ...safeHistory.map((item) => ({
            type: item.role === 'user' ? ('user_input' as const) : ('model_output' as const),
            content: [{ type: 'text' as const, text: item.content.slice(0, 1500) }],
          })),
          {
            type: 'user_input' as const,
            content: [{ type: 'text' as const, text: rawMessage }],
          },
        ]
      : rawMessage;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: ASSISTANT_SYSTEM_INSTRUCTION,
      input: formattedInput,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({
        error: 'El asistente no devolvió una respuesta válida. Intenta reformular tu pregunta.',
      });
      return;
    }

    res.json({ reply });
  } catch (err: unknown) {
    const status = typeof (err as { status?: number })?.status === 'number' ? (err as { status: number }).status : 500;
    const message = err instanceof Error ? err.message : 'Error inesperado';
    console.error('[FARO /api/assistant]', status, message);

    if (status === 429) {
      res.status(429).json({
        error: 'Se alcanzó temporalmente el límite de consultas del servicio. Intenta nuevamente en unos momentos.',
      });
      return;
    }
    if (status === 400 || status === 403) {
      res.status(status).json({
        error: 'No fue posible autenticar el servicio de IA. Revisa la configuración de la clave en Settings > Secrets.',
      });
      return;
    }
    res.status(502).json({
      error: 'No fue posible conectar con el asistente en este momento. Puedes seguir consultando los enlaces oficiales de CNB y RNPDNO.',
    });
  }
});

app.post('/api/analyze-document', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'El motor de análisis documental no está configurado en este entorno. Verifica la variable GEMINI_API_KEY en el panel de secretos.',
    });
    return;
  }

  const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (!rawText || rawText.length < 20) {
    res.status(400).json({
      error: 'Ingresa al menos un párrafo breve (mínimo 20 caracteres) de texto documental público para analizar.',
    });
    return;
  }
  if (rawText.length > 6000) {
    res.status(400).json({
      error: 'El texto supera el límite permitido de 6,000 caracteres para esta revisión.',
    });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: DOC_ANALYSIS_SYSTEM_INSTRUCTION,
      input: `Analiza el siguiente texto documental y extrae campos estructurados para revisión humana. Recuerda no inventar datos faltantes:\n\n"""\n${rawText}\n"""`,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            resumen: {
              type: 'string',
              description: 'Resumen objetivo de una o dos oraciones sobre el contenido del documento.',
            },
            nombreReferencia: {
              type: 'string',
              description: 'Nombre o referencia de la persona mencionada, o "No especificado".',
            },
            fechaReferencia: {
              type: 'string',
              description: 'Fecha o periodo mencionado, o "No especificado".',
            },
            entidadMunicipio: {
              type: 'string',
              description: 'Estado y municipio mencionados, o "No especificado".',
            },
            fuenteOCanal: {
              type: 'string',
              description: 'Institución, folio público o fuente citada, o "No especificado".',
            },
            datosFaltantes: {
              type: 'array',
              items: { type: 'string' },
              description: 'Lista breve de datos clave que conviene verificar o completar.',
            },
            inconsistencias: {
              type: 'array',
              items: { type: 'string' },
              description: 'Posibles contradicciones internas, ambigüedades o variantes ortográficas detectadas.',
            },
            alertasPrivacidad: {
              type: 'array',
              items: { type: 'string' },
              description: 'Advertencias si el texto contiene teléfonos, correos, direcciones exactas o datos sensibles.',
            },
            accionesSugeridas: {
              type: 'array',
              items: { type: 'string' },
              description: 'Pasos prácticos recomendados para revisión humana y cotejo oficial.',
            },
          },
          required: [
            'resumen',
            'nombreReferencia',
            'fechaReferencia',
            'entidadMunicipio',
            'fuenteOCanal',
            'datosFaltantes',
            'inconsistencias',
            'alertasPrivacidad',
            'accionesSugeridas',
          ],
        },
      },
    });

    const jsonStr = interaction.output_text?.trim();
    if (!jsonStr) {
      res.status(502).json({ error: 'El motor no generó un resultado estructurado válido.' });
      return;
    }

    const parsed = JSON.parse(jsonStr);
    res.json({ analysis: parsed });
  } catch (err: unknown) {
    const status = typeof (err as { status?: number })?.status === 'number' ? (err as { status: number }).status : 500;
    const message = err instanceof Error ? err.message : 'Error inesperado';
    console.error('[FARO /api/analyze-document]', status, message);

    if (status === 429) {
      res.status(429).json({
        error: 'Se alcanzó temporalmente el límite de solicitudes. Intenta nuevamente en unos segundos.',
      });
      return;
    }
    res.status(502).json({
      error: 'No fue posible procesar el análisis documental en este momento. Verifica la configuración del servicio e intenta de nuevo.',
    });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const srcAssets = path.resolve(__dirname, 'src/assets');
    if (fs.existsSync(srcAssets)) {
      app.use('/src/assets', express.static(srcAssets));
    }
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FARO México server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
