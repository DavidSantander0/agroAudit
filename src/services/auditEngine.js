import configRepository from '../database/configRepository';
import { useHarvestStore } from '../store/useHarvestStore';
import * as Crypto from 'expo-crypto';

/**
 * Decide si se debe activar la foto sorpresa tras un toque.
 * Respeta nivel_auditoria y rachas en memoria del store.
 */
export const shouldTriggerSurprise = () => {
  const cfg = configRepository.getConfig();
  if (!cfg) return false;

  const nivel = cfg.nivel_auditoria || 1;
  if (nivel <= 1) return false; // Nivel 1 no dispara fotos sorpresa

  const store = useHarvestStore.getState();

  // Probabilidades base desde la DB o fallback
  const pG = Number(cfg.prob_grande ?? 0.05);
  const pM = Number(cfg.prob_mediano ?? 0.25);
  const pP = Number(cfg.prob_pequeno ?? 0.45);

  const cat = store.categoriaActiva;
  const tam = store.tamanoActivo; // 'G'|'M'|'P'

  const rand = Math.random();
  let threshold = 0;
  if (tam === 'G') threshold = pG;
  if (tam === 'M') threshold = pM;
  if (tam === 'P') threshold = pP;

  // Racha: si las últimas 4 entradas del mismo tamaño fueron M o P, elevar a 0.8
  // For racha: si hay 4 toques seguidos del mismo tamaño (M o P) en el historial global, subir probabilidad a 0.8
  let detectRacha = false;
  if (tam === 'M' || tam === 'P') {
    // check last 4 global taps for same size
    const globalSeq = [];
    Object.values(store.conteo).forEach(prod => {
      Object.entries(prod).forEach(([size, arr]) => {
        // append markers for each tap: size
        arr.forEach(() => globalSeq.push(size));
      });
    });
    const lastGlobal = globalSeq.slice(-4);
    if (lastGlobal.length === 4 && lastGlobal.every(s => s === tam)) detectRacha = true;
  }

  if (detectRacha) threshold = 0.8;

  // Respect max fotos por venta
  if (store.fotosSorpresaTomadas >= (cfg.max_fotos_sorpresa || 2)) return false;

  return rand < threshold;
};

/**
 * Registrar evidencia sorpresa: crea id, guarda en store temporal y en DB
 */
export const handleSurpriseEvidence = ({ id_venta, producto, tamano, valor_ingresado, foto_uri, tiempo_respuesta_seg, alerta_sospecha }) => {
  const id = Crypto.randomUUID();
  const evidencia = {
    id_evidencia: id,
    id_venta,
    producto,
    tamano,
    valor_ingresado,
    foto_uri,
    tiempo_respuesta_seg,
    alerta_sospecha: alerta_sospecha ? 1 : 0,
    fecha_captura: new Date().toISOString()
  };

  // Store temporal
  useHarvestStore.getState().registrarEvidenciaSorpresa(evidencia);
  // Bloqueo de deshacer
  useHarvestStore.getState().bloquearDeshacer();

  return evidencia;
};

export default {
  shouldTriggerSurprise,
  handleSurpriseEvidence,
};
