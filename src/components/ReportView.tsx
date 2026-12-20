import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowUpRight,
  CheckCircle2,
  Cloud,
  Lock,
  LogOut,
  Trash2,
} from 'lucide-react';
import { MEXICO_STATES } from '../data/faroData';
import { useFirebaseAuth } from '../context/FirebaseProvider';
import {
  archiveChecklistDraft,
  createChecklistDraft,
  fetchChecklistDrafts,
  removeChecklistDraft,
  type CloudChecklistDraft,
} from '../lib/faroRepository';
import {
  createLocalFolio,
  detectSensitiveDataWarnings,
  validateChecklistInput,
  type SavedChecklistDraft,
} from '../utils/faroLogic';

const STORAGE_KEY = 'faro_mexico_checklist_drafts_v1';

const DOCUMENT_OPTIONS = [
  'Fotografía reciente y clara',
  'Identificación oficial o CURP (resguardada por la familia)',
  'Descripción de vestimenta y señas particulares',
  'Última fecha, hora y lugar aproximado de referencia',
  'Comprobante o folio de reporte inicial CNB / fiscalía',
  'Lista de contactos oficiales de seguimiento',
];

function loadLocalDrafts(): SavedChecklistDraft[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function ReportView() {
  const { user, authReady, authBusy, authError, signInWithGoogle, signOutUser } = useFirebaseAuth();

  const [aliasTitle, setAliasTitle] = useState('');
  const [state, setState] = useState('');
  const [municipality, setMunicipality] = useState('');
  const [approximateDate, setApproximateDate] = useState('');
  const [documentsReady, setDocumentsReady] = useState<string[]>([
    'Fotografía reciente y clara',
  ]);
  const [notes, setNotes] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedFolio, setSubmittedFolio] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [localDrafts, setLocalDrafts] = useState<SavedChecklistDraft[]>([]);
  const [cloudDrafts, setCloudDrafts] = useState<CloudChecklistDraft[]>([]);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);

  const isCloudMode = Boolean(user && user.emailVerified);

  useEffect(() => {
    setLocalDrafts(loadLocalDrafts());
  }, []);

  const refreshCloudDrafts = useCallback(async () => {
    if (!authReady || !user || !user.emailVerified) {
      setCloudDrafts([]);
      return;
    }
    setLoadingCloud(true);
    setCloudError(null);
    try {
      const items = await fetchChecklistDrafts(user.uid);
      setCloudDrafts(items);
    } catch {
      setCloudError('No se pudieron cargar tus carpetas en la nube. Tus borradores locales siguen seguros.');
    } finally {
      setLoadingCloud(false);
    }
  }, [authReady, user]);

  useEffect(() => {
    void refreshCloudDrafts();
  }, [refreshCloudDrafts]);

  const liveWarnings = detectSensitiveDataWarnings(`${aliasTitle} ${notes}`);

  const toggleDocument = (doc: string) => {
    setDocumentsReady((prev) =>
      prev.includes(doc) ? prev.filter((d) => d !== doc) : [...prev, doc]
    );
  };

  const handleSaveDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedFolio(null);
    setCloudError(null);

    const validation = validateChecklistInput({
      aliasTitle,
      state,
      municipality,
      approximateDate,
      documentsReady,
      notes,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    const stObj = MEXICO_STATES.find((s) => s.name === state);
    const folio = createLocalFolio(stObj?.code ?? 'MX');

    if (isCloudMode && user) {
      setSaving(true);
      try {
        await createChecklistDraft(user.uid, {
          folio,
          aliasTitle: aliasTitle.trim() || 'Reporte en preparación',
          state: state || 'Por confirmar',
          municipality: municipality.trim() || 'Por confirmar',
          approximateDate: approximateDate || 'Por confirmar',
          documentsReady,
          notes,
        });
        await refreshCloudDrafts();
        setSubmittedFolio(folio);
        setAliasTitle('');
        setMunicipality('');
        setApproximateDate('');
        setNotes('');
      } catch {
        setCloudError('No fue posible guardar en Firebase. Intenta de nuevo o guarda en local cerrando sesión.');
      } finally {
        setSaving(false);
      }
      return;
    }

    const newDraft: SavedChecklistDraft = {
      id: `${Date.now()}`,
      folio,
      aliasTitle: aliasTitle.trim() || 'Reporte en preparación',
      state: state || 'Por confirmar',
      municipality: municipality.trim() || 'Por confirmar',
      approximateDate: approximateDate || 'Por confirmar',
      documentsReady,
      notes: notes.trim(),
      createdAt: new Date().toLocaleDateString('es-MX', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }),
    };

    const next = [newDraft, ...localDrafts];
    setLocalDrafts(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota failure
    }

    setSubmittedFolio(folio);
    setAliasTitle('');
    setMunicipality('');
    setApproximateDate('');
    setNotes('');
  };

  const handleDeleteLocalDraft = (id: string) => {
    const next = localDrafts.filter((d) => d.id !== id);
    setLocalDrafts(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleArchiveCloudDraft = async (draftId: string) => {
    if (!user || !user.emailVerified) return;
    try {
      await archiveChecklistDraft(user.uid, draftId);
      setCloudDrafts((prev) =>
        prev.map((d) => (d.id === draftId ? { ...d, status: 'archived' } : d))
      );
    } catch {
      setCloudError('No fue posible archivar este borrador.');
    }
  };

  const handleDeleteCloudDraft = async (draftId: string) => {
    if (!user || !user.emailVerified) return;
    try {
      await removeChecklistDraft(user.uid, draftId);
      setCloudDrafts((prev) => prev.filter((d) => d.id !== draftId));
    } catch {
      setCloudError('No fue posible eliminar este borrador.');
    }
  };

  return (
    <div className="bg-[#FAF8F4] pb-20">
      <section className="border-b border-[#DED9CE] bg-white py-12 lg:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium text-[#5C5A55]">
            SOSmx · APOYO A FAMILIAS · Orientación segura y canales oficiales
          </p>
          <h1 className="mt-3 max-w-3xl font-serif text-4xl font-medium leading-tight tracking-tight text-[#1B1E23]">
            Comienza a organizar la búsqueda, a tu ritmo
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#43423E]">
            No necesitas tener todos los datos ni reunir documentos para empezar. Cuéntanos lo que sabes, guarda un borrador y complétalo cuando puedas. Este espacio organiza información: no envía automáticamente un reporte a las autoridades.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <a
              href="https://cnbreporteinicial.segob.gob.mx/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col justify-between rounded-lg border border-[#1B3B5F] bg-[#1B3B5F] p-5 text-white transition-colors hover:bg-[#132B47]"
            >
              <span className="text-xs opacity-85">Federal · En línea</span>
              <span className="mt-2 inline-flex items-center justify-between font-serif text-lg font-medium">
                Reporte Inicial CNB
                <ArrowUpRight className="h-4 w-4 shrink-0" />
              </span>
            </a>

            <div className="flex flex-col justify-between rounded-lg border border-[#DED9CE] bg-[#FAF8F4] p-5">
              <span className="text-xs text-[#5C5A55]">Urgencias inmediatas</span>
              <span className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#9A3F20]">
                911
              </span>
            </div>

            <div className="flex flex-col justify-between rounded-lg border border-[#DED9CE] bg-[#FAF8F4] p-5">
              <span className="text-xs text-[#5C5A55]">Denuncia anónima</span>
              <span className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#1B1E23]">
                089
              </span>
            </div>

            <a
              href="https://consultapublicarnpdno.segob.gob.mx/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col justify-between rounded-lg border border-[#DED9CE] bg-[#FAF8F4] p-5 transition-colors hover:border-[#1B3B5F]"
            >
              <span className="text-xs text-[#5C5A55]">Consulta pública</span>
              <span className="mt-2 inline-flex items-center justify-between font-serif text-lg font-medium text-[#1B3B5F]">
                RNPDNO SEGOB
                <ArrowUpRight className="h-4 w-4 shrink-0" />
              </span>
            </a>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Optional Cloud Sync Banner */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#DED9CE] bg-white px-5 py-4">
          <div className="flex items-start gap-3">
            <Cloud className="mt-0.5 h-4 w-4 shrink-0 text-[#1B3B5F]" />
            <div>
              <p className="text-sm font-medium text-[#1B1E23]">
                {isCloudMode
                  ? `Respaldo privado en Firebase activo (${user?.displayName || user?.email})`
                  : 'Modo local sin registro · Respaldo opcional con Google'}
              </p>
              <p className="text-xs text-[#5C5A55]">
                {isCloudMode
                  ? 'Tus listas se guardan en tu espacio privado protegido; nadie más puede consultarlas.'
                  : 'Puedes usar el organizador gratis sin iniciar sesión, o conectar tu cuenta de Google para sincronizar entre dispositivos.'}
              </p>
            </div>
          </div>

          {user ? (
            <button
              type="button"
              onClick={() => void signOutUser()}
              disabled={authBusy}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#DED9CE] px-3.5 py-1.5 text-xs font-medium text-[#1B1E23] hover:bg-[#EFECE6] cursor-pointer whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              Cerrar sesión
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              disabled={authBusy}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#1B3B5F] px-3.5 py-1.5 text-xs font-medium text-[#1B3B5F] hover:bg-[#EBF0F5] cursor-pointer whitespace-nowrap"
            >
              <Cloud className="h-3.5 w-3.5" />
              Sincronizar con Google
            </button>
          )}
        </div>

        {(authError || cloudError) && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-2 rounded-md border border-[#D9B6A8] bg-[#F7ECE8] p-3.5 text-xs text-[#7A2F16]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{authError || cloudError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Checklist Organizer Form */}
          <div className="rounded-lg border border-[#DED9CE] bg-white p-6 sm:p-8 lg:col-span-7">
            <div className="flex items-start gap-2.5">
              <Lock className="mt-1 h-4 w-4 shrink-0 text-[#1B3B5F]" />
              <div>
                <h2 className="font-serif text-2xl font-medium text-[#1B1E23]">
                  Preparador de carpeta documental
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#5C5A55]">
                  {isCloudMode
                    ? 'Se guarda de forma privada en tu cuenta de Firebase.'
                    : 'Se guarda únicamente en tu navegador (localStorage).'}
                </p>
              </div>
            </div>

            {submittedFolio && (
              <div
                role="status"
                className="mt-5 flex items-start gap-2.5 rounded-md border border-[#B8D0C2] bg-[#EAF1ED] p-4 text-sm text-[#1E3B2B]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2F523E]" />
                <div>
                  <p className="font-medium">
                    Borrador guardado {isCloudMode ? 'en tu espacio privado en la nube' : 'localmente'} con referencia{' '}
                    <span className="font-mono">{submittedFolio}</span>.
                  </p>
                  <p className="mt-0.5 text-xs">
                    Este código es solo para tu organización personal; no sustituye un folio oficial de CNB o fiscalía.
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={(e) => void handleSaveDraft(e)} noValidate className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="draft-alias"
                  className="block text-sm font-medium text-[#1B1E23]"
                >
                  ¿Cómo quieres identificar este borrador? (opcional)
                </label>
                <input
                  id="draft-alias"
                  type="text"
                  maxLength={120}
                  value={aliasTitle}
                  onChange={(e) => {
                    setAliasTitle(e.target.value);
                    if (errors.aliasTitle) setErrors((p) => ({ ...p, aliasTitle: '' }));
                  }}
                  placeholder="Ej. Mi hermano / caso de mi familia / una persona que busco"
                  aria-invalid={Boolean(errors.aliasTitle)}
                  className="mt-1.5 w-full rounded-md border border-[#CFC9BC] px-3.5 py-2.5 text-sm text-[#1B1E23] focus:border-[#1B3B5F] focus:outline-none focus:ring-1 focus:ring-[#1B3B5F]"
                />
                {errors.aliasTitle && (
                  <p role="alert" className="mt-1 text-xs font-medium text-[#9A3F20]">
                    {errors.aliasTitle}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="draft-state"
                    className="block text-sm font-medium text-[#1B1E23]"
                  >
                    Entidad (si la conoces)
                  </label>
                  <select
                    id="draft-state"
                    value={state}
                    onChange={(e) => {
                      setState(e.target.value);
                      if (errors.state) setErrors((p) => ({ ...p, state: '' }));
                    }}
                    className="mt-1.5 w-full rounded-md border border-[#CFC9BC] bg-white px-3 py-2.5 text-sm text-[#1B1E23] focus:border-[#1B3B5F] focus:outline-none focus:ring-1 focus:ring-[#1B3B5F]"
                  >
                    <option value="">Seleccionar…</option>
                    {MEXICO_STATES.map((st) => (
                      <option key={st.code} value={st.name}>
                        {st.name}
                      </option>
                    ))}
                  </select>
                  {errors.state && (
                    <p role="alert" className="mt-1 text-xs font-medium text-[#9A3F20]">
                      {errors.state}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="draft-municipality"
                    className="block text-sm font-medium text-[#1B1E23]"
                  >
                    Municipio (si lo conoces)
                  </label>
                  <input
                    id="draft-municipality"
                    type="text"
                    maxLength={80}
                    value={municipality}
                    onChange={(e) => {
                      setMunicipality(e.target.value);
                      if (errors.municipality) setErrors((p) => ({ ...p, municipality: '' }));
                    }}
                    placeholder="Ej. Monterrey"
                    aria-invalid={Boolean(errors.municipality)}
                    className="mt-1.5 w-full rounded-md border border-[#CFC9BC] px-3 py-2.5 text-sm text-[#1B1E23] focus:border-[#1B3B5F] focus:outline-none focus:ring-1 focus:ring-[#1B3B5F]"
                  />
                  {errors.municipality && (
                    <p role="alert" className="mt-1 text-xs font-medium text-[#9A3F20]">
                      {errors.municipality}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="draft-date"
                    className="block text-sm font-medium text-[#1B1E23]"
                  >
                    Fecha aproximada (si la recuerdas)
                  </label>
                  <input
                    id="draft-date"
                    type="date"
                    value={approximateDate}
                    onChange={(e) => {
                      setApproximateDate(e.target.value);
                      if (errors.approximateDate) setErrors((p) => ({ ...p, approximateDate: '' }));
                    }}
                    aria-invalid={Boolean(errors.approximateDate)}
                    className="mt-1.5 w-full rounded-md border border-[#CFC9BC] px-3 py-2.5 text-sm text-[#1B1E23] focus:border-[#1B3B5F] focus:outline-none focus:ring-1 focus:ring-[#1B3B5F]"
                  />
                  {errors.approximateDate && (
                    <p role="alert" className="mt-1 text-xs font-medium text-[#9A3F20]">
                      {errors.approximateDate}
                    </p>
                  )}
                </div>
              </div>

              <fieldset>
                <legend className="text-sm font-medium text-[#1B1E23]">
                  Documentos ya reunidos
                </legend>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {DOCUMENT_OPTIONS.map((doc) => {
                    const checked = documentsReady.includes(doc);
                    return (
                      <label
                        key={doc}
                        className="flex items-start gap-2.5 rounded-md border border-[#EAE5DC] bg-[#FAF8F4] px-3 py-2.5 text-xs text-[#1B1E23] cursor-pointer hover:border-[#CFC9BC]"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleDocument(doc)}
                          className="mt-0.5 h-4 w-4 accent-[#1B3B5F]"
                        />
                        <span className="leading-snug">{doc}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div>
                <label
                  htmlFor="draft-notes"
                  className="block text-sm font-medium text-[#1B1E23]"
                >
                  Cuéntanos lo que recuerdas (opcional). Evita publicar teléfonos o domicilios.
                </label>
                <textarea
                  id="draft-notes"
                  rows={3}
                  maxLength={1000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Puedes escribirlo con tus palabras. Si no recuerdas una fecha o un lugar exacto, no pasa nada."
                  className="mt-1.5 w-full rounded-md border border-[#CFC9BC] px-3.5 py-2.5 text-sm text-[#1B1E23] focus:border-[#1B3B5F] focus:outline-none focus:ring-1 focus:ring-[#1B3B5F]"
                />
              </div>

              {liveWarnings.length > 0 && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-md border border-[#D9B6A8] bg-[#F7ECE8] p-3.5 text-xs text-[#7A2F16]"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <ul className="space-y-1">
                    {liveWarnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#1B3B5F] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#132B47] disabled:opacity-50 cursor-pointer"
              >
                {saving
                  ? 'Guardando…'
                  : isCloudMode
                  ? 'Guardar borrador privado'
                  : 'Guardar mi borrador'}
              </button>
            </form>
          </div>

          {/* Saved Drafts Panel */}
          <aside className="flex flex-col gap-6 lg:col-span-5">
            <div className="rounded-lg border border-[#DED9CE] bg-white p-6">
              <div className="flex items-baseline justify-between gap-2 border-b border-[#EAE5DC] pb-3">
                <h2 className="font-serif text-xl font-medium text-[#1B1E23]">
                  {isCloudMode ? 'Carpetas en Firebase' : 'Borradores guardados'}
                </h2>
                <span className="font-mono text-xs tabular-nums text-[#5C5A55]">
                  {isCloudMode ? cloudDrafts.length : localDrafts.length}{' '}
                  {(isCloudMode ? cloudDrafts.length : localDrafts.length) === 1
                    ? 'registro'
                    : 'registros'}
                </span>
              </div>

              {isCloudMode ? (
                loadingCloud ? (
                  <p className="mt-4 text-sm text-[#5C5A55]">Cargando carpetas…</p>
                ) : cloudDrafts.length === 0 ? (
                  <p className="mt-4 text-sm leading-relaxed text-[#5C5A55]">
                    Aún no tienes carpetas guardadas en tu espacio privado.
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-[#EAE5DC]">
                    {cloudDrafts.map((draft) => (
                      <li key={draft.id} className="py-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-mono text-xs text-[#1B3B5F]">
                              {draft.folio} · {draft.status === 'archived' ? 'Archivado' : 'Activo'}
                            </p>
                            <p className="mt-0.5 text-sm font-semibold text-[#1B1E23]">
                              {draft.aliasTitle}
                            </p>
                            <p className="mt-0.5 text-xs text-[#5C5A55]">
                              {draft.municipality}, {draft.state} · Ref. {draft.approximateDate}
                            </p>
                            <p className="mt-1.5 text-xs text-[#43423E]">
                              {draft.documentsReady.length} de {DOCUMENT_OPTIONS.length} documentos listos
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            {draft.status === 'active' && (
                              <button
                                type="button"
                                onClick={() => void handleArchiveCloudDraft(draft.id)}
                                aria-label={`Archivar ${draft.aliasTitle}`}
                                title="Archivar (bloquea ediciones)"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#5C5A55] transition-colors hover:bg-[#EFECE6] hover:text-[#1B3B5F] cursor-pointer"
                              >
                                <Archive className="h-4 w-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleDeleteCloudDraft(draft.id)}
                              aria-label={`Eliminar borrador ${draft.aliasTitle}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#5C5A55] transition-colors hover:bg-[#F7ECE8] hover:text-[#9A3F20] cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )
              ) : localDrafts.length === 0 ? (
                <p className="mt-4 text-sm leading-relaxed text-[#5C5A55]">
                  Aún no has guardado listas locales en este navegador. Al completar el formulario podrás conservar tus pendientes de documentación.
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-[#EAE5DC]">
                  {localDrafts.map((draft) => (
                    <li key={draft.id} className="py-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-mono text-xs text-[#1B3B5F]">{draft.folio}</p>
                          <p className="mt-0.5 text-sm font-semibold text-[#1B1E23]">
                            {draft.aliasTitle}
                          </p>
                          <p className="mt-0.5 text-xs text-[#5C5A55]">
                            {draft.municipality}, {draft.state} · Ref. {draft.approximateDate}
                          </p>
                          <p className="mt-1.5 text-xs text-[#43423E]">
                            {draft.documentsReady.length} de {DOCUMENT_OPTIONS.length} documentos listos
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteLocalDraft(draft.id)}
                          aria-label={`Eliminar borrador ${draft.aliasTitle}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#5C5A55] transition-colors hover:bg-[#F7ECE8] hover:text-[#9A3F20] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-lg border border-[#DED9CE] bg-[#EFECE6]/70 p-6">
              <h3 className="font-serif text-lg font-medium text-[#1B1E23]">
                Protocolo ante posibles hallazgos
              </h3>
              <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#43423E]">
                <li>· <strong>No acudir sin acompañamiento oficial</strong> ni manipular el terreno para evitar riesgos físicos y alteración de indicios.</li>
                <li>· <strong>No publicar coordenadas</strong> ni fotografías sensibles en redes sociales o portales abiertos.</li>
                <li>· Canalizar cualquier indicio mediante <strong>911, 089 (anónimo)</strong>, la fiscalía correspondiente o la comisión local de búsqueda.</li>
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
