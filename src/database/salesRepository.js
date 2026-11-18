import { getDB } from './dbInit';
import * as Crypto from 'expo-crypto';

const db = getDB();

export const insertVenta = (venta) => {
  // venta: { id_venta, nombre_comprador, fecha_creacion, total_racimos, monto_total, foto_camion_uri, estado_sync }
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
  // detalle: { id_detalle, id_venta, producto, tamano, secuencia_json, cantidad_total, precio_unitario, subtotal }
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
  // evidencia: { id_evidencia, id_venta, producto, tamano, valor_ingresado, foto_uri, tiempo_respuesta_seg, alerta_sospecha, fecha_captura }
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

/**
 * Inserta venta completa (cabecera, detalle y evidencias) de forma atómica
 * { nombreComprador, conteo, evidenciasTemp, fotoCamionUri }
 */
export const guardarVentaCompleta = ({ nombreComprador, conteo, evidenciasTemp = [], fotoCamionUri }) => {
  const idVenta = Crypto.randomUUID();
  const fecha = new Date().toISOString();

  db.withTransactionSync(() => {
    // calcular totales sencillos: total_racimos y monto_total basados en conteo y precios (se asume que caller provee subtotales en detalle si es necesario)
    // Insert venta
    const totalRacimos = Object.values(conteo).reduce((sumProd, prod) => {
      return sumProd + Object.values(prod).reduce((s, arr) => s + arr.reduce((a, v) => a + v, 0), 0);
    }, 0);
    const montoTotal = 0; // el cálculo exacto depende de precios; se puede calcular antes de llamar

    db.runSync(`INSERT INTO ventas (id_venta, nombre_comprador, fecha_creacion, total_racimos, monto_total, foto_camion_uri, estado_sync) VALUES (?,?,?,?,?,?,?)`, [
      idVenta,
      nombreComprador || '',
      fecha,
      totalRacimos,
      montoTotal,
      fotoCamionUri || '',
      'PENDIENTE'
    ]);

    // Insert detalle por cada producto/tamaño
    Object.entries(conteo).forEach(([producto, sizes]) => {
      Object.entries(sizes).forEach(([tamano, seq]) => {
        if (!seq || seq.length === 0) return;
        const idDetalle = Crypto.randomUUID();
        const cantidadTotal = seq.reduce((a, b) => a + b, 0);
        const secuenciaJson = JSON.stringify(seq);
        const precioUnitario = 0; // requiere lógica adicional basada en precios
        const subtotal = 0;
        db.runSync(`INSERT INTO detalle_conteo (id_detalle, id_venta, producto, tamano, secuencia_json, cantidad_total, precio_unitario, subtotal) VALUES (?,?,?,?,?,?,?,?)`, [
          idDetalle,
          idVenta,
          producto,
          tamano,
          secuenciaJson,
          cantidadTotal,
          precioUnitario,
          subtotal
        ]);
      });
    });

    // Insert evidencias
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
};
