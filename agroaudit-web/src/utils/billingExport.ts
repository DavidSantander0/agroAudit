import type { VentaDoc } from '../types/agroaudit'
import { formatTamanoLabel } from './formatters'

export interface LineaFacturacion {
  clave: string
  producto: string
  tamano: string
  descripcion: string
  cantidad_total: number
  precio_unitario: number
  subtotal: number
}

const SIZE_ORDER: Record<string, number> = { G: 0, M: 1, P: 2, U: 3, R: 4 }

export function consolidarParaFacturacion(ventas: VentaDoc[]): { lineas: LineaFacturacion[]; totalRacimos: number; montoTotal: number; totalVentas: number } {
  const map = new Map<string, LineaFacturacion>()
  let totalRacimos = 0
  let montoTotal = 0

  for (const venta of ventas) {
    totalRacimos += safeNumber(venta.total_racimos)
    montoTotal += safeNumber(venta.monto_total)
    for (const detalle of venta.detalles ?? []) {
      const producto = String(detalle.producto ?? '').trim()
      const tamano = String(detalle.tamano ?? '').trim()
      const precioUnitario = round2(safeNumber(detalle.precio_unitario))
      const cantidad = safeNumber(detalle.cantidad_total)
      const clave = `${producto}|${tamano}|${precioUnitario.toFixed(2)}`
      const existente = map.get(clave)
      const subtotal = round2(cantidad * precioUnitario)
      if (existente) {
        existente.cantidad_total += cantidad
        existente.subtotal = round2(existente.subtotal + subtotal)
      } else {
        map.set(clave, {
          clave,
          producto,
          tamano,
          descripcion: `${producto} - ${formatTamanoLabel(tamano)}`,
          cantidad_total: cantidad,
          precio_unitario: precioUnitario,
          subtotal,
        })
      }
    }
  }

  const lineas = Array.from(map.values()).sort((a, b) => {
    const productoCmp = a.producto.localeCompare(b.producto, 'es')
    if (productoCmp !== 0) return productoCmp
    const sizeCmp = (SIZE_ORDER[a.tamano] ?? 99) - (SIZE_ORDER[b.tamano] ?? 99)
    if (sizeCmp !== 0) return sizeCmp
    return b.precio_unitario - a.precio_unitario
  })

  return { lineas, totalRacimos: round2(totalRacimos), montoTotal: round2(montoTotal), totalVentas: ventas.length }
}

export function generarResumenTexto(lineas: LineaFacturacion[], meta: { comprador: string; rango: string; totalVentas: number; totalRacimos: number; montoTotal: number }): string {
  const rows = [
    `Comprador: ${meta.comprador}`,
    `Período: ${meta.rango}`,
    `Lotes: ${meta.totalVentas} | Racimos: ${meta.totalRacimos} | Total USD: ${formatMoney(meta.montoTotal)}`,
    '',
    padColumns(['Cantidad', 'Descripción', 'P. Unitario', 'Subtotal']),
    ...lineas.map((linea) => padColumns([formatNumber(linea.cantidad_total), linea.descripcion, formatMoney(linea.precio_unitario), formatMoney(linea.subtotal)])),
    '',
    padColumns(['TOTAL', '', '', formatMoney(meta.montoTotal)]),
  ]
  return rows.join('\n')
}

export function exportarFacturacionCSV(lineas: LineaFacturacion[], ventasIncluidas: VentaDoc[], nombreArchivo: string): void {
  const encabezados = ['Producto', 'Tamano', 'Descripcion', 'Cantidad', 'Precio_Unitario', 'Subtotal']
  const filas = lineas.map((linea) => [linea.producto, linea.tamano, linea.descripcion, formatCsvNumber(linea.cantidad_total), formatCsvNumber(linea.precio_unitario), formatCsvNumber(linea.subtotal)])
  const total = round2(lineas.reduce((sum, linea) => sum + linea.subtotal, 0))
  filas.push(['TOTAL', '', '', formatCsvNumber(ventasIncluidas.reduce((sum, venta) => sum + safeNumber(venta.total_racimos), 0)), '', formatCsvNumber(total)])
  const csv = ['\uFEFF' + encabezados.join(','), ...filas.map((fila) => fila.map(escapeCsv).join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = nombreArchivo.endsWith('.csv') ? nombreArchivo : `${nombreArchivo}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function safeNumber(value: unknown): number { return typeof value === 'number' && Number.isFinite(value) ? value : Number(value) || 0 }
function round2(value: number): number { return Number(value.toFixed(2)) }
function formatMoney(value: number): string { return round2(value).toFixed(2) }
function formatNumber(value: number): string { return String(round2(value)) }
function padColumns(values: string[]): string { return values.map((v, i) => (i === 1 ? v : v.padEnd(i === 0 ? 8 : i === 2 ? 12 : 10))).join(' | ') }
function escapeCsv(value: string): string { return /[",\n\r;]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value }
function formatCsvNumber(value: number): string { return round2(value).toFixed(2) }