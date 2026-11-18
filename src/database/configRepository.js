import { getDB } from './dbInit';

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

  const sets = keys.map(k => `${k} = ?`).join(', ');
  const values = keys.map(k => updates[k]);
  try {
    db.execSync(`BEGIN TRANSACTION;`);
    db.runSync(`UPDATE ${TABLE} SET ${sets}, ultima_actualizacion = datetime('now') WHERE id_config = 1`, values);
    db.execSync(`COMMIT;`);
    return true;
  } catch (error) {
    try { db.execSync(`ROLLBACK;`); } catch (e) {}
    console.error('Error actualizando configuración:', error);
    return false;
  }
};

export default {
  getConfig,
  updateConfig,
};
