import { getDB } from './dbInit';
import * as Crypto from 'expo-crypto';
import configRepository from './configRepository';

export const calcularResumenVenta = (conteo) => {
  const cfg = configRepository.getConfig();
  const precios = (cfg && cfg.precios_json) || {};

  const detalles = [];
  let totalRacimos = 0;
  let montoTotal = 0;

  Object.entries(conteo).forEach(([producto, sizes]) => {
    Object.entries(sizes).forEach(([tamano, seq]) => {
      const cantidad_total = seq.reduce((a, b) => a + b, 0);
      if (cantidad_total <= 0) return;
      const precio_unitario = ((precios[producto] && precios[producto][tamano]) || 0);
      let subtotal = precio_unitario * cantidad_total;
      subtotal = Math.round(subtotal * 100) / 100;
      detalles.push({ producto, tamano, secuencia: seq, cantidad_total, precio_unitario, subtotal });
      totalRacimos += cantidad_total;
      montoTotal += subtotal;
    });
  });

  montoTotal = Math.round(montoTotal * 100) / 100;

  return { detalles, totalRacimos, montoTotal };
};

export const guardarVentaCompleta = ({ nombreComprador, conteo, evidenciasTemp = [], fotoCamionUri, duracionConteoSeg = 0 }) => {
  const db = getDB();
  const cfg = configRepository.getConfig();
  const nivelAuditoria = Number(cfg?.nivel_auditoria || 1);
  const idVenta = Crypto.randomUUID();
  const fecha = new Date().toISOString();
  const resumen = calcularResumenVenta(conteo);
  const duracion = Math.max(0, Math.floor(Number(duracionConteoSeg) || 0));

  db.withTransactionSync(() => {
    db.runSync(`INSERT INTO ventas (id_venta, nombre_comprador, fecha_creacion, total_racimos, monto_total, nivel_auditoria, duracion_conteo_seg, foto_camion_uri, estado_sync) VALUES (?,?,?,?,?,?,?,?,?)`, [
      idVenta,
      nombreComprador || '',
      fecha,
      resumen.totalRacimos,
      resumen.montoTotal,
      nivelAuditoria,
      duracion,
      fotoCamionUri || '',
      'PENDIENTE'
    ]);

    resumen.detalles.forEach(d => {
      const idDetalle = Crypto.randomUUID();
      db.runSync(`INSERT INTO detalle_conteo (id_detalle, id_venta, producto, tamano, secuencia_json, cantidad_total, precio_unitario, subtotal) VALUES (?,?,?,?,?,?,?,?)`, [
        idDetalle,
        idVenta,
        d.producto,
        d.tamano,
        JSON.stringify(d.secuencia || d.secuencia_json || []),
        d.cantidad_total,
        d.precio_unitario,
        d.subtotal
      ]);
    });

    evidenciasTemp.forEach(ev => {
      const idEv = ev.id_evidencia || Crypto.randomUUID();
      db.runSync(`INSERT INTO evidencias_auditoria (id_evidencia, id_venta, producto, tamano, valor_ingresado, foto_uri, tiempo_respuesta_seg, alerta_sospecha, fecha_captura) VALUES (?,?,?,?,?,?,?,?,?)`, [
        idEv,
        idVenta,
        ev.producto,
        ev.tamano,
        ev.valor_ingresado,
        ev.foto_uri || null,
        ev.tiempo_respuesta_seg || null,
        ev.alerta_sospecha ? 1 : 0,
        ev.fecha_captura || new Date().toISOString()
      ]);
    });
  });

  return idVenta;
};

export const getVentaDetalle = (idVenta) => {
  const db = getDB();
  const venta = db.getFirstSync(`SELECT * FROM ventas WHERE id_venta = ?`, [idVenta]);
  const detallesRows = db.getAllSync(`SELECT * FROM detalle_conteo WHERE id_venta = ? ORDER BY producto ASC, tamano ASC`, [idVenta]);
  const evidenciasRows = db.getAllSync(`SELECT * FROM evidencias_auditoria WHERE id_venta = ? ORDER BY fecha_captura ASC`, [idVenta]);

  const detalles = (detallesRows || []).map((row) => ({
    ...row,
    secuencia: (() => {
      try { return JSON.parse(row.secuencia_json || '[]'); } catch (e) { return []; }
    })(),
  }));

  return {
    venta: venta ? {
      ...venta,
      nivel_auditoria: Number(venta.nivel_auditoria || 1),
      duracion_conteo_seg: Number(venta.duracion_conteo_seg || 0),
    } : null,
    detalles,
    evidencias: evidenciasRows || [],
  };
};

export const getPendingSales = () => {
  const db = getDB();
  return db.getAllSync(`SELECT id_venta, nombre_comprador, fecha_creacion, total_racimos, monto_total, COALESCE(v.nivel_auditoria, 1) AS nivel_auditoria, duracion_conteo_seg, foto_camion_uri, estado_sync FROM ventas v WHERE estado_sync IN ('PENDIENTE', 'ERROR') ORDER BY fecha_creacion ASC`, []);
};

export const getVentas = () => {
  const db = getDB();
  return db.getAllSync(`
    SELECT
      v.id_venta,
      v.nombre_comprador,
      v.fecha_creacion,
      v.total_racimos,
      COALESCE(NULLIF(v.monto_total, 0), (SELECT COALESCE(SUM(d.subtotal), 0) FROM detalle_conteo d WHERE d.id_venta = v.id_venta)) AS monto_total,
      COALESCE(v.nivel_auditoria, 1) AS nivel_auditoria,
      COALESCE(v.duracion_conteo_seg, 0) AS duracion_conteo_seg,
      v.foto_camion_uri,
      v.estado_sync,
      (SELECT COUNT(*) FROM evidencias_auditoria e WHERE e.id_venta = v.id_venta) AS evidencias_count,
      (SELECT COUNT(*) FROM evidencias_auditoria e WHERE e.id_venta = v.id_venta AND e.alerta_sospecha = 1) AS alertas_count
    FROM ventas v
    ORDER BY v.fecha_creacion DESC
  `, []);
};

export const updateSaleSyncStatus = (idVenta, estado) => {
  const db = getDB();
  db.runSync(`UPDATE ventas SET estado_sync = ? WHERE id_venta = ?`, [estado, idVenta]);
  return true;
};

export default {
  calcularResumenVenta,
  guardarVentaCompleta,
  getVentaDetalle,
  getPendingSales,
  getVentas,
  updateSaleSyncStatus,
};
