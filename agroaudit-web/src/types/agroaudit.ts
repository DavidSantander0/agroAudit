export type ProductoTipo = 'MAQUENO' | 'VERDE' | 'SEDA' | 'ORITO' | string

export type TamanoTipo = 'G' | 'M' | 'P' | 'U' | 'R' | string

export interface DetalleVenta {
  producto: ProductoTipo
  tamano: TamanoTipo
  cantidad_total: number
  precio_unitario: number
  subtotal: number
  secuencia: number[]
}

export interface EvidenciaAuditoria {
  id_evidencia: string
  foto_url: string
  producto: ProductoTipo
  tamano: TamanoTipo
  valor_ingresado: number
  alerta_sospecha: number
  tiempo_respuesta_seg: number | null
  fecha_captura: string
}

export interface VentaDoc {
  id: string
  id_venta: string
  fecha_creacion: string
  synced_at?: unknown
  nombre_comprador: string
  total_racimos: number
  monto_total: number
  nivel_auditoria: number
  duracion_conteo_seg: number
  alertas_count: number
  evidencias_count: number
  foto_camion_url: string | null
  evidencias: EvidenciaAuditoria[]
  detalles: DetalleVenta[]
}

export type UserRole = 'admin' | 'dueno'

export interface UserProfile {
  rol: UserRole
  nombre?: string
}

export type AnomaliaSeverity = 'alta' | 'media' | 'baja'

export interface AnomaliaDetectada {
  codigo: string
  titulo: string
  detalle: string
  severidad: AnomaliaSeverity
}

export type PreciosMatrix = Record<string, Record<string, number>>

export interface ConfigSistema {
  nivel_auditoria: 1 | 2 | 3
  max_fotos_sorpresa: number
  tiempo_limite_seg: number
  prob_grande: number
  prob_mediano: number
  prob_pequeno: number
  precios_json: string
  ultima_actualizacion: string
}

export type TabNavegacion = 'monitor' | 'facturacion' | 'configuracion'