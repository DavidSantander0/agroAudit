import { useEffect, useMemo, useState } from 'react'
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore'
import { db } from '../services/firebase'
import type { DetalleVenta, EvidenciaAuditoria, VentaDoc } from '../types/agroaudit'
import { parseFirestoreDate } from '../utils/formatters'

export function useVentasRealtime() {
  const [ventas, setVentas] = useState<VentaDoc[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  useEffect(() => onSnapshot(query(collection(db, 'ventas'), orderBy('fecha_creacion', 'desc'), limit(200)), (snapshot) => {
    const normalized = snapshot.docs.map((doc) => normalizeVenta(doc.id, doc.data()))
    setVentas(normalized)
    setLoading(false)
    setError(null)
    setLastUpdated(new Date())
  }, (err) => { setError(err.message); setLoading(false) }), [])

  return useMemo(() => ({ ventas, loading, error, lastUpdated }), [error, lastUpdated, loading, ventas])
}

function normalizeVenta(id: string, data: Record<string, unknown>): VentaDoc {
  const detalles = Array.isArray(data.detalles) ? data.detalles.map(normalizeDetalle) : []
  const evidencias = Array.isArray(data.evidencias) ? data.evidencias.map(normalizeEvidencia) : []
  return { id, id_venta: str(data.id_venta || id), fecha_creacion: parseFirestoreDate(data.fecha_creacion)?.toISOString() ?? new Date().toISOString(), synced_at: data.synced_at, nombre_comprador: str(data.nombre_comprador), total_racimos: num(data.total_racimos), monto_total: num(data.monto_total), nivel_auditoria: num(data.nivel_auditoria), duracion_conteo_seg: data.duracion_conteo_seg == null ? 0 : num(data.duracion_conteo_seg), alertas_count: num(data.alertas_count), evidencias_count: num(data.evidencias_count), foto_camion_url: strOrNull(data.foto_camion_url), evidencias, detalles }
}
const normalizeDetalle = (d: unknown): DetalleVenta => {
  const obj = (d && typeof d === 'object' ? d : {}) as Record<string, unknown>;
  const rawSecuencia = obj.secuencia;
  return {
    producto: str(obj.producto),
    tamano: str(obj.tamano),
    cantidad_total: num(obj.cantidad_total),
    precio_unitario: num(obj.precio_unitario),
    subtotal: num(obj.subtotal),
    secuencia: Array.isArray(rawSecuencia)
      ? rawSecuencia.map((n: unknown) => num(n))
      : [],
  };
};
const normalizeEvidencia = (e: unknown): EvidenciaAuditoria => ({ id_evidencia: str((e as Record<string, unknown>)?.id_evidencia), foto_url: str((e as Record<string, unknown>)?.foto_url), producto: str((e as Record<string, unknown>)?.producto), tamano: str((e as Record<string, unknown>)?.tamano), valor_ingresado: num((e as Record<string, unknown>)?.valor_ingresado), alerta_sospecha: num((e as Record<string, unknown>)?.alerta_sospecha), tiempo_respuesta_seg: (e as Record<string, unknown>)?.tiempo_respuesta_seg == null ? null : num((e as Record<string, unknown>)?.tiempo_respuesta_seg), fecha_captura: str((e as Record<string, unknown>)?.fecha_captura) })
const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? v : Number(v) || 0
const str = (v: unknown) => typeof v === 'string' ? v : ''
const strOrNull = (v: unknown) => typeof v === 'string' && v.trim() ? v : null