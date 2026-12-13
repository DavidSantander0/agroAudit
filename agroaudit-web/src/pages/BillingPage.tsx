import { useEffect, useMemo, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { detectarAnomalias } from '../utils/anomalyDetector'
import { formatCurrency, formatDateTimeLocal, parseFirestoreDate } from '../utils/formatters'
import {
  consolidarParaFacturacion,
  exportarFacturacionCSV,
  generarResumenTexto,
} from '../utils/billingExport'
import type { VentaDoc } from '../types/agroaudit'

type Props = { ventas: VentaDoc[]; loading: boolean; error: string | null }
type QuickFilter = 'hoy' | '7d' | 'mes' | 'todas'

const QUICK_FILTERS: Array<{ id: QuickFilter; label: string }> = [
  { id: 'hoy', label: 'Hoy' },
  { id: '7d', label: 'Últimos 7 días' },
  { id: 'mes', label: 'Mes actual' },
  { id: 'todas', label: 'Todas' },
]

export function BillingPage({ ventas, loading, error }: Props) {
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('7d')
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const [buyer, setBuyer] = useState('Todos')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [copied, setCopied] = useState<string | null>(null)

  const buyers = useMemo(
    () =>
      [
        'Todos',
        'Maria Patricia Moreno Rivera',
        'Comprador Ocasional',
        ...Array.from(
          new Set(
            ventas
              .map((v) => v.nombre_comprador)
              .filter(
                (v) => v && v !== 'Maria Patricia Moreno Rivera' && v !== 'Comprador Ocasional'
              )
          )
        ),
      ].sort((a, b) => (a === 'Todos' ? -1 : b === 'Todos' ? 1 : a.localeCompare(b, 'es'))),
    [ventas]
  )

  const filtered = useMemo(
    () =>
      ventas.filter(
        (v) =>
          inRange(v, quickFilter, desde, hasta) &&
          (buyer === 'Todos' || v.nombre_comprador === buyer)
      ),
    [buyer, desde, hasta, quickFilter, ventas]
  )

  const selectedVentas = useMemo(
    () => filtered.filter((v) => selectedIds.includes(v.id)),
    [filtered, selectedIds]
  )

  const consolidation = useMemo(() => consolidarParaFacturacion(selectedVentas), [selectedVentas])

  const rangoTexto = useMemo(() => {
    if (desde || hasta) return `${desde || 'inicio'} → ${hasta || 'hoy'}`
    return QUICK_FILTERS.find((f) => f.id === quickFilter)?.label ?? 'Período'
  }, [desde, hasta, quickFilter])

  useEffect(() => {
    setSelectedIds(filtered.map((v) => v.id))
  }, [filtered])

  const resumen = useMemo(
    () =>
      generarResumenTexto(consolidation.lineas, {
        comprador: buyer,
        rango: rangoTexto,
        totalVentas: consolidation.totalVentas,
        totalRacimos: consolidation.totalRacimos,
        montoTotal: consolidation.montoTotal,
      }),
    [buyer, consolidation, rangoTexto]
  )

  const copyText = async (text: string, key: string) => {
    await navigator.clipboard.writeText(text)
    setCopied(key)
    window.setTimeout(() => setCopied((current) => (current === key ? null : current)), 1400)
  }

  const handleQuickFilter = (next: QuickFilter) => {
    setQuickFilter(next)
    setDesde('')
    setHasta('')
  }

  const toggleVenta = (id: string, checked: boolean) => {
    setSelectedIds((prev) =>
      checked ? Array.from(new Set([...prev, id])) : prev.filter((item) => item !== id)
    )
  }

  const allSelected = filtered.length > 0 && selectedVentas.length === filtered.length
  const noneSelected = selectedVentas.length === 0
  const hasLines = consolidation.lineas.length > 0

  return (
    <div className="space-y-4 sm:space-y-6">
      <header>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          Facturación
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
          Consolida lotes por producto, tamaño y precio unitario para emitir factura o exportar CSV.
        </p>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Período rápido
            </span>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              {QUICK_FILTERS.map((item) => {
                const active = !desde && !hasta && quickFilter === item.id
                return (
                  <button
                    key={item.id}
                    className={`rounded-xl px-3 py-2 text-xs font-medium transition sm:px-3.5 sm:text-sm ${
                      active
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                    onClick={() => handleQuickFilter(item.id)}
                    type="button"
                  >
                    {item.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
            <label className="space-y-1">
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">
                Desde
              </span>
              <input
                className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 sm:px-3 sm:text-sm"
                type="date"
                value={desde}
                onChange={(e) => setDesde(e.target.value)}
              />
            </label>
            <label className="space-y-1">
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">
                Hasta
              </span>
              <input
                className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 sm:px-3 sm:text-sm"
                type="date"
                value={hasta}
                onChange={(e) => setHasta(e.target.value)}
              />
            </label>
            <label className="col-span-2 space-y-1 sm:col-span-1">
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">
                Comprador
              </span>
              <select
                className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 sm:px-3 sm:text-sm"
                value={buyer}
                onChange={(e) => setBuyer(e.target.value)}
              >
                {buyers.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {loading && <p className="mt-4 text-sm text-slate-500">Cargando ventas…</p>}
      </section>

      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <KpiCard label="Lotes" value={String(selectedVentas.length)} />
        <KpiCard label="Racimos" value={String(consolidation.totalRacimos)} />
        <KpiCard label="Líneas" value={String(consolidation.lineas.length)} />
        <KpiCard
          label="Total (USD)"
          value={formatCurrency(consolidation.montoTotal)}
          highlight
        />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Selección de lotes</h3>
            <p className="text-xs text-slate-500">
              {selectedVentas.length} de {filtered.length} lotes incluidos
            </p>
          </div>

          <div className="flex w-full gap-2 sm:w-auto">
            <button
              className={`flex-1 rounded-xl px-3 py-2 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none sm:px-3.5 sm:text-sm ${
                allSelected
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
              disabled={filtered.length === 0}
              onClick={() => setSelectedIds(filtered.map((v) => v.id))}
              type="button"
            >
              Seleccionar todas
            </button>
            <button
              className={`flex-1 rounded-xl px-3 py-2 text-xs font-medium transition sm:flex-none sm:px-3.5 sm:text-sm ${
                noneSelected
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
              onClick={() => setSelectedIds([])}
              type="button"
            >
              Ninguna
            </button>
          </div>
        </div>

        {/* Selección móvil */}
        <div className="max-h-80 space-y-2 overflow-y-auto md:hidden">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-400">
              No existen ventas para los filtros seleccionados.
            </div>
          ) : (
            filtered.map((venta) => {
              const anomalies = detectarAnomalias(venta)
              const checked = selectedIds.includes(venta.id)
              return (
                <label
                  key={venta.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                    checked
                      ? 'border-slate-300 bg-white'
                      : 'border-slate-200 bg-slate-50/50 opacity-65'
                  }`}
                >
                  <input
                    checked={checked}
                    className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 accent-emerald-600"
                    onChange={(e) => toggleVenta(venta.id, e.target.checked)}
                    type="checkbox"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {venta.nombre_comprador}
                      </p>
                      <p className="shrink-0 text-sm font-semibold tabular-nums text-slate-900">
                        {formatCurrency(venta.monto_total)}
                      </p>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="tabular-nums">
                        {formatDateTimeLocal(parseFirestoreDate(venta.fecha_creacion))} ·{' '}
                        {venta.total_racimos} racimos
                      </span>
                      {anomalies.length > 0 ? (
                        <span className="inline-flex rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-700 ring-1 ring-inset ring-red-600/20">
                          {anomalies.length === 1 ? '1 anomalía' : `${anomalies.length} anomalías`}
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                          OK
                        </span>
                      )}
                    </div>
                  </div>
                </label>
              )
            })
          )}
        </div>

        {/* Selección escritorio */}
        <div className="hidden max-h-72 overflow-auto rounded-xl border border-slate-200 md:block">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr className="border-b border-slate-200">
                <th className="w-10 px-4 py-3" />
                <th className="px-4 py-3">Fecha</th>
                <th className="px-4 py-3">Comprador</th>
                <th className="px-4 py-3 text-right">Racimos</th>
                <th className="px-4 py-3 text-right">Monto</th>
                <th className="px-4 py-3">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-400">
                    No existen ventas para los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                filtered.map((venta) => {
                  const anomalies = detectarAnomalias(venta)
                  const checked = selectedIds.includes(venta.id)
                  return (
                    <tr
                      key={venta.id}
                      className={`transition hover:bg-slate-50 ${checked ? 'bg-white' : 'bg-slate-50/40 text-slate-400'}`}
                    >
                      <td className="px-4 py-3">
                        <input
                          checked={checked}
                          className="h-4 w-4 rounded border-slate-300 accent-emerald-600"
                          onChange={(e) => toggleVenta(venta.id, e.target.checked)}
                          type="checkbox"
                        />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                        {formatDateTimeLocal(parseFirestoreDate(venta.fecha_creacion))}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {venta.nombre_comprador}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">{venta.total_racimos}</td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-900">
                        {formatCurrency(venta.monto_total)}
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
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Detalle consolidado</h3>
            <p className="text-xs text-slate-500">
              Agrupado por producto, tamaño y precio unitario ({rangoTexto})
            </p>
          </div>
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
            <button
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:px-4 sm:text-sm"
              disabled={!hasLines}
              onClick={() => copyText(resumen, 'resumen')}
              type="button"
            >
              {copied === 'resumen' ? (
                <Check className="h-4 w-4 text-emerald-600" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              {copied === 'resumen' ? 'Copiado' : 'Copiar resumen'}
            </button>
            <button
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 sm:px-4 sm:text-sm"
              disabled={!hasLines}
              onClick={() =>
                exportarFacturacionCSV(
                  consolidation.lineas,
                  selectedVentas,
                  `agroaudit_facturacion_${new Date().toISOString().slice(0, 10)}`
                )
              }
              type="button"
            >
              <Download className="h-4 w-4" />
              Exportar CSV
            </button>
          </div>
        </div>

        {/* Consolidado móvil */}
        <div className="space-y-2.5 md:hidden">
          {!hasLines ? (
            <div className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-400">
              Selecciona al menos un lote para generar el consolidado.
            </div>
          ) : (
            <>
              {consolidation.lineas.map((linea) => (
                <div
                  key={linea.clave}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {linea.descripcion}
                    </p>
                    <p className="mt-0.5 text-xs tabular-nums text-slate-500">
                      {linea.cantidad_total} racimos × {formatCurrency(linea.precio_unitario)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-sm font-semibold tabular-nums text-slate-900">
                      {formatCurrency(linea.subtotal)}
                    </span>
                    <button
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                      onClick={() =>
                        copyText(
                          `${linea.descripcion}\t${linea.cantidad_total}\t${linea.precio_unitario.toFixed(2)}\t${linea.subtotal.toFixed(2)}`,
                          linea.clave
                        )
                      }
                      type="button"
                    >
                      {copied === linea.clave ? 'OK' : 'Copiar'}
                    </button>
                  </div>
                </div>
              ))}
              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Total ({consolidation.totalRacimos} racimos)
                </span>
                <span className="text-base font-semibold tabular-nums text-emerald-800">
                  {formatCurrency(consolidation.montoTotal)}
                </span>
              </div>
            </>
          )}
        </div>

        {/* Consolidado escritorio */}
        <div className="hidden overflow-x-auto rounded-xl border border-slate-200 md:block">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr className="border-b border-slate-200">
                <th className="px-4 py-3">Descripción (Producto + Tamaño)</th>
                <th className="px-4 py-3 text-right">Cantidad</th>
                <th className="px-4 py-3 text-right">P. Unitario</th>
                <th className="px-4 py-3 text-right">Subtotal</th>
                <th className="px-4 py-3 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {!hasLines ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-400">
                    Selecciona al menos un lote para generar el consolidado de facturación.
                  </td>
                </tr>
              ) : (
                <>
                  {consolidation.lineas.map((linea) => (
                    <tr key={linea.clave} className="transition hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900">{linea.descripcion}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{linea.cantidad_total}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                        {formatCurrency(linea.precio_unitario)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900">
                        {formatCurrency(linea.subtotal)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                          onClick={() =>
                            copyText(
                              `${linea.descripcion}\t${linea.cantidad_total}\t${linea.precio_unitario.toFixed(2)}\t${linea.subtotal.toFixed(2)}`,
                              linea.clave
                            )
                          }
                          type="button"
                        >
                          {copied === linea.clave ? 'Copiado' : 'Copiar'}
                        </button>
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-semibold text-slate-900">
                    <td className="px-4 py-3 text-xs uppercase tracking-wide">Total general</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {consolidation.totalRacimos}
                    </td>
                    <td className="px-4 py-3" />
                    <td className="px-4 py-3 text-right tabular-nums text-emerald-700">
                      {formatCurrency(consolidation.montoTotal)}
                    </td>
                    <td className="px-4 py-3" />
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

function KpiCard({
  label,
  value,
  highlight = false,
}: {
  label: string
  value: string
  highlight?: boolean
}) {
  return (
    <div
      className={`rounded-2xl border p-3.5 shadow-xs sm:p-5 ${
        highlight ? 'border-emerald-200 bg-emerald-50/50' : 'border-slate-200 bg-white'
      }`}
    >
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">
        {label}
      </p>
      <p
        className={`mt-1.5 text-xl font-semibold tabular-nums sm:mt-2 sm:text-2xl ${
          highlight ? 'text-emerald-800' : 'text-slate-900'
        }`}
      >
        {value}
      </p>
    </div>
  )
}

function inRange(
  venta: VentaDoc,
  quickFilter: QuickFilter,
  desde: string,
  hasta: string
): boolean {
  const date = parseFirestoreDate(venta.fecha_creacion)
  if (!date) return false
  const iso = date.toISOString().slice(0, 10)
  if (desde || hasta) {
    if (desde && iso < desde) return false
    if (hasta && iso > hasta) return false
    return true
  }
  const now = new Date()
  if (quickFilter === 'todas') return true
  if (quickFilter === 'hoy') return iso === now.toISOString().slice(0, 10)
  if (quickFilter === '7d') return now.getTime() - date.getTime() <= 7 * 24 * 60 * 60 * 1000
  return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth()
}