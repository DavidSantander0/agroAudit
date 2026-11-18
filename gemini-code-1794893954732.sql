-- 1. Tabla de Parámetros y Precios (Feature Flags y Tarifas)
CREATE TABLE IF NOT EXISTS configuracion_sistema (
    id_config INTEGER PRIMARY KEY CHECK (id_config = 1),
    nivel_auditoria INTEGER DEFAULT 1, -- 1: Demo, 2: Sorpresa, 3: Estricto
    max_fotos_sorpresa INTEGER DEFAULT 2,
    prob_grande REAL DEFAULT 0.05,
    prob_mediano REAL DEFAULT 0.25,
    prob_pequeno REAL DEFAULT 0.45,
    tiempo_limite_seg INTEGER DEFAULT 40,
    precios_json TEXT NOT NULL, -- JSON con tarifas por producto y tamaño
    ultima_actualizacion TEXT
);

-- 2. Tabla Cabecera de Ventas (Lotes de Cosecha)
CREATE TABLE IF NOT EXISTS ventas (
    id_venta TEXT PRIMARY KEY, -- UUID generado localmente
    nombre_comprador TEXT NOT NULL,
    fecha_creacion TEXT NOT NULL,
    total_racimos INTEGER NOT NULL,
    monto_total REAL NOT NULL,
    foto_camion_uri TEXT NOT NULL,
    estado_sync TEXT DEFAULT 'PENDIENTE' -- PENDIENTE, SINCRONIZADO, ERROR
);

-- 3. Tabla de Detalle de Clasificación y Secuencias
CREATE TABLE IF NOT EXISTS detalle_conteo (
    id_detalle TEXT PRIMARY KEY,
    id_venta TEXT NOT NULL,
    producto TEXT NOT NULL, -- MAQUENO, VERDE, SEDA, ORITO
    tamano TEXT NOT NULL,   -- G, M, P
    secuencia_json TEXT NOT NULL, -- Ej: "[2, 10, 3, 1, 3, 1]"
    cantidad_total INTEGER NOT NULL,
    precio_unitario REAL NOT NULL,
    subtotal REAL NOT NULL,
    FOREIGN KEY (id_venta) REFERENCES ventas (id_venta) ON DELETE CASCADE
);

-- 4. Tabla de Evidencias Fotográficas (Factor Sorpresa)
CREATE TABLE IF NOT EXISTS evidencias_auditoria (
    id_evidencia TEXT PRIMARY KEY,
    id_venta TEXT NOT NULL,
    producto TEXT NOT NULL,
    tamano TEXT NOT NULL,
    valor_ingresado INTEGER NOT NULL, -- Ej: +3 que disparó la cámara
    foto_uri TEXT,                    -- Ruta local del archivo comprimido
    tiempo_respuesta_seg INTEGER,     -- Segundos que tardó en tomar la foto
    alerta_sospecha INTEGER DEFAULT 0, -- 1 si expiró el tiempo o falló captura
    fecha_captura TEXT NOT NULL,
    FOREIGN KEY (id_venta) REFERENCES ventas (id_venta) ON DELETE CASCADE
);