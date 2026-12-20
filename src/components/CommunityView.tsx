import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Copy, HeartHandshake, MapPin, Radio, Share2, ShieldCheck } from 'lucide-react';

type NoticeKind = 'persona' | 'pista' | 'hallazgo';
const STORAGE_KEY = 'sosmx_public_notice_drafts_v1';

interface NoticeDraft { id: string; kind: NoticeKind; post: string; createdAt: string; status: 'borrador' }

export function CommunityView() {
  const [kind, setKind] = useState<NoticeKind>('persona');
  const [name, setName] = useState('');
  const [lastSeen, setLastSeen] = useState('');
  const [date, setDate] = useState('');
  const [safeContact, setSafeContact] = useState('');
  const [story, setStory] = useState('');
  const [familyPermission, setFamilyPermission] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [drafts, setDrafts] = useState<NoticeDraft[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      setDrafts(Array.isArray(parsed) ? parsed : []);
    } catch { setDrafts([]); }
  }, []);

  const post = useMemo(() => {
    if (kind === 'persona') {
      return [
        'AYÚDANOS A ENCONTRAR',
        name.trim() || 'Una persona de nuestra comunidad',
        lastSeen.trim() ? 'Última referencia: ' + lastSeen.trim() : '',
        date.trim() ? 'Fecha aproximada: ' + date.trim() : '',
        story.trim(),
        safeContact.trim() ? 'Información segura y contacto: ' + safeContact.trim() : 'Si tienes información, compártela por un canal privado y seguro.',
        'Por favor, no difundas rumores ni datos personales. Verifica la información antes de compartir.',
        '#PersonasDesaparecidas #AyudaALocalizar',
      ].filter(Boolean).join('\n\n');
    }
    if (kind === 'pista') {
      return [
        'SOLICITUD DE INFORMACIÓN CIUDADANA',
        story.trim() || 'Se busca información que pueda ayudar a esclarecer una referencia relacionada con una búsqueda.',
        lastSeen.trim() ? 'Zona general: ' + lastSeen.trim() : '',
        'No te acerques a lugares peligrosos, no ingreses a predios ni alteres posibles indicios. Comparte información por un canal privado y seguro.',
        safeContact.trim() ? 'Canal seguro: ' + safeContact.trim() : '',
      ].filter(Boolean).join('\n\n');
    }
    return [
      'INFORMACIÓN SOBRE UN POSIBLE HALLAZGO',
      story.trim() || 'Se solicita que cualquier información sobre este posible hallazgo sea comunicada a personal especializado.',
      lastSeen.trim() ? 'Referencia general de zona: ' + lastSeen.trim() : '',
      'No es una identificación confirmada. No ingresar al sitio, no tocar ni mover objetos, no excavar ni publicar coordenadas. Mantener distancia y avisar a emergencias o a la autoridad competente.',
      safeContact.trim() ? 'Canal seguro: ' + safeContact.trim() : '',
    ].filter(Boolean).join('\n\n');
  }, [kind, name, lastSeen, date, safeContact, story]);

  const copyPost = async () => {
    try {
      await navigator.clipboard.writeText(post);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setError('No se pudo copiar. Selecciona y copia el texto de la vista previa.');
    }
  };

  const sharePost = async () => {
    if (!familyPermission || !reviewed) {
      setError('Antes de difundir, confirma la autorización y la revisión humana.');
      return;
    }
    if (kind === 'persona' && !name.trim()) {
      setError('Añade el nombre o una referencia identificable antes de preparar el aviso.');
      return;
    }
    setError('');
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Aviso comunitario · SOSmx', text: post });
        setSaved(true);
      } catch (err) {
        if (err instanceof Error && err.name !== 'AbortError') setError('No se pudo abrir la opción de compartir.');
      }
    } else {
      await copyPost();
      setSaved(true);
    }
  };

  const saveDraft = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const items = raw ? JSON.parse(raw) : [];
      const safeItems = Array.isArray(items) ? items : [];
      const next = [{ id: String(Date.now()), kind, post, createdAt: new Date().toISOString(), status: 'borrador' as const }, ...safeItems].slice(0, 30);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setDrafts(next);
      setSaved(true);
      setError('');
    } catch {
      setError('No se pudo guardar el borrador en este dispositivo.');
    }
  };

  return (
    <div className="bg-[#FAF8F4] pb-20">
      <section className="border-b border-[#DED9CE] bg-white py-12 lg:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-wide text-[#5C5A55]">SOSmx · RED CIUDADANA</p>
          <h1 className="mt-3 max-w-3xl font-serif text-4xl font-medium leading-tight text-[#1B1E23]">Una comunidad que busca, informa y acompaña.</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#43423E]">Cuenta lo que sabes con palabras sencillas. La tecnología organiza la información; las personas revisan, cuidan y deciden qué puede hacerse público.</p>
          <div className="mt-7 flex flex-wrap gap-3 text-sm text-[#43423E]">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#EAF1ED] px-3 py-2"><HeartHandshake className="h-4 w-4"/> Trato humano</span>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#EBF0F5] px-3 py-2"><ShieldCheck className="h-4 w-4"/> Privacidad primero</span>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#EFECE6] px-3 py-2"><Radio className="h-4 w-4"/> Difusión responsable</span>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-xl border border-[#DED9CE] bg-white p-5 sm:p-7">
            <h2 className="font-serif text-2xl text-[#1B1E23]">¿Qué necesitas compartir?</h2>
            <p className="mt-2 text-sm text-[#5C5A55]">No hace falta conocer palabras técnicas. Elige lo más parecido a tu situación.</p>
            <div className="mt-5 grid gap-2 sm:grid-cols-3">
              {([
                ['persona', 'Busco a alguien'],
                ['pista', 'Tengo una pista'],
                ['hallazgo', 'Posible hallazgo'],
              ] as const).map(([value, label]) => (
                <button key={value} type="button" onClick={() => setKind(value)} aria-pressed={kind === value} className={`min-h-12 rounded-lg border px-3 py-3 text-sm font-semibold transition-colors ${kind === value ? 'border-[#1B3B5F] bg-[#EBF0F5] text-[#1B3B5F]' : 'border-[#DED9CE] bg-white text-[#43423E] hover:bg-[#FAF8F4]'}`}>{label}</button>
              ))}
            </div>

            {kind === 'persona' && <div className="mt-5"><label className="text-sm font-semibold" htmlFor="notice-name">Nombre o cómo la conocen (si es seguro publicarlo)</label><input id="notice-name" value={name} onChange={e => setName(e.target.value)} maxLength={120} placeholder="Escribe el nombre aquí" className="mt-2 w-full rounded-lg border border-[#CFC9BC] px-3 py-3 text-sm outline-none focus:border-[#1B3B5F]"/></div>}
            <div className="mt-5"><label className="text-sm font-semibold" htmlFor="notice-location">{kind === 'persona' ? '¿Dónde se le vio por última vez? (zona general)' : '¿En qué zona ocurrió? (sin dirección exacta)'}</label><input id="notice-location" value={lastSeen} onChange={e => setLastSeen(e.target.value)} maxLength={160} placeholder="Colonia, municipio o referencia general" className="mt-2 w-full rounded-lg border border-[#CFC9BC] px-3 py-3 text-sm outline-none focus:border-[#1B3B5F]"/></div>
            {kind === 'persona' && <div className="mt-5"><label className="text-sm font-semibold" htmlFor="notice-date">¿Cuándo fue? (aproximado)</label><input id="notice-date" value={date} onChange={e => setDate(e.target.value)} maxLength={80} placeholder="Por ejemplo: a principios de diciembre" className="mt-2 w-full rounded-lg border border-[#CFC9BC] px-3 py-3 text-sm outline-none focus:border-[#1B3B5F]"/></div>}
            <div className="mt-5"><label className="text-sm font-semibold" htmlFor="notice-story">{kind === 'persona' ? '¿Qué te gustaría que la comunidad supiera?' : kind === 'pista' ? 'Cuéntanos qué información tienes' : 'Describe lo que observaste, sin acercarte ni alterar el lugar'}</label><textarea id="notice-story" value={story} onChange={e => setStory(e.target.value)} maxLength={1200} rows={5} placeholder="Escribe como se lo contarías a alguien que quiere ayudar. Puedes dejarlo incompleto." className="mt-2 w-full rounded-lg border border-[#CFC9BC] px-3 py-3 text-sm leading-relaxed outline-none focus:border-[#1B3B5F]"/></div>
            <div className="mt-5"><label className="text-sm font-semibold" htmlFor="notice-contact">Canal seguro para recibir información (opcional)</label><input id="notice-contact" value={safeContact} onChange={e => setSafeContact(e.target.value)} maxLength={160} placeholder="Un correo o enlace de contacto público y autorizado" className="mt-2 w-full rounded-lg border border-[#CFC9BC] px-3 py-3 text-sm outline-none focus:border-[#1B3B5F]"/><p className="mt-1 text-xs text-[#5C5A55]">No pongas teléfonos privados, domicilios ni datos de menores.</p></div>
          </div>

          <div className="rounded-xl border border-[#DED9CE] bg-white p-5 sm:p-7">
            <h2 className="font-serif text-xl text-[#1B1E23]">Antes de hacerlo público</h2>
            <p className="mt-2 text-sm text-[#5C5A55]">La difusión debe proteger a la persona buscada y a su familia. No publiques una identidad, fotografía o historia sin permiso.</p>
            <label className="mt-4 flex items-start gap-3 text-sm leading-relaxed text-[#43423E]"><input type="checkbox" checked={familyPermission} onChange={e => setFamilyPermission(e.target.checked)} className="mt-1 h-4 w-4 accent-[#1B3B5F]"/> Tengo autorización de la familia o de la persona legalmente facultada para compartir esta información públicamente.</label>
            <label className="mt-3 flex items-start gap-3 text-sm leading-relaxed text-[#43423E]"><input type="checkbox" checked={reviewed} onChange={e => setReviewed(e.target.checked)} className="mt-1 h-4 w-4 accent-[#1B3B5F]"/> Revisé el contenido, comprobé la fuente disponible y eliminé datos privados, rumores y acusaciones no verificadas.</label>
            {error && <p role="alert" className="mt-4 rounded-lg bg-[#F7ECE8] p-3 text-sm text-[#7A2F16]">{error}</p>}
            {saved && <p role="status" className="mt-4 rounded-lg bg-[#EAF1ED] p-3 text-sm text-[#2F523E]">Acción completada en este dispositivo. Comprueba el destino antes de publicar.</p>}
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" onClick={saveDraft} className="min-h-11 rounded-lg border border-[#CFC9BC] px-4 py-2 text-sm font-semibold text-[#1B1E23] hover:bg-[#FAF8F4]">Guardar borrador</button>
              <button type="button" onClick={sharePost} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#1B3B5F] px-5 py-2 text-sm font-semibold text-white hover:bg-[#132B47]"><Share2 className="h-4 w-4"/> Preparar difusión</button>
              <button type="button" onClick={copyPost} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#CFC9BC] px-4 py-2 text-sm font-semibold text-[#1B1E23] hover:bg-[#FAF8F4]"><Copy className="h-4 w-4"/> {copied ? 'Copiado' : 'Copiar aviso'}</button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#5C5A55]">La opción de compartir abre las aplicaciones disponibles en tu dispositivo; no publica silenciosamente ni envía avisos a todas las redes. La publicación automática requiere cuentas institucionales autorizadas y conexión oficial con cada plataforma.</p>
            <div className="mt-6 border-t border-[#EAE5DC] pt-4">
              <div className="flex items-center justify-between gap-3"><h3 className="text-sm font-bold text-[#1B1E23]">Mis borradores en este dispositivo</h3><span className="text-xs text-[#5C5A55]">{drafts.length}</span></div>
              {drafts.length === 0 ? <p className="mt-2 text-xs text-[#5C5A55]">Aquí aparecerán los avisos que guardes para continuar después.</p> : (
                <ul className="mt-3 space-y-2">{drafts.map((draft) => <li key={draft.id} className="flex items-center justify-between gap-3 rounded-lg bg-[#FAF8F4] p-3"><div className="min-w-0"><p className="truncate text-xs font-semibold text-[#1B1E23]">{draft.post.split('\\n')[0]}</p><p className="mt-1 text-[10px] text-[#5C5A55]">{new Date(draft.createdAt).toLocaleString('es-MX')}</p></div><button type="button" onClick={() => { setKind(draft.kind); setStory(draft.post); setError('Borrador cargado en el texto. Revísalo antes de compartir.'); }} className="shrink-0 rounded-md border border-[#CFC9BC] px-3 py-2 text-xs font-semibold">Cargar</button></li>)}</ul>
              )}
            </div>
          </div>
        </div>

        <aside className="space-y-5 lg:col-span-5">
          <div className="sticky top-24 rounded-xl border border-[#DED9CE] bg-white p-5 sm:p-6">
            <p className="text-xs font-semibold tracking-wide text-[#5C5A55]">VISTA PREVIA</p>
            <h2 className="mt-2 font-serif text-2xl text-[#1B1E23]">Así se verá el aviso</h2>
            <pre className="mt-4 whitespace-pre-wrap break-words rounded-lg bg-[#FAF8F4] p-4 font-sans text-sm leading-relaxed text-[#1B1E23]">{post}</pre>
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#DED9CE] p-3 text-xs leading-relaxed text-[#5C5A55]"><AlertTriangle className="h-4 w-4 shrink-0 text-[#9A3F20]"/> No difundas coordenadas de posibles fosas, fotografías explícitas, nombres de sospechosos ni identificaciones sin confirmación oficial.</div>
          </div>
          <div className="rounded-xl border border-[#DED9CE] bg-[#EFECE6] p-5">
            <div className="flex items-center gap-2 font-semibold text-[#1B1E23]"><MapPin className="h-4 w-4"/> Si observas un posible sitio de inhumación</div>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#43423E]">
              <li>• No ingreses, excaves, muevas objetos ni confrontes a nadie.</li>
              <li>• Aléjate y evita divulgar la ubicación exacta públicamente.</li>
              <li>• Comunica la información a emergencias o a la autoridad competente desde un lugar seguro.</li>
              <li>• La IA puede ordenar reportes y contexto territorial; no puede confirmar una fosa mediante una imagen satelital ni identificar restos humanos.</li>
            </ul>
          </div>
          <div className="rounded-xl border border-[#C9D6E4] bg-[#EBF0F5] p-5">
            <div className="flex items-center gap-2 font-semibold text-[#1B3B5F]"><CheckCircle2 className="h-4 w-4"/> La regla de esta comunidad</div>
            <p className="mt-2 text-sm leading-relaxed text-[#43423E]">Dar visibilidad sin exponer. Escuchar sin juzgar. Investigar sin fabricar certezas. Cada pista merece cuidado y cada familia merece respeto.</p>
          </div>
        </aside>
      </section>
    </div>
  );
}
