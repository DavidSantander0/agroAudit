import * as SQLite from 'expo-sqlite';

const DB_NAME = 'agroaudit.db';

let dbInstance = null;
export const getDB = () => {
  if (dbInstance) return dbInstance;
  dbInstance = SQLite.openDatabaseSync(DB_NAME);
  return dbInstance;
};

export const initDB = () => {
  try {
    const db = getDB();

    db.execSync(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;
      
      -- Tabla 1: Parámetros y Precios (Feature Flags y Tarifas)
      CREATE TABLE IF NOT EXISTS configuracion_sistema (
          id_config INTEGER PRIMARY KEY CHECK (id_config = 1),
          nivel_auditoria INTEGER DEFAULT 1,
          max_fotos_sorpresa INTEGER DEFAULT 3,
          prob_grande REAL DEFAULT 0.015,
          prob_mediano REAL DEFAULT 0.06,
          prob_pequeno REAL DEFAULT 0.11,
          tiempo_limite_seg INTEGER DEFAULT 40,
          precios_json TEXT NOT NULL,
          pin_admin_hash TEXT,
          ultima_actualizacion TEXT
      );

      -- Tabla 2: Cabecera de Ventas (Lotes de Cosecha)
      CREATE TABLE IF NOT EXISTS ventas (
          id_venta TEXT PRIMARY KEY,
          nombre_comprador TEXT NOT NULL,
          fecha_creacion TEXT NOT NULL,
          total_racimos INTEGER NOT NULL,
          monto_total REAL NOT NULL,
          nivel_auditoria INTEGER DEFAULT 1,
          duracion_conteo_seg INTEGER DEFAULT 0,
          foto_camion_uri TEXT NOT NULL,
          estado_sync TEXT DEFAULT 'PENDIENTE'
      );

      -- Tabla 3: Detalle de Clasificación y Secuencias
      CREATE TABLE IF NOT EXISTS detalle_conteo (
          id_detalle TEXT PRIMARY KEY,
          id_venta TEXT NOT NULL,
          producto TEXT NOT NULL,
          tamano TEXT NOT NULL,
          secuencia_json TEXT NOT NULL,
          cantidad_total INTEGER NOT NULL,
          precio_unitario REAL NOT NULL,
          subtotal REAL NOT NULL,
          FOREIGN KEY (id_venta) REFERENCES ventas (id_venta) ON DELETE CASCADE
      );

      -- Tabla 4: Evidencias Fotográficas (Factor Sorpresa)
      CREATE TABLE IF NOT EXISTS evidencias_auditoria (
          id_evidencia TEXT PRIMARY KEY,
          id_venta TEXT NOT NULL,
          producto TEXT NOT NULL,
          tamano TEXT NOT NULL,
          valor_ingresado INTEGER NOT NULL,
          foto_uri TEXT,
          tiempo_respuesta_seg INTEGER,
          alerta_sospecha INTEGER DEFAULT 0,
          fecha_captura TEXT NOT NULL,
          FOREIGN KEY (id_venta) REFERENCES ventas (id_venta) ON DELETE CASCADE
      );

      -- Insertar configuración inicial semilla (Precios por defecto) si está vacía
       INSERT OR IGNORE INTO configuracion_sistema (
           id_config, 
           nivel_auditoria, 
           precios_json, 
           ultima_actualizacion
       ) VALUES (
           1, 
           1, 
           '{"MAQUENO":{"G":9.0,"M":5.0,"P":2.0},"VERDE":{"G":3.0,"M":1.5},"SEDA":{"G":3.0,"M":2.0,"P":1.0},"ORITO":{"U":1.0}}', 
           datetime('now')
       );
    `);

    // Migración segura: actualizar valores semilla antiguos a los nuevos si coinciden exactamente
    try {
      db.execSync(`
        UPDATE configuracion_sistema
        SET max_fotos_sorpresa = 3,
            prob_grande = 0.015,
            prob_mediano = 0.06,
            prob_pequeno = 0.11,
            ultima_actualizacion = datetime('now')
        WHERE id_config = 1
          AND max_fotos_sorpresa = 2
          AND prob_grande = 0.05
          AND prob_mediano = 0.25
          AND prob_pequeno = 0.45;
      `);
    } catch (mErr) {
      console.warn('Migración de configuracion_sistema no aplicada:', mErr);
    }

    try {
      db.execSync(`ALTER TABLE configuracion_sistema ADD COLUMN pin_admin_hash TEXT;`);
    } catch (mErr) {
      if (!String(mErr?.message || mErr || '').includes('duplicate column name')) {
        console.warn('Migración pin_admin_hash no aplicada:', mErr);
      }
    }

    try {
      db.execSync(`ALTER TABLE ventas ADD COLUMN duracion_conteo_seg INTEGER DEFAULT 0;`);
    } catch (mErr) {
      if (!String(mErr?.message || mErr || '').includes('duplicate column name')) {
        console.warn('Migración duracion_conteo_seg no aplicada:', mErr);
      }
    }

    try {
      db.execSync(`ALTER TABLE ventas ADD COLUMN nivel_auditoria INTEGER DEFAULT 1;`);
    } catch (mErr) {
      if (!String(mErr?.message || mErr || '').includes('duplicate column name')) {
        console.warn('Migración nivel_auditoria no aplicada:', mErr);
      }
    }

    try {
      db.execSync(`
        UPDATE configuracion_sistema
        SET prob_grande = 0.015, prob_mediano = 0.06, prob_pequeno = 0.11, ultima_actualizacion = datetime('now')
        WHERE id_config = 1 AND prob_grande = 0.02 AND prob_mediano = 0.08 AND prob_pequeno = 0.15;
      `);
    } catch (mErr) {
      console.warn('Migración de probabilidades no aplicada:', mErr);
    }

    try {
      db.execSync(`
        UPDATE configuracion_sistema
        SET precios_json = '{"MAQUENO":{"G":9.0,"M":5.0,"P":2.0},"VERDE":{"G":3.0,"M":1.5},"SEDA":{"G":3.0,"M":2.0,"P":1.0},"ORITO":{"U":1.0}}', ultima_actualizacion = datetime('now')
        WHERE id_config = 1 AND precios_json = '{"MAQUENO":{"G":9.0,"M":5.0,"P":2.0},"VERDE":{"G":3.0,"M":1.5,"P":0.5},"SEDA":{"G":3.0,"M":2.0,"P":1.0},"ORITO":{"G":2.0,"M":1.0,"P":0.5}}';
      `);
    } catch (mErr) {
      console.warn('Migración precios_json no aplicada:', mErr);
    }

    console.log(" Base de datos AgroAudit inicializada correctamente.");
  } catch (error) {
    console.error(" Error inicializando la base de datos:", error);
  }
};

// Backwards-compatible default export (if some modules import init only)
export default {
  initDB,
  getDB,
};