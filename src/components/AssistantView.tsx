import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Cloud,
  Copy,
  FileText,
  Loader2,
  LogOut,
  MessageSquare,
  Search,
  Send,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { MEXICO_STATES, SYNTHETIC_RECORDS, type SyntheticPublicRecord } from '../data/faroData';
import { useFirebaseAuth } from '../context/FirebaseProvider';
import {
  createDocumentAnalysis,
  fetchDocumentAnalyses,
  removeDocumentAnalysis,
  type CloudDocumentAnalysis,
} from '../lib/faroRepository';
import { findPotentialDuplicates, normalizeText } from '../utils/faroLogic';
import {
  analyzeDocumentLocal,
  answerFamilyQuestionLocal,
  formatAnalysisAsPlainText,
  parseCsvRecordsLocal,
  type LocalDocumentAnalysis,
} from '../utils/localAi';

export type IaTab = 'assistant' | 'document' | 'duplicates';
type AiEngineMode = 'local' | 'qwen' | 'offline';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sourceNote?: string;
}

interface DocumentAnalysis {
  resumen: string;
  nombreReferencia: string;
  fechaReferencia: string;
  entidadMunicipio: string;
  fuenteOCanal: string;
  datosFaltantes: string[];
  inconsistencias: string[];
  alertasPrivacidad: string[];
  accionesSugeridas: string[];
  engineLabel?: string;
}

interface AssistantViewProps {
  initialTab?: IaTab;
}

const QUICK_PROMPTS = [
  '¿Qué documentos conviene reunir para iniciar un reporte oficial?',
  '¿Cuál es la diferencia entre el 911, la CNB y una fiscalía estatal?',
  '¿Cómo proteger la seguridad de mi familia al buscar información en línea?',
  '¿Qué puede y qué no puede hacer una imagen satelital Sentinel-2?',
];

const SAMPLE_DOCUMENT = `Ficha informativa de ejemplo (texto ficticio para demostración). El día 14 de marzo de 2025 se reportó la no localización de Ma. Elena Garcia Morales en el municipio de Monterrey, Nuevo León. Una nota posterior cita la fecha 15 de marzo de 2025 con el nombre María Elena Garza Morales. No se indica número de folio oficial ni comisión estatal receptora. Se sugiere cotejar con la fuente pública autorizada.`;

const SAMPLE_CSV = `Nombre,Fecha,Estado,Municipio,Edad
Ana Sofía Ruiz,2025-02-01,Nuevo León,Guadalupe,25-30 años
Ana Sofia Ruis,2025-02-02,Nuevo León,Guadalupe,25-30 años
Luis Fernando Peña,2025-01-19,Coahuila,Saltillo,35-40 años`;

async function requestOfflineQwen(messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>, json = false) {
  const response = await fetch('http://127.0.0.1:8787/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages, json }) });
  const data = await response.json();
  if (!response.ok) throw new Error(data?.error || 'No se pudo conectar con Qwen local.');
  return String(data.reply || '');
}

export function AssistantView({ initialTab = 'assistant' }: AssistantViewProps) {
  const { user, authReady, authBusy, authError, signInWithGoogle, signOutUser } = useFirebaseAuth();

  const [activeTab, setActiveTab] = useState<IaTab>(initialTab);
  const [engineMode, setEngineMode] = useState<AiEngineMode>('local');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Motor 5: Family assistant state
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hola. Soy el asistente informativo de FARO México. Por defecto opero en modo local gratuito dentro de tu navegador (sin consumir créditos ni enviar tus mensajes). Puedo orientarte sobre reportes oficiales, documentos útiles, seguridad digital y el alcance de Sentinel-2.',
      sourceNote: 'Modo local gratuito · 0 créditos',
    },
  ]);
  const [inputMsg, setInputMsg] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  // Motor 2: Document analyzer state
  const [docText, setDocText] = useState('');
  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<DocumentAnalysis | null>(null);
  const [copied, setCopied] = useState(false);
  const [savingCloud, setSavingCloud] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [savedAnalyses, setSavedAnalyses] = useState<CloudDocumentAnalysis[]>([]);
  const [loadingAnalyses, setLoadingAnalyses] = useState(false);

  // Motor 1: Duplicate detection state + optional local CSV batch
  const [dupName, setDupName] = useState('Ma. Elena Garcia Morales');
  const [dupState, setDupState] = useState('Nuevo León');
  const [dupDate, setDupDate] = useState('2025-03-14');
  const [csvOpen, setCsvOpen] = useState(false);
  const [csvRaw, setCsvRaw] = useState('');
  const [customRecords, setCustomRecords] = useState<SyntheticPublicRecord[]>([]);

  const activePool = customRecords.length > 0 ? [...customRecords, ...SYNTHETIC_RECORDS] : SYNTHETIC_RECORDS;

  const duplicateMatches = findPotentialDuplicates(
    { fullName: dupName, state: dupState, reportDate: dupDate },
    activePool,
    20
  );

  const loadSavedAnalyses = useCallback(async () => {
    if (!authReady || !user || !user.emailVerified) {
      setSavedAnalyses([]);
      return;
    }
    setLoadingAnalyses(true);
    try {
      const items = await fetchDocumentAnalyses(user.uid);
      setSavedAnalyses(items);
    } catch (err) {
      console.error('Error al cargar historial documental:', err);
    } finally {
      setLoadingAnalyses(false);
    }
  }, [authReady, user]);

  useEffect(() => {
    void loadSavedAnalyses();
  }, [loadSavedAnalyses]);

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? inputMsg).trim();
    if (!text || chatLoading) return;

    const userMessage: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
    };

    const nextHistory = messages.filter((m) => m.id !== 'welcome');
    setMessages((prev) => [...prev, userMessage]);
    setInputMsg('');
    setChatError(null);

    if (engineMode === 'local') {
      const localRes = answerFamilyQuestionLocal(text);
      const linkText =
        localRes.links.length > 0
          ? `\n\nEnlaces oficiales:\n${localRes.links.map((l) => `· ${l}`).join('\n')}`
          : '';
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: `${localRes.reply}${linkText}`,
          sourceNote: `Motor local gratuito · Tema: ${localRes.matchedTopic}`,
        },
      ]);
      return;
    }

    setChatLoading(true);
    try {
      if (engineMode === 'offline') {
        const reply = await requestOfflineQwen([
          { role: 'system', content: 'Eres el asistente humanitario de FARO México. Habla en español cálido, claro y sin juzgar. Acompaña con calma, acepta que la persona puede desconocer datos y pregunta solo lo indispensable, una cosa a la vez. Ayuda a organizar información para localizar a una persona desaparecida. Nunca inventes datos, ubicaciones ni folios. No retrases un reporte por falta de documentos: indica que puede acudir de inmediato a la CNB, comisión local o fiscalía; ante peligro inmediato, 911. Protege datos personales y distingue información confirmada, aproximada y pendiente. No afirmes que el reporte quedó registrado oficialmente.' },
          ...nextHistory.map((m) => ({ role: m.role, content: m.content })),
          { role: 'user', content: text },
        ]);
        setMessages((prev) => [...prev, { id: 'a-' + Date.now(), role: 'assistant', content: reply, sourceNote: 'Qwen local · Ollama · En este dispositivo' }]);
        return;
      }
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: nextHistory.map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'No fue posible obtener respuesta del asistente.');
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: data.reply,
          sourceNote: 'Qwen en servidor',
        },
      ]);
    } catch (err: unknown) {
      setChatError(
        err instanceof Error
          ? `${err.message} Puedes cambiar al «Modo local gratuito» arriba para continuar sin créditos.`
          : 'Ocurrió un error al consultar el servicio opcional.'
      );
    } finally {
      setChatLoading(false);
    }
  };

  const handleAnalyzeDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (docLoading) return;

    const trimmed = docText.trim();
    if (trimmed.length < 20) {
      setDocError('Ingresa al menos un párrafo breve (mínimo 20 caracteres) para analizar.');
      return;
    }

    setDocError(null);
    setSavedNotice(null);
    setCopied(false);

    if (engineMode === 'local') {
      const res: LocalDocumentAnalysis = analyzeDocumentLocal(trimmed);
      setAnalysis(res);
      return;
    }

    setAnalysis(null);
    setDocLoading(true);

    try {
      if (engineMode === 'offline') {
        const raw = await requestOfflineQwen([
          { role: 'system', content: 'Analiza el texto para revisión humana en FARO México. No inventes hechos. Devuelve JSON con claves resumen, nombreReferencia, fechaReferencia, entidadMunicipio, fuenteOCanal, datosFaltantes, inconsistencias, alertasPrivacidad y accionesSugeridas. Si falta un dato escribe No especificado. No repitas datos sensibles innecesariamente.' },
          { role: 'user', content: trimmed },
        ], true);
        const parsed = JSON.parse(raw) as DocumentAnalysis;
        setAnalysis({ ...parsed, engineLabel: 'Qwen local · Ollama' });
        return;
      }
      const response = await fetch('/api/analyze-document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'No fue posible analizar el documento.');
      }
      setAnalysis({
        ...(data.analysis as DocumentAnalysis),
        engineLabel: 'Qwen en servidor',
      });
    } catch (err: unknown) {
      setDocError(
        err instanceof Error
          ? `${err.message} Puedes cambiar al «Modo local gratuito» para extraer campos sin créditos.`
          : 'Ocurrió un error al analizar el texto.'
      );
    } finally {
      setDocLoading(false);
    }
  };

  const handleCopyAnalysis = async () => {
    if (!analysis) return;
    const text = formatAnalysisAsPlainText({
      ...analysis,
      engineLabel: analysis.engineLabel ?? 'Motor local gratuito',
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors in restricted frames
    }
  };

  const handleSaveAnalysisToCloud = async () => {
    if (!analysis || !user || !user.emailVerified || savingCloud) return;
    setSavingCloud(true);
    setSavedNotice(null);
    try {
      const title =
        analysis.nombreReferencia !== 'No especificado'
          ? `Revisión: ${analysis.nombreReferencia}`
          : `Revisión documental (${analysis.entidadMunicipio})`;
      await createDocumentAnalysis(user.uid, {
        title,
        resumen: analysis.resumen,
        nombreReferencia: analysis.nombreReferencia,
        fechaReferencia: analysis.fechaReferencia,
        entidadMunicipio: analysis.entidadMunicipio,
        fuenteOCanal: analysis.fuenteOCanal,
        inconsistenciasCount: analysis.inconsistencias.length,
      });
      setSavedNotice('Resumen guardado en tu historial privado en la nube.');
      await loadSavedAnalyses();
    } catch (err) {
      setDocError(
        err instanceof Error ? 'No fue posible guardar el resumen en Firestore.' : 'Error al guardar.'
      );
    } finally {
      setSavingCloud(false);
    }
  };

  const handleDeleteSavedAnalysis = async (analysisId: string) => {
    if (!user || !user.emailVerified) return;
    try {
      await removeDocumentAnalysis(user.uid, analysisId);
      setSavedAnalyses((prev) => prev.filter((item) => item.id !== analysisId));
    } catch (err) {
      console.error('No se pudo eliminar análisis:', err);
    }
  };

  const handleLoadCsvBatch = () => {
    const parsed = parseCsvRecordsLocal(csvRaw);
    setCustomRecords(parsed);
    if (parsed.length > 0 && parsed[0].fullName) {
      setDupName(parsed[0].fullName);
      if (parsed[0].state && MEXICO_STATES.some((s) => s.name === parsed[0].state)) {
        setDupState(parsed[0].state);
      }
      if (parsed[0].reportDate) setDupDate(parsed[0].reportDate);
    }
  };

  return (
    <div className="bg-[#FAF8F4] pb-20">
      <section className="border-b border-[#DED9CE] bg-white py-12 lg:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium text-[#5C5A55]">
            FARO-IA · Prioridad gratuita sin límite de créditos
          </p>
          <div className="mt-3 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <h1 className="font-serif text-4xl font-medium tracking-tight text-[#1B1E23]">
                Asistencia inteligente y normalización documental
              </h1>
              <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#43423E]">
                El modo básico funciona en el navegador. Qwen offline se ejecuta en tu propio equipo mediante Ollama; requiere instalar el modelo y arrancar el puente local. Qwen servidor es opcional.
              </p>
            </div>

            <div
              role="group"
              aria-label="Seleccionar motor de análisis"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#EFECE6] p-1 self-start"
            >
              <button
                type="button"
                onClick={() => {
                  setEngineMode('local');
                  setChatError(null);
                  setDocError(null);
                }}
                aria-pressed={engineMode === 'local'}
                className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  engineMode === 'local'
                    ? 'bg-white text-[#2F523E] shadow-sm'
                    : 'text-[#43423E] hover:text-[#1B1E23]'
                }`}
              >
                Local gratuito (sin créditos)
              </button>
              <button
                type="button"
                onClick={() => { setEngineMode('offline'); setChatError(null); setDocError(null); }}
                aria-pressed={engineMode === 'offline'}
                className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${engineMode === 'offline' ? 'bg-white text-[#2F523E] shadow-sm' : 'text-[#43423E] hover:text-[#1B1E23]'}`}
              >
                Qwen offline (tu equipo)
              </button>
              <button
                type="button"
                onClick={() => {
                  setEngineMode('qwen');
                  setChatError(null);
                  setDocError(null);
                }}
                aria-pressed={engineMode === 'qwen'}
                className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  engineMode === 'qwen'
                    ? 'bg-white text-[#1B3B5F] shadow-sm'
                    : 'text-[#43423E] hover:text-[#1B1E23]'
                }`}
              >
                Qwen (servidor)
              </button>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Motores disponibles de FARO-IA"
            className="mt-8 inline-flex flex-wrap items-center gap-1 rounded-lg bg-[#EFECE6] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'assistant'}
              onClick={() => setActiveTab('assistant')}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'assistant'
                  ? 'bg-white text-[#1B3B5F] shadow-sm'
                  : 'text-[#43423E] hover:text-[#1B1E23]'
              }`}
            >
              <MessageSquare className="h-4 w-4" />
              Asistente para familias
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'document'}
              onClick={() => setActiveTab('document')}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'document'
                  ? 'bg-white text-[#1B3B5F] shadow-sm'
                  : 'text-[#43423E] hover:text-[#1B1E23]'
              }`}
            >
              <FileText className="h-4 w-4" />
              Análisis documental
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'duplicates'}
              onClick={() => setActiveTab('duplicates')}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'duplicates'
                  ? 'bg-white text-[#1B3B5F] shadow-sm'
                  : 'text-[#43423E] hover:text-[#1B1E23]'
              }`}
            >
              <Search className="h-4 w-4" />
              Detección de duplicados
            </button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Motor 5: Asistente para Familias */}
        {activeTab === 'assistant' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="flex flex-col rounded-lg border border-[#DED9CE] bg-white lg:col-span-8">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#EAE5DC] px-5 py-4">
                <div>
                  <p className="text-xs font-medium text-[#5C5A55]">Motor 5</p>
                  <h2 className="font-serif text-xl font-medium text-[#1B1E23]">
                    Orientación para familiares y colectivos
                  </h2>
                </div>
                <span className="text-xs text-[#2F523E]">
                  {engineMode === 'local'
                    ? 'Modo local gratuito activo · 0 créditos'
                    : 'Modo Qwen en servidor'}
                </span>
              </div>

              <div
                aria-live="polite"
                className="flex min-h-[340px] max-h-[520px] flex-col gap-4 overflow-y-auto p-5"
              >
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-lg px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                        msg.role === 'user'
                          ? 'bg-[#1B3B5F] text-white'
                          : 'border border-[#E5E0D6] bg-[#FAF8F4] text-[#1B1E23]'
                      }`}
                    >
                      {msg.content}
                    </div>
                    {msg.sourceNote && (
                      <p className="mt-1 px-1 text-[11px] text-[#5C5A55]">{msg.sourceNote}</p>
                    )}
                  </div>
                ))}

                {chatLoading && (
                  <div className="flex justify-start">
                    <div className="inline-flex items-center gap-2 rounded-lg border border-[#E5E0D6] bg-[#FAF8F4] px-4 py-2.5 text-xs text-[#5C5A55]">
                      <Loader2 className="h-4 w-4 animate-spin text-[#1B3B5F]" />
                      Consultando servicio opcional…
                    </div>
                  </div>
                )}

                {chatError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-md border border-[#D9B6A8] bg-[#F7ECE8] p-3.5 text-sm text-[#7A2F16]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{chatError}</span>
                  </div>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendMessage();
                }}
                className="flex items-end gap-3 border-t border-[#EAE5DC] p-4"
              >
                <div className="flex-1">
                  <label htmlFor="faro-chat-input" className="sr-only">
                    Escribe tu pregunta sobre trámites o canales oficiales
                  </label>
                  <textarea
                    id="faro-chat-input"
                    rows={2}
                    value={inputMsg}
                    onChange={(e) => setInputMsg(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void sendMessage();
                      }
                    }}
                    placeholder="Pregunta sobre documentos, 72 horas, 911/089, Sentinel-2, Nuevo León…"
                    className="w-full resize-none rounded-md border border-[#CFC9BC] bg-white px-3.5 py-2.5 text-sm text-[#1B1E23] placeholder:text-[#78746C] focus:border-[#1B3B5F] focus:outline-none focus:ring-1 focus:ring-[#1B3B5F]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={chatLoading || !inputMsg.trim()}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-[#1B3B5F] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#132B47] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer shrink-0"
                >
                  <Send className="h-4 w-4" />
                  Enviar
                </button>
              </form>
            </div>

            <aside className="flex flex-col gap-6 lg:col-span-4">
              <div className="rounded-lg border border-[#DED9CE] bg-white p-5">
                <h3 className="font-serif text-lg font-medium text-[#1B1E23]">
                  Consultas sugeridas
                </h3>
                <div className="mt-3 flex flex-col gap-2">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={chatLoading}
                      onClick={() => void sendMessage(prompt)}
                      className="rounded-md border border-[#EAE5DC] bg-[#FAF8F4] px-3.5 py-2.5 text-left text-xs leading-relaxed text-[#1B1E23] transition-colors hover:border-[#1B3B5F] hover:bg-[#EBF0F5] cursor-pointer disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-[#D9B6A8] bg-[#F7ECE8] p-5">
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#9A3F20]" />
                  <div>
                    <p className="text-xs font-semibold text-[#7A2F16]">
                      Aviso de seguridad digital
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#5C2B1A]">
                      No compartas aquí coordenadas exactas de presuntos hallazgos, teléfonos personales ni datos que comprometan tu seguridad o la de testigos. El modo local nunca envía tus textos fuera del navegador.
                    </p>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* Motor 2: Análisis Documental */}
        {activeTab === 'document' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <form
                onSubmit={handleAnalyzeDocument}
                className="rounded-lg border border-[#DED9CE] bg-white p-6 lg:col-span-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-[#5C5A55]">
                      Motor 2 · {engineMode === 'local' ? 'Local gratuito (sin créditos)' : 'Qwen en servidor'}
                    </p>
                    <h2 className="font-serif text-xl font-medium text-[#1B1E23]">
                      Extracción y revisión documental
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDocText(SAMPLE_DOCUMENT);
                      setDocError(null);
                    }}
                    className="text-xs font-medium text-[#1B3B5F] hover:underline cursor-pointer"
                  >
                    Cargar texto ficticio
                  </button>
                </div>

                <label
                  htmlFor="faro-doc-input"
                  className="mt-4 block text-xs font-medium text-[#43423E]"
                >
                  Pega un comunicado público o borrador no sensible para estructurar sus campos:
                </label>
                <textarea
                  id="faro-doc-input"
                  rows={9}
                  value={docText}
                  onChange={(e) => setDocText(e.target.value)}
                  placeholder="Ejemplo: comunicado público con fecha, entidad, municipio y referencias..."
                  className="mt-2 w-full rounded-md border border-[#CFC9BC] bg-white p-3.5 text-sm leading-relaxed text-[#1B1E23] placeholder:text-[#78746C] focus:border-[#1B3B5F] focus:outline-none focus:ring-1 focus:ring-[#1B3B5F]"
                />

                {docError && (
                  <div
                    role="alert"
                    className="mt-3 flex items-start gap-2 rounded-md border border-[#D9B6A8] bg-[#F7ECE8] p-3 text-xs text-[#7A2F16]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{docError}</span>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono text-xs tabular-nums text-[#5C5A55]">
                    {docText.length} / 6,000 caracteres
                  </span>
                  <button
                    type="submit"
                    disabled={docLoading}
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md bg-[#1B3B5F] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#132B47] disabled:opacity-50 cursor-pointer"
                  >
                    {docLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Analizando…
                      </>
                    ) : (
                      'Analizar documento'
                    )}
                  </button>
                </div>
              </form>

              <div className="rounded-lg border border-[#DED9CE] bg-white p-6 lg:col-span-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-serif text-xl font-medium text-[#1B1E23]">
                    Resultado estructurado
                  </h3>
                  {analysis && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleCopyAnalysis()}
                        className="inline-flex items-center gap-1 rounded-md border border-[#DED9CE] bg-[#FAF8F4] px-2.5 py-1.5 text-xs font-medium text-[#1B1E23] hover:bg-[#EFECE6] cursor-pointer"
                      >
                        {copied ? <Check className="h-3.5 w-3.5 text-[#2F523E]" /> : <Copy className="h-3.5 w-3.5" />}
                        {copied ? 'Copiado' : 'Copiar'}
                      </button>
                      {user && user.emailVerified && (
                        <button
                          type="button"
                          disabled={savingCloud}
                          onClick={() => void handleSaveAnalysisToCloud()}
                          className="inline-flex items-center gap-1 rounded-md bg-[#1B3B5F] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#132B47] disabled:opacity-50 cursor-pointer"
                        >
                          <Cloud className="h-3.5 w-3.5" />
                          {savingCloud ? 'Guardando…' : 'Guardar en nube'}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {savedNotice && (
                  <p role="status" className="mt-3 text-xs font-medium text-[#2F523E]">
                    {savedNotice}
                  </p>
                )}

                {!analysis && !docLoading && (
                  <p className="mt-6 text-sm leading-relaxed text-[#5C5A55]">
                    Envía un texto documental para extraer referencias clave, fechas, entidades, posibles contradicciones y alertas de privacidad. En modo local funciona al instante sin límite de usos.
                  </p>
                )}

                {docLoading && (
                  <div className="mt-8 flex items-center gap-3 text-sm text-[#5C5A55]">
                    <Loader2 className="h-5 w-5 animate-spin text-[#1B3B5F]" />
                    Extrayendo campos estructurados…
                  </div>
                )}

                {analysis && (
                  <div className="mt-5 space-y-5 text-sm">
                    {analysis.engineLabel && (
                      <p className="text-[11px] font-medium text-[#2F523E]">
                        {analysis.engineLabel}
                      </p>
                    )}
                    <p className="leading-relaxed text-[#1B1E23]">{analysis.resumen}</p>

                    <dl className="divide-y divide-[#EAE5DC] border-y border-[#EAE5DC]">
                      <div className="grid grid-cols-3 gap-2 py-2.5">
                        <dt className="text-xs text-[#5C5A55]">Nombre / referencia</dt>
                        <dd className="col-span-2 font-medium text-[#1B1E23]">
                          {analysis.nombreReferencia}
                        </dd>
                      </div>
                      <div className="grid grid-cols-3 gap-2 py-2.5">
                        <dt className="text-xs text-[#5C5A55]">Fecha citada</dt>
                        <dd className="col-span-2 font-mono text-xs text-[#1B1E23]">
                          {analysis.fechaReferencia}
                        </dd>
                      </div>
                      <div className="grid grid-cols-3 gap-2 py-2.5">
                        <dt className="text-xs text-[#5C5A55]">Entidad y municipio</dt>
                        <dd className="col-span-2 text-[#1B1E23]">{analysis.entidadMunicipio}</dd>
                      </div>
                      <div className="grid grid-cols-3 gap-2 py-2.5">
                        <dt className="text-xs text-[#5C5A55]">Fuente o canal</dt>
                        <dd className="col-span-2 text-[#1B1E23]">{analysis.fuenteOCanal}</dd>
                      </div>
                    </dl>

                    {analysis.inconsistencias.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-[#9A3F20]">
                          Posibles inconsistencias a revisar
                        </p>
                        <ul className="mt-1.5 space-y-1 text-xs text-[#43423E]">
                          {analysis.inconsistencias.map((item) => (
                            <li key={item}>· {item}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {analysis.datosFaltantes.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-[#1B3B5F]">
                          Datos faltantes o por confirmar
                        </p>
                        <ul className="mt-1.5 space-y-1 text-xs text-[#43423E]">
                          {analysis.datosFaltantes.map((item) => (
                            <li key={item}>· {item}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {analysis.alertasPrivacidad.length > 0 && (
                      <div className="rounded-md border border-[#D9B6A8] bg-[#F7ECE8] p-3">
                        <p className="text-xs font-semibold text-[#7A2F16]">
                          Alertas de privacidad
                        </p>
                        <ul className="mt-1 space-y-1 text-xs text-[#5C2B1A]">
                          {analysis.alertasPrivacidad.map((item) => (
                            <li key={item}>· {item}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {analysis.accionesSugeridas.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-[#2F523E]">
                          Siguientes pasos sugeridos
                        </p>
                        <ul className="mt-1.5 space-y-1 text-xs text-[#43423E]">
                          {analysis.accionesSugeridas.map((item) => (
                            <li key={item}>· {item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Cloud History Panel (Optional Google Sign-In) */}
            <div className="rounded-lg border border-[#DED9CE] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-serif text-lg font-medium text-[#1B1E23]">
                    Historial privado en Firebase
                  </h3>
                  <p className="text-xs text-[#5C5A55]">
                    {user
                      ? `Sesión iniciada como ${user.displayName || user.email}. Solo tú puedes consultar estos resúmenes.`
                      : 'Opcional: inicia sesión con Google para guardar y volver a consultar tus análisis documentales desde otro dispositivo.'}
                  </p>
                </div>

                {user ? (
                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    disabled={authBusy}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#DED9CE] px-3.5 py-1.5 text-xs font-medium text-[#1B1E23] hover:bg-[#EFECE6] cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Cerrar sesión
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    disabled={authBusy}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#1B3B5F] px-3.5 py-1.5 text-xs font-medium text-[#1B3B5F] hover:bg-[#EBF0F5] cursor-pointer"
                  >
                    <Cloud className="h-3.5 w-3.5" />
                    Conectar con Google
                  </button>
                )}
              </div>

              {authError && (
                <p role="alert" className="mt-3 text-xs text-[#9A3F20]">
                  {authError}
                </p>
              )}

              {user && (
                <div className="mt-4">
                  {loadingAnalyses ? (
                    <p className="text-xs text-[#5C5A55]">Cargando historial…</p>
                  ) : savedAnalyses.length === 0 ? (
                    <p className="text-xs text-[#5C5A55]">
                      Aún no has guardado ningún análisis documental. Analiza un texto y pulsa «Guardar en nube».
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#EAE5DC] border-t border-[#EAE5DC]">
                      {savedAnalyses.map((item) => (
                        <li
                          key={item.id}
                          className="flex flex-wrap items-start justify-between gap-4 py-3.5"
                        >
                          <div>
                            <p className="text-sm font-semibold text-[#1B1E23]">{item.title}</p>
                            <p className="mt-0.5 text-xs text-[#5C5A55]">
                              {item.entidadMunicipio} · {item.fechaReferencia} · Guardado {item.createdAtLabel}
                            </p>
                            <p className="mt-1 text-xs text-[#43423E]">{item.resumen}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleDeleteSavedAnalysis(item.id)}
                            aria-label={`Eliminar análisis ${item.title}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#5C5A55] hover:bg-[#F7ECE8] hover:text-[#9A3F20] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Motor 1: Detector de Posibles Duplicados (100% Local Gratis + CSV en memoria) */}
        {activeTab === 'duplicates' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-5">
              <div className="rounded-lg border border-[#DED9CE] bg-white p-6">
                <p className="text-xs font-medium text-[#2F523E]">
                  Motor 1 · 100% local gratuito (sin créditos)
                </p>
                <h2 className="mt-1 font-serif text-xl font-medium text-[#1B1E23]">
                  Comparar variantes ortográficas
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#5C5A55]">
                  Compara nombres con acentos, abreviaturas o fechas cercanas directamente en tu navegador. Ningún dato sale de tu equipo.
                </p>

                <div className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="dup-name"
                      className="block text-xs font-medium text-[#1B1E23]"
                    >
                      Nombre a cotejar
                    </label>
                    <input
                      id="dup-name"
                      type="text"
                      value={dupName}
                      onChange={(e) => setDupName(e.target.value)}
                      placeholder="Ej. Ma. Elena Garcia Morales"
                      className="mt-1.5 w-full rounded-md border border-[#CFC9BC] px-3 py-2 text-sm text-[#1B1E23] focus:border-[#1B3B5F] focus:outline-none focus:ring-1 focus:ring-[#1B3B5F]"
                    />
                    <p className="mt-1 font-mono text-[11px] text-[#5C5A55]">
                      Forma normalizada: {normalizeText(dupName) || '—'}
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="dup-state"
                      className="block text-xs font-medium text-[#1B1E23]"
                    >
                      Entidad federativa
                    </label>
                    <select
                      id="dup-state"
                      value={dupState}
                      onChange={(e) => setDupState(e.target.value)}
                      className="mt-1.5 w-full rounded-md border border-[#CFC9BC] bg-white px-3 py-2 text-sm text-[#1B1E23] focus:border-[#1B3B5F] focus:outline-none focus:ring-1 focus:ring-[#1B3B5F]"
                    >
                      <option value="Todas">Todas las entidades</option>
                      {MEXICO_STATES.map((st) => (
                        <option key={st.code} value={st.name}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="dup-date"
                      className="block text-xs font-medium text-[#1B1E23]"
                    >
                      Fecha de referencia
                    </label>
                    <input
                      id="dup-date"
                      type="date"
                      value={dupDate}
                      onChange={(e) => setDupDate(e.target.value)}
                      className="mt-1.5 w-full rounded-md border border-[#CFC9BC] px-3 py-2 text-sm text-[#1B1E23] focus:border-[#1B3B5F] focus:outline-none focus:ring-1 focus:ring-[#1B3B5F]"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-[#DED9CE] bg-white p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-[#1B1E23]">
                    Lote CSV local (en memoria)
                  </p>
                  <button
                    type="button"
                    onClick={() => setCsvOpen((prev) => !prev)}
                    className="text-xs font-medium text-[#1B3B5F] hover:underline cursor-pointer"
                  >
                    {csvOpen ? 'Ocultar' : 'Cargar lote'}
                  </button>
                </div>

                {csvOpen && (
                  <div className="mt-3 space-y-2.5">
                    <p className="text-xs text-[#5C5A55]">
                      Pega filas CSV (<code>Nombre,YYYY-MM-DD,Estado,Municipio,Edad</code>). Se comparan únicamente en memoria y se borran al recargar.
                    </p>
                    <textarea
                      rows={4}
                      value={csvRaw}
                      onChange={(e) => setCsvRaw(e.target.value)}
                      placeholder="Nombre,Fecha,Estado,Municipio,Edad"
                      className="w-full rounded-md border border-[#CFC9BC] p-2.5 font-mono text-xs text-[#1B1E23]"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleLoadCsvBatch}
                        className="rounded-md bg-[#1B3B5F] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#132B47] cursor-pointer"
                      >
                        Aplicar lote local
                      </button>
                      <button
                        type="button"
                        onClick={() => setCsvRaw(SAMPLE_CSV)}
                        className="rounded-md border border-[#DED9CE] px-3 py-1.5 text-xs text-[#1B1E23] hover:bg-[#EFECE6] cursor-pointer"
                      >
                        Ejemplo CSV
                      </button>
                      {customRecords.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setCustomRecords([])}
                          className="text-xs text-[#9A3F20] hover:underline cursor-pointer"
                        >
                          Limpiar ({customRecords.length})
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-[#DED9CE] bg-white p-6 lg:col-span-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#EAE5DC] pb-4">
                <h3 className="font-serif text-xl font-medium text-[#1B1E23]">
                  Coincidencias sugeridas para revisión humana
                </h3>
                <span className="font-mono text-xs tabular-nums text-[#5C5A55]">
                  {duplicateMatches.length} {duplicateMatches.length === 1 ? 'resultado' : 'resultados'}
                  {customRecords.length > 0 ? ` · incluye ${customRecords.length} locales` : ' · sintéticos'}
                </span>
              </div>

              {duplicateMatches.length === 0 ? (
                <p className="mt-6 text-sm text-[#5C5A55]">
                  No se encontraron registros similares. Prueba con «Ma. Elena Garcia Morales» o «Jose A. Trevino Lopez».
                </p>
              ) : (
                <ul className="divide-y divide-[#EAE5DC]">
                  {duplicateMatches.map(({ record, score, level, reasons }) => (
                    <li key={record.id} className="py-5">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <p className="font-mono text-xs text-[#5C5A55]">
                            {record.id} · {record.sourceLabel}
                          </p>
                          <p className="mt-1 text-base font-semibold text-[#1B1E23]">
                            {record.fullName}
                          </p>
                          <p className="mt-0.5 text-xs text-[#5C5A55]">
                            {record.municipality}, {record.state} · {record.reportDate || 'Sin fecha'} · {record.ageRange}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono text-lg font-semibold tabular-nums text-[#1B3B5F]">
                            {score}%
                          </p>
                          <p
                            className={`text-xs font-medium ${
                              level === 'Alta'
                                ? 'text-[#9A3F20]'
                                : level === 'Media'
                                ? 'text-[#1B3B5F]'
                                : 'text-[#5C5A55]'
                            }`}
                          >
                            Similitud {level.toLowerCase()}
                          </p>
                        </div>
                      </div>
                      <p className="mt-2.5 text-xs text-[#43423E]">
                        <strong>Criterios:</strong> {reasons.join(' · ')}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
