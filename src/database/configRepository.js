import { getDB } from './dbInit';
import * as Crypto from 'expo-crypto';

const TABLE = 'configuracion_sistema';

export const getConfig = () => {
  const db = getDB();
  try {
    const row = db.getFirstSync(`SELECT * FROM ${TABLE} WHERE id_config = 1`, []);
    if (!row) return null;

    let precios = {};
    try { precios = JSON.parse(row.precios_json); } catch (e) { precios = {}; }

    return {
      id_config: row.id_config,
      nivel_auditoria: Number(row.nivel_auditoria),
      max_fotos_sorpresa: Number(row.max_fotos_sorpresa),
      prob_grande: Number(row.prob_grande),
      prob_mediano: Number(row.prob_mediano),
      prob_pequeno: Number(row.prob_pequeno),
      tiempo_limite_seg: Number(row.tiempo_limite_seg),
      precios_json: precios,
      pin_admin_hash: row.pin_admin_hash || null,
      ultima_actualizacion: row.ultima_actualizacion,
    };
  } catch (error) {
    console.error('Error leyendo configuración:', error);
    return null;
  }
};

export const updateConfig = (updates = {}) => {
  const db = getDB();
  const keys = Object.keys(updates);
  if (keys.length === 0) return false;

  const hasUltima = Object.prototype.hasOwnProperty.call(updates, 'ultima_actualizacion');
  const sets = keys.map(k => `${k} = ?`).join(', ');
  const values = keys.map(k => updates[k]);
  try {
    db.withTransactionSync(() => {
      const sql = hasUltima
        ? `UPDATE ${TABLE} SET ${sets} WHERE id_config = 1`
        : `UPDATE ${TABLE} SET ${sets}, ultima_actualizacion = datetime('now') WHERE id_config = 1`;
      db.runSync(sql, values);
    });
    return true;
  } catch (error) {
    console.error('Error actualizando configuración:', error);
    return false;
  }
};

const sha256 = async (value) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, String(value));

export const verifyAdminPin = async (pin) => {
  const cfg = getConfig();
  const hash = await sha256(pin);
  const expected = cfg && cfg.pin_admin_hash ? cfg.pin_admin_hash : await sha256('2026');
  return hash === expected;
};

export const updateAdminPin = async (newPin) => {
  const hash = await sha256(newPin);
  return updateConfig({ pin_admin_hash: hash });
};

export default {
  getConfig,
  updateConfig,
  verifyAdminPin,
  updateAdminPin,
};
