import type { AnomaliaDetectada, VentaDoc } from '../types/agroaudit'

const TARGET = 'maria patricia moreno rivera'
const EPSILON = 0.01

export function detectarAnomalias(venta: VentaDoc): AnomaliaDetectada[] {
  const anomalies: AnomaliaDetectada[] = []
  const buyer = venta.nombre_comprador.trim().toLowerCase()
  if (buyer !== TARGET || buyer.includes('ocasional')) anomalies.push({ codigo: 'comprador-ocasional', titulo: 'Comprador ocasional', detalle: `Comprador registrado: ${venta.nombre_comprador}`, severidad: 'media' })
  if (venta.alertas_count > 0 || venta.evidencias.some((e) => e.alerta_sospecha > 0)) anomalies.push({ codigo: 'alerta-camara', titulo: 'Alertas de cámara / sospecha', detalle: `Se detectaron ${venta.alertas_count} alertas o evidencias sospechosas.`, severidad: 'alta' })
  if (!venta.foto_camion_url || !venta.foto_camion_url.trim()) anomalies.push({ codigo: 'foto-camion', titulo: 'Foto de camión faltante', detalle: 'No existe foto del camión asociada a la venta.', severidad: 'alta' })
  if (venta.nivel_auditoria >= 2 && venta.evidencias_count === 0 && venta.total_racimos >= 15) anomalies.push({ codigo: 'sin-evidencias', titulo: 'Sin evidencias en auditoría activa', detalle: 'La venta requiere auditoría activa pero no tiene evidencias.', severidad: 'media' })
  if (venta.duracion_conteo_seg > 0 && ((venta.total_racimos >= 20 && (venta.duracion_conteo_seg / venta.total_racimos) < 0.8) || (venta.total_racimos >= 15 && venta.duracion_conteo_seg < 15))) anomalies.push({ codigo: 'conteo-rapido', titulo: 'Posible transcripción rápida', detalle: 'Duración de la compra: ' + formatDuration(venta.duracion_conteo_seg) + ' para ' + venta.total_racimos + ' racimos (' + (venta.duracion_conteo_seg / venta.total_racimos).toFixed(2) + ' s/racimo)', severidad: 'alta' })
  const totalDetalles = venta.detalles.reduce((sum, d) => sum + safeNumber(d.cantidad_total), 0)
  const totalSubtotales = venta.detalles.reduce((sum, d) => sum + safeNumber(d.subtotal), 0)
  let secuenciaMismatch = false
  for (const d of venta.detalles) {
    const secuenciaTotal = (d.secuencia ?? []).reduce((sum, n) => sum + safeNumber(n), 0)
    if (secuenciaTotal !== safeNumber(d.cantidad_total)) secuenciaMismatch = true
  }
  if (Math.abs(totalDetalles - venta.total_racimos) > EPSILON || Math.abs(totalSubtotales - venta.monto_total) > EPSILON || secuenciaMismatch) anomalies.push({ codigo: 'descuadre-totales', titulo: 'Descuadre de totales', detalle: `Esperado racimos ${totalDetalles.toFixed(2)} vs registrado ${venta.total_racimos}; subtotal ${totalSubtotales.toFixed(2)} vs registrado ${venta.monto_total.toFixed(2)}.`, severidad: 'alta' })
  return anomalies
}

function safeNumber(value: unknown): number { return typeof value === 'number' && Number.isFinite(value) ? value : 0 }

function formatDuration(seconds: number): string {
  return `${seconds}s`
}