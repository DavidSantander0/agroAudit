import { useMemo, useState } from 'react'
import { Wifi } from 'lucide-react'
import { VentaDetailModal } from '../components/VentaDetailModal'
import { detectarAnomalias } from '../utils/anomalyDetector'
import {
  formatCurrency,
  formatDateTimeLocal,
  formatDuration,
  parseFirestoreDate,
} from '../utils/formatters'
import type { AnomaliaDetectada, VentaDoc } from '../types/agroaudit'

const isTranscripcionAnomalia = (anomalia: AnomaliaDetectada) =>
  anomalia.codigo.toLowerCase().includes('rapido') ||
  anomalia.codigo.toLowerCase().includes('transcripcion') ||
  anomalia.titulo.toLowerCase().includes('transcripción')

export function MonitorPage({
  ventas,
  loading,
  error,
  lastUpdated,
}: {
  ventas: VentaDoc[]
  loading: boolean
  error: string | null
  lastUpdated: Date | null
}) {
  const [selected, setSelected] = useState<VentaDoc | null>(null)
  const [soloAnomalias, setSoloAnomalias] = useState(false)

  const filtered = useMemo(
    () => ventas.filter((v) => !soloAnomalias || detectarAnomalias(v).length > 0),
    [soloAnomalias, ventas]
  )

  const kpis = useMemo(
    () => ({
      ventas: filtered.length,
      racimos: filtered.reduce((s, v) => s + v.total_racimos, 0),
      monto: filtered.reduce((s, v) => s + v.monto_total, 0),
      anomalias: filtered.filter((v) => detectarAnomalias(v).length > 0).length,
    }),
    [filtered]
  )

  return (
    <div className="space-y-4 sm:space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-2.5">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            Monitor en vivo
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Auditoría en tiempo real de lotes, duración de compra y evidencias.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
          <Wifi className="h-3.5 w-3.5" />
          <span>{loading ? 'Conectando…' : 'En vivo'}</span>
          {lastUpdated ? (
            <span className="hidden text-emerald-600/80 sm:inline">
              · {formatDateTimeLocal(lastUpdated)}
            </span>
          ) : null}
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Kpi label="Ventas" value={String(kpis.ventas)} />
        <Kpi label="Racimos" value={String(kpis.racimos)} />
        <Kpi label="Monto (USD)" value={formatCurrency(kpis.monto)} tone="emerald" />
        <Kpi
          label="Con alertas"
          value={String(kpis.anomalias)}
          tone={kpis.anomalias > 0 ? 'red' : 'default'}
        />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-slate-900">Registro de lotes</h3>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 sm:text-sm">
            <input
              checked={soloAnomalias}
              className="h-4 w-4 rounded border-slate-300 accent-emerald-600"
              onChange={(e) => setSoloAnomalias(e.target.checked)}
              type="checkbox"
            />
            Solo con anomalías
          </label>
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Vista móvil: tarjetas verticales sin scroll horizontal */}
        <div className="mt-4 space-y-3 md:hidden">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-400">
              {loading
                ? 'Cargando lotes…'
                : 'No existen ventas registradas con el filtro actual.'}
            </div>
          ) : (
            filtered.map((v) => {
              const anomalies = detectarAnomalias(v)
              return (
                <article
                  key={v.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/50 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {v.nombre_comprador}
                      </p>
                      <p className="mt-0.5 text-xs tabular-nums text-slate-500">
                        {formatDateTimeLocal(parseFirestoreDate(v.fecha_creacion))}
                      </p>
                    </div>
                    <p className="shrink-0 text-base font-semibold tabular-nums text-emerald-700">
                      {formatCurrency(v.monto_total)}
                    </p>
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-slate-200/80 bg-white p-2.5 text-center">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        Racimos
                      </p>
                      <p className="mt-0.5 text-sm font-semibold tabular-nums text-slate-900">
                        {v.total_racimos}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        Duración
                      </p>
                      <p className="mt-0.5 text-xs font-semibold tabular-nums text-slate-900">
                        {v.duracion_conteo_seg <= 0 ? (
                          <span className="text-slate-400">0s</span>
                        ) : (
                          formatDuration(v.duracion_conteo_seg)
                        )}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        Auditoría
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-slate-900">
                        N{v.nivel_auditoria} · {v.evidencias.length} ev.
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    {anomalies.length === 0 ? (
                      <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                        Sin anomalías
                      </span>
                    ) : (
                      anomalies.map((anomalia) => (
                        <span
                          key={anomalia.codigo}
                          title={anomalia.detalle}
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${
                            anomalia.severidad === 'alta'
                              ? 'bg-red-50 text-red-700 ring-red-600/20'
                              : anomalia.severidad === 'media'
                                ? 'bg-amber-50 text-amber-800 ring-amber-600/20'
                                : 'bg-sky-50 text-sky-700 ring-sky-600/20'
                          }`}
                        >
                          {isTranscripcionAnomalia(anomalia)
                            ? `Posible transcripción (${formatDuration(v.duracion_conteo_seg)})`
                            : anomalia.titulo}
                        </span>
                      ))
                    )}
                  </div>

                  <button
                    className="mt-3 w-full rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition active:bg-slate-800"
                    onClick={() => setSelected(v)}
                    type="button"
                  >
                    Ver detalle y fotos
                  </button>
                </article>
              )
            })
          )}
        </div>

        {/* Vista escritorio: tabla completa */}
        <div className="mt-4 hidden overflow-x-auto rounded-xl border border-slate-200 md:block">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr className="border-b border-slate-200">
                <th className="px-4 py-3">Fecha / Hora</th>
                <th className="px-4 py-3">Comprador</th>
                <th className="px-4 py-3 text-right">Racimos</th>
                <th className="px-4 py-3 text-right">Monto</th>
                <th className="px-4 py-3">Duración de compra</th>
                <th className="px-4 py-3">Auditoría</th>
                <th className="px-4 py-3">Evidencias</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3">Alertas</th>
                <th className="px-4 py-3 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-sm text-slate-400">
                    {loading
                      ? 'Cargando lotes…'
                      : 'No existen ventas registradas con el filtro actual.'}
                  </td>
                </tr>
              ) : (
                filtered.map((v) => {
                  const anomalies = detectarAnomalias(v)
                  return (
                    <tr key={v.id} className="transition hover:bg-slate-50">
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums text-slate-600">
                        {formatDateTimeLocal(parseFirestoreDate(v.fecha_creacion))}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">{v.nombre_comprador}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{v.total_racimos}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900">
                        {formatCurrency(v.monto_total)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                        {v.duracion_conteo_seg <= 0 ? (
                          <span className="text-slate-400">Sin registro (0s)</span>
                        ) : (
                          formatDuration(v.duracion_conteo_seg)
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-inset ring-slate-500/20">
                          Nivel {v.nivel_auditoria}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                        {v.foto_camion_url ? 'Camión +' : 'Sin camión ·'} {v.evidencias.length}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {anomalies.length > 0 ? (
                          <span className="inline-flex rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700 ring-1 ring-inset ring-red-600/20">
                            {anomalies.length === 1
                              ? '1 anomalía'
                              : `${anomalies.length} anomalías`}
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                            OK
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {anomalies.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {anomalies.map((anomalia) => (
                              <span
                                key={anomalia.codigo}
                                title={anomalia.detalle}
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                                  anomalia.severidad === 'alta'
                                    ? 'bg-red-50 text-red-700 ring-red-600/20'
                                    : anomalia.severidad === 'media'
                                      ? 'bg-amber-50 text-amber-800 ring-amber-600/20'
                                      : 'bg-sky-50 text-sky-700 ring-sky-600/20'
                                }`}
                              >
                                {isTranscripcionAnomalia(anomalia)
                                  ? `Posible transcripción (${formatDuration(v.duracion_conteo_seg)})`
                                  : anomalia.titulo}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800"
                          onClick={() => setSelected(v)}
                          type="button"
                        >
                          Ver detalle
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <VentaDetailModal venta={selected} onClose={() => setSelected(null)} />
    </div>
  )
}

const Kpi = ({
  label,
  value,
  tone = 'default',
}: {
  label: string
  value: string
  tone?: 'default' | 'emerald' | 'red'
}) => {
  const cardTone =
    tone === 'emerald'
      ? 'border-emerald-200 bg-emerald-50/50'
      : tone === 'red'
        ? 'border-red-200 bg-red-50/50'
        : 'border-slate-200 bg-white'
  const valueTone =
    tone === 'emerald'
      ? 'text-emerald-800'
      : tone === 'red'
        ? 'text-red-700'
        : 'text-slate-900'

  return (
    <div className={`rounded-2xl border p-3.5 shadow-xs sm:p-5 ${cardTone}`}>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">
        {label}
      </p>
      <p className={`mt-1.5 text-xl font-semibold tabular-nums sm:mt-2 sm:text-2xl ${valueTone}`}>
        {value}
      </p>
    </div>
  )
}