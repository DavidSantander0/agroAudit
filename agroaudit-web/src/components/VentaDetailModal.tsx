import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import type { AnomaliaDetectada, VentaDoc } from '../types/agroaudit'
import { detectarAnomalias } from '../utils/anomalyDetector'
import {
  formatCurrency,
  formatDateTimeLocal,
  formatDuration,
  formatTamanoLabel,
  parseFirestoreDate,
} from '../utils/formatters'

export function VentaDetailModal({
  venta,
  onClose,
}: {
  venta: VentaDoc | null
  onClose: () => void
}) {
  if (!venta) return null
  const anomalies = detectarAnomalias(venta)

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 backdrop-blur-[2px] sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-6xl overflow-y-auto rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:max-h-[90vh] sm:rounded-3xl">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 py-4 backdrop-blur sm:px-6">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700 sm:text-xs">
              Detalle de lote
            </p>
            <h2 className="mt-0.5 truncate text-lg font-semibold text-slate-900 sm:text-2xl">
              {venta.nombre_comprador}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              {formatDateTimeLocal(parseFirestoreDate(venta.fecha_creacion))} · Sync:{' '}
              {formatDateTimeLocal(parseFirestoreDate(venta.synced_at))}
            </p>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="shrink-0 rounded-xl border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-4 sm:p-6">
          {anomalies.length > 0 ? (
            <div className="flex flex-wrap gap-2">{anomalies.map(renderBadge)}</div>
          ) : (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
              Sin anomalías detectadas
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-4">
            <Stat label="Auditoría" value={`Nivel ${venta.nivel_auditoria}`} />
            <Stat
              label="Duración de compra"
              value={
                venta.duracion_conteo_seg <= 0 ? (
                  <span className="text-slate-400">Sin registro (0s)</span>
                ) : (
                  formatDuration(venta.duracion_conteo_seg)
                )
              }
            />
            <Stat label="Total racimos" value={String(venta.total_racimos)} />
            <Stat label="Monto total" value={formatCurrency(venta.monto_total)} />
          </div>

          {anomalies.length > 0 && (
            <div>
              <h3 className="mb-2.5 text-sm font-semibold text-slate-900 sm:text-base">
                Detalle de anomalías
              </h3>
              <div className="grid gap-2.5">
                {anomalies.map((anomalia) => (
                  <div
                    key={anomalia.codigo}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5"
                  >
                    <p className="text-sm font-semibold text-slate-900">{anomalia.titulo}</p>
                    <p className="mt-1 text-xs text-slate-600 sm:text-sm">{anomalia.detalle}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Detalles en móvil */}
          <div className="space-y-2.5 md:hidden">
            <h3 className="text-sm font-semibold text-slate-900">Productos ({venta.detalles.length})</h3>
            {venta.detalles.map((d, i) => (
              <div
                key={i}
                className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3 text-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-slate-900">
                    {d.producto} · {formatTamanoLabel(d.tamano)}
                  </p>
                  <p className="font-semibold tabular-nums text-emerald-700">
                    {formatCurrency(d.subtotal)}
                  </p>
                </div>
                <p className="mt-1 text-xs tabular-nums text-slate-600">
                  {d.cantidad_total} racimos × {formatCurrency(d.precio_unitario)}
                </p>
                <p className="mt-1 font-mono text-[11px] text-slate-500">
                  Secuencia: {d.secuencia.join(' + ')}
                </p>
              </div>
            ))}
          </div>

          {/* Detalles en escritorio */}
          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 md:block">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr className="border-b border-slate-200">
                  <th className="px-4 py-3">Producto</th>
                  <th className="px-4 py-3">Tamaño</th>
                  <th className="px-4 py-3">Secuencia</th>
                  <th className="px-4 py-3 text-right">Cantidad</th>
                  <th className="px-4 py-3 text-right">Precio</th>
                  <th className="px-4 py-3 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {venta.detalles.map((d, i) => (
                  <tr key={i} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{d.producto}</td>
                    <td className="px-4 py-3 text-slate-700">{formatTamanoLabel(d.tamano)}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {d.secuencia.join(' + ')}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{d.cantidad_total}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                      {formatCurrency(d.precio_unitario)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900">
                      {formatCurrency(d.subtotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <MediaCard title="Foto del camión" url={venta.foto_camion_url} />
            <div>
              <h3 className="mb-2.5 text-sm font-semibold text-slate-900 sm:text-base">
                Evidencias sorpresa ({venta.evidencias.length})
              </h3>
              {venta.evidencias.length === 0 ? (
                <div className="flex h-48 items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-sm text-slate-400 sm:h-72">
                  Sin evidencias sorpresa registradas
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {venta.evidencias.map((e) => (
                    <div
                      key={e.id_evidencia}
                      className="rounded-2xl border border-slate-200 bg-white p-3"
                    >
                      {e.foto_url ? (
                        <a href={e.foto_url} target="_blank" rel="noreferrer">
                          <img
                            src={e.foto_url}
                            alt={`${e.producto} ${e.tamano}`}
                            className="mb-2.5 h-44 w-full rounded-xl object-cover sm:h-36"
                          />
                        </a>
                      ) : (
                        <div className="mb-2.5 flex h-36 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-400">
                          Sin imagen
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900">
                          {e.producto} · {formatTamanoLabel(e.tamano)}
                        </p>
                        {e.alerta_sospecha > 0 && (
                          <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-inset ring-red-600/20">
                            Sospecha
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        Ingresado: {e.valor_ingresado} · Respuesta:{' '}
                        {e.tiempo_respuesta_seg != null
                          ? formatDuration(e.tiempo_respuesta_seg)
                          : 'N/A'}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {formatDateTimeLocal(parseFirestoreDate(e.fecha_captura))}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

const renderBadge = (a: AnomaliaDetectada) => (
  <span
    key={a.codigo}
    title={a.detalle}
    className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
      a.severidad === 'alta'
        ? 'bg-red-50 text-red-700 ring-red-600/20'
        : a.severidad === 'media'
          ? 'bg-amber-50 text-amber-800 ring-amber-600/20'
          : 'bg-sky-50 text-sky-700 ring-sky-600/20'
    }`}
  >
    {a.titulo}
  </span>
)

const Stat = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:p-4">
    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">
      {label}
    </p>
    <p className="mt-1 text-base font-semibold tabular-nums text-slate-900 sm:text-lg">{value}</p>
  </div>
)

const MediaCard = ({ title, url }: { title: string; url: string | null }) => (
  <div>
    <h3 className="mb-2.5 text-sm font-semibold text-slate-900 sm:text-base">{title}</h3>
    {url ? (
      <a href={url} target="_blank" rel="noreferrer">
        <img
          src={url}
          alt={title}
          className="h-56 w-full rounded-2xl border border-slate-200 object-cover sm:h-72"
        />
      </a>
    ) : (
      <div className="flex h-48 items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-sm text-slate-400 sm:h-72">
        Sin imagen
      </div>
    )}
  </div>
)