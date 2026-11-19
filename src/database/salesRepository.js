import { getDB } from './dbInit';
import * as Crypto from 'expo-crypto';
import configRepository from './configRepository';

export const insertVenta = (venta) => {
  const db = getDB();
  const id = venta.id_venta || venta.id || Crypto.randomUUID();
  const sql = `INSERT INTO ventas (id_venta, nombre_comprador, fecha_creacion, total_racimos, monto_total, foto_camion_uri, estado_sync) VALUES (?,?,?,?,?,?,?)`;
  db.runSync(sql, [
    id,
    venta.nombre_comprador || '',
    venta.fecha_creacion || new Date().toISOString(),
    venta.total_racimos || 0,
    venta.monto_total || 0,
    venta.foto_camion_uri || '',
    venta.estado_sync || 'PENDIENTE'
  ]);
  return id;
};

export const insertDetalle = (detalle) => {
  const db = getDB();
  const id = detalle.id_detalle || detalle.id || Crypto.randomUUID();
  const sql = `INSERT INTO detalle_conteo (id_detalle, id_venta, producto, tamano, secuencia_json, cantidad_total, precio_unitario, subtotal) VALUES (?,?,?,?,?,?,?,?)`;
  db.runSync(sql, [
    id,
    detalle.id_venta,
    detalle.producto,
    detalle.tamano,
    detalle.secuencia_json,
    detalle.cantidad_total,
    detalle.precio_unitario,
    detalle.subtotal
  ]);
  return id;
};

export const insertEvidencia = (evidencia) => {
  const db = getDB();
  const id = evidencia.id_evidencia || evidencia.id || Crypto.randomUUID();
  const sql = `INSERT INTO evidencias_auditoria (id_evidencia, id_venta, producto, tamano, valor_ingresado, foto_uri, tiempo_respuesta_seg, alerta_sospecha, fecha_captura) VALUES (?,?,?,?,?,?,?,?,?)`;
  db.runSync(sql, [
    id,
    evidencia.id_venta,
    evidencia.producto,
    evidencia.tamano,
    evidencia.valor_ingresado,
    evidencia.foto_uri || null,
    evidencia.tiempo_respuesta_seg || null,
    evidencia.alerta_sospecha ? 1 : 0,
    evidencia.fecha_captura || new Date().toISOString()
  ]);
  return id;
};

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
      const subtotal = precio_unitario * cantidad_total;
      detalles.push({ producto, tamano, secuencia: seq, cantidad_total, precio_unitario, subtotal });
      totalRacimos += cantidad_total;
      montoTotal += subtotal;
    });
  });

  return { detalles, totalRacimos, montoTotal };
};

export const guardarVentaCompleta = ({ nombreComprador, conteo, evidenciasTemp = [], fotoCamionUri }) => {
  const db = getDB();
  const idVenta = Crypto.randomUUID();
  const fecha = new Date().toISOString();
  const resumen = calcularResumenVenta(conteo);

  db.withTransactionSync(() => {
    db.runSync(`INSERT INTO ventas (id_venta, nombre_comprador, fecha_creacion, total_racimos, monto_total, foto_camion_uri, estado_sync) VALUES (?,?,?,?,?,?,?)`, [
      idVenta,
      nombreComprador || '',
      fecha,
      resumen.totalRacimos,
      resumen.montoTotal,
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

export default {
  insertVenta,
  insertDetalle,
  insertEvidencia,
  calcularResumenVenta,
  guardarVentaCompleta,
};
