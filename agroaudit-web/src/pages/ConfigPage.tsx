import { useEffect, useMemo, useState } from 'react'
import { doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore'
import { db } from '../services/firebase'
import type { ConfigSistema, PreciosMatrix } from '../types/agroaudit'
import { formatDateTimeLocal, formatTamanoLabel, parseFirestoreDate } from '../utils/formatters'

type DraftConfig = {
  nivel_auditoria: 1 | 2 | 3
  max_fotos_sorpresa: string
  tiempo_limite_seg: string
  prob_grande: string
  prob_mediano: string
  prob_pequeno: string
  precios_json: string
  ultima_actualizacion: string
}

const DEFAULT_MATRIX: PreciosMatrix = {
  MAQUENO: { G: 9, M: 5, P: 2 },
  VERDE: { G: 3, M: 1.5 },
  SEDA: { G: 3, M: 2, P: 1 },
  ORITO: { U: 1 },
}

const emptyDraft = (): DraftConfig => ({
  nivel_auditoria: 2,
  max_fotos_sorpresa: '0',
  tiempo_limite_seg: '60',
  prob_grande: '2',
  prob_mediano: '8',
  prob_pequeno: '15',
  precios_json: JSON.stringify(DEFAULT_MATRIX),
  ultima_actualizacion: '',
})

const parseMatrix = (value: string): { matrix: PreciosMatrix | null; error: string | null } => {
  try {
    const parsed = JSON.parse(value) as unknown
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { matrix: null, error: 'El campo precios_json no tiene una estructura válida.' }
    }
    const matrix: PreciosMatrix = {}
    for (const [producto, sizes] of Object.entries(parsed as Record<string, unknown>)) {
      if (!sizes || typeof sizes !== 'object' || Array.isArray(sizes)) {
        return { matrix: null, error: `El producto ${producto} debe contener un objeto de tamaños.` }
      }
      matrix[producto] = {}
      for (const [tamano, precio] of Object.entries(sizes as Record<string, unknown>)) {
        const num = Number(precio)
        if (!Number.isFinite(num) || num < 0) {
          return { matrix: null, error: `El precio de ${producto} / ${tamano} no es válido.` }
        }
        matrix[producto][tamano] = num
      }
    }
    return { matrix, error: null }
  } catch {
    return { matrix: null, error: 'No se pudo leer precios_json: el JSON está mal formado.' }
  }
}

export function ConfigPage() {
  const [draft, setDraft] = useState<DraftConfig>(emptyDraft)
  const [serverDraft, setServerDraft] = useState<DraftConfig>(emptyDraft)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [status, setStatus] = useState<{ kind: 'success' | 'error' | 'info'; text: string } | null>(
    null
  )

  const matrixResult = useMemo(() => parseMatrix(draft.precios_json), [draft.precios_json])
  const hasParseError = Boolean(matrixResult.error)

  const syncFromSnapshot = (config: ConfigSistema) => {
    const next: DraftConfig = {
      nivel_auditoria: config.nivel_auditoria,
      max_fotos_sorpresa: String(config.max_fotos_sorpresa),
      tiempo_limite_seg: String(config.tiempo_limite_seg),
      prob_grande: String(Number((config.prob_grande * 100).toFixed(2))),
      prob_mediano: String(Number((config.prob_mediano * 100).toFixed(2))),
      prob_pequeno: String(Number((config.prob_pequeno * 100).toFixed(2))),
      precios_json: config.precios_json,
      ultima_actualizacion: config.ultima_actualizacion,
    }
    setDraft(next)
    setServerDraft(next)
  }

  useEffect(() => {
    const ref = doc(db, 'configuracion', 'sistema')
    const unsubscribe = onSnapshot(
      ref,
      (snapshot) => {
        if (!snapshot.exists()) {
          setLoading(false)
          setStatus({
            kind: 'error',
            text: 'No existe el documento /configuracion/sistema en Firestore.',
          })
          return
        }
        if (!dirty) syncFromSnapshot(snapshot.data() as ConfigSistema)
        setLoading(false)
      },
      (error) => {
        setLoading(false)
        setStatus({
          kind: 'error',
          text: `No se pudo sincronizar la configuración remota: ${error.message}`,
        })
      }
    )
    return unsubscribe
  }, [dirty])

  const reload = async () => {
    setStatus(null)
    const snapshot = await getDoc(doc(db, 'configuracion', 'sistema'))
    if (!snapshot.exists()) {
      setStatus({ kind: 'error', text: 'No se encontró la configuración remota.' })
      return
    }
    syncFromSnapshot(snapshot.data() as ConfigSistema)
    setDirty(false)
    setStatus({ kind: 'info', text: 'Configuración recargada desde Firestore.' })
  }

  const updateField = <K extends keyof DraftConfig>(key: K, value: DraftConfig[K]) => {
    setDraft((current) => ({ ...current, [key]: value }))
    setDirty(true)
    setStatus(null)
  }

  const validate = (): string | null => {
    const ints = [
      ['max_fotos_sorpresa', draft.max_fotos_sorpresa, 0, 20],
      ['tiempo_limite_seg', draft.tiempo_limite_seg, 5, 300],
    ] as const
    for (const [label, value, min, max] of ints) {
      const num = Number(value)
      if (!Number.isInteger(num) || num < min || num > max) {
        return `${label} debe ser un entero entre ${min} y ${max}.`
      }
    }
    const probs = [
      ['prob_grande', draft.prob_grande],
      ['prob_mediano', draft.prob_mediano],
      ['prob_pequeno', draft.prob_pequeno],
    ] as const
    for (const [label, value] of probs) {
      const pct = Number(value)
      if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
        return `${label} debe ser un porcentaje entre 0 y 100.`
      }
    }
    const matrixError = parseMatrix(draft.precios_json).error
    if (matrixError) return matrixError
    return null
  }

  const save = async () => {
    const error = validate()
    if (error) {
      setStatus({ kind: 'error', text: error })
      return
    }
    const parsed = parseMatrix(draft.precios_json)
    if (!parsed.matrix) {
      setStatus({ kind: 'error', text: parsed.error ?? 'precios_json inválido.' })
      return
    }
    setSaving(true)
    try {
      const payload: ConfigSistema = {
        nivel_auditoria: draft.nivel_auditoria,
        max_fotos_sorpresa: Number(draft.max_fotos_sorpresa),
        tiempo_limite_seg: Number(draft.tiempo_limite_seg),
        prob_grande: Number((Number(draft.prob_grande) / 100).toFixed(4)),
        prob_mediano: Number((Number(draft.prob_mediano) / 100).toFixed(4)),
        prob_pequeno: Number((Number(draft.prob_pequeno) / 100).toFixed(4)),
        precios_json: JSON.stringify(parsed.matrix),
        ultima_actualizacion: new Date().toISOString(),
      }
      await setDoc(doc(db, 'configuracion', 'sistema'), payload, { merge: true })
      setServerDraft({
        ...draft,
        ultima_actualizacion: payload.ultima_actualizacion,
        precios_json: payload.precios_json,
      })
      setDraft((current) => ({
        ...current,
        ultima_actualizacion: payload.ultima_actualizacion,
        precios_json: payload.precios_json,
      }))
      setDirty(false)
      setStatus({
        kind: 'success',
        text: 'Configuración guardada. Ya está disponible para sincronización en el APK.',
      })
    } catch (error) {
      const message =
        error instanceof Error && error.message.includes('permission-denied')
          ? 'No tienes permisos para guardar esta configuración (permission-denied).'
          : 'No se pudo guardar la configuración remota.'
      setStatus({ kind: 'error', text: message })
    } finally {
      setSaving(false)
    }
  }

  const discard = () => {
    setDraft(serverDraft)
    setDirty(false)
    setStatus({ kind: 'info', text: 'Cambios descartados y restaurados desde el servidor.' })
  }

  const matrix = matrixResult.matrix ?? {}
  const updatedAt = formatDateTimeLocal(parseFirestoreDate(draft.ultima_actualizacion))

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Configuración remota
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Última actualización en servidor: <span className="font-medium text-slate-700">{updatedAt}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={reload}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Recargar
          </button>
          <button
            type="button"
            onClick={discard}
            disabled={!dirty || saving}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Descartar cambios
          </button>
          <button
            type="button"
            onClick={save}
            disabled={!dirty || saving || loading}
            className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? 'Guardando…' : 'Guardar configuración'}
          </button>
        </div>
      </header>

      {status && (
        <div
          className={`rounded-2xl border px-4 py-3 text-sm font-medium ${
            status.kind === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : status.kind === 'error'
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-sky-200 bg-sky-50 text-sky-800'
          }`}
        >
          {status.text}
        </div>
      )}

      {hasParseError && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {matrixResult.error}
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-slate-900">1. Nivel de auditoría</h3>
          <p className="text-xs text-slate-500">
            Define la intensidad de controles sorpresa aplicados en campo.
          </p>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {[
            { level: 1 as const, title: 'Nivel 1 — Bajo', desc: 'Auditoría mínima' },
            { level: 2 as const, title: 'Nivel 2 — Estándar', desc: 'Operación normal' },
            { level: 3 as const, title: 'Nivel 3 — Estricto', desc: 'Máxima vigilancia' },
          ].map((item) => {
            const active = draft.nivel_auditoria === item.level
            return (
              <button
                key={item.level}
                type="button"
                onClick={() => updateField('nivel_auditoria', item.level)}
                className={`rounded-2xl border p-4 text-left transition ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                    : 'border-slate-200 bg-slate-50/50 text-slate-900 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{item.title}</span>
                  {active && (
                    <span className="rounded-full bg-emerald-400 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-950">
                      Activo
                    </span>
                  )}
                </div>
                <div className={`mt-1 text-sm ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                  {item.desc}
                </div>
              </button>
            )
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-slate-900">
            2. Parámetros de auditoría sorpresa
          </h3>
          <p className="text-xs text-slate-500">
            Límites de captura y probabilidades por tamaño enviadas al dispositivo móvil.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <Field
            label="Máx. fotos sorpresa"
            value={draft.max_fotos_sorpresa}
            onChange={(value) => updateField('max_fotos_sorpresa', value)}
            min={0}
            max={20}
            step={1}
          />
          <Field
            label="Tiempo límite (seg)"
            value={draft.tiempo_limite_seg}
            onChange={(value) => updateField('tiempo_limite_seg', value)}
            min={5}
            max={300}
            step={1}
          />
          <PercentField
            label="Prob. grande"
            value={draft.prob_grande}
            onChange={(value) => updateField('prob_grande', value)}
          />
          <PercentField
            label="Prob. mediano"
            value={draft.prob_mediano}
            onChange={(value) => updateField('prob_mediano', value)}
          />
          <PercentField
            label="Prob. pequeño"
            value={draft.prob_pequeno}
            onChange={(value) => updateField('prob_pequeno', value)}
          />
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-slate-900">3. Matriz de precios (USD)</h3>
          <p className="text-xs text-slate-500">
            Tarifas unitarias por racimo serializadas en <code className="font-mono">precios_json</code>.
          </p>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {Object.entries(matrix).map(([producto, tamaños]) => (
            <div key={producto} className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
              <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-900">
                {producto}
              </h4>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {Object.entries(tamaños).map(([tamano, precio]) => (
                  <label key={tamano} className="space-y-1.5">
                    <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {formatTamanoLabel(tamano)}
                    </span>
                    <div className="relative">
                      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-slate-400">
                        $
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="0.05"
                        value={precio}
                        onChange={(e) => {
                          const next = Number(e.target.value)
                          setDraft((current) => ({
                            ...current,
                            precios_json: JSON.stringify({
                              ...(parseMatrix(current.precios_json).matrix ?? {}),
                              [producto]: { ...tamaños, [tamano]: next },
                            }),
                          }))
                          setDirty(true)
                          setStatus(null)
                        }}
                        className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-7 pr-3 text-sm tabular-nums text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                      />
                    </div>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

function Field({
  label,
  value,
  onChange,
  min,
  max,
  step,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  min: number
  max: number
  step: number
}) {
  return (
    <label className="space-y-1.5">
      <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </span>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      />
    </label>
  )
}

function PercentField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  const decimal = Number(value) / 100
  return (
    <label className="space-y-1.5">
      <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </span>
      <div className="relative">
        <input
          type="number"
          min={0}
          max={100}
          step={0.5}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-3 pr-8 text-sm tabular-nums text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-slate-400">
          %
        </span>
      </div>
      <span className="block text-xs tabular-nums text-slate-500">
        Valor guardado: {Number.isFinite(decimal) ? Number(decimal.toFixed(4)) : 0}
      </span>
    </label>
  )
}