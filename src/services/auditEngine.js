import configRepository from '../database/configRepository';
import { useHarvestStore } from '../store/useHarvestStore';
import * as Crypto from 'expo-crypto';

/**
 * Decide si se debe activar la foto sorpresa tras un toque.
 * Respeta nivel_auditoria y rachas en memoria del store.
 */
export const shouldTriggerSurprise = (cantidad = 1) => {
  const cfg = configRepository.getConfig();
  if (!cfg) return false;

  const nivel = Number(cfg.nivel_auditoria || 1);
  if (nivel <= 1) return false;

  const store = useHarvestStore.getState();

  // Determine dynamic limiteLote
  let limiteLote = store.limiteFotosLote;
  if (limiteLote === null) {
    const maxCfg = Number(cfg.max_fotos_sorpresa ?? 3);
    if (maxCfg <= 1) {
      limiteLote = maxCfg;
    } else {
      const minV = Math.max(2, maxCfg - 1);
      const maxV = maxCfg;
      limiteLote = Math.floor(Math.random() * (maxV - minV + 1)) + minV;
    }
    store.setLimiteFotosLote(limiteLote);
  }

  if ((store.fotosSorpresaTomadas || 0) >= limiteLote) return false;

  const tam = store.tamanoActivo; // 'G'|'M'|'P'
  const vol = Number(cantidad) || 1;

  // Calentamiento inicial: evitar disparos en primeros 2 toques salvo grandes volúmenes
  if ((store.toquesTotales || 0) <= 2 && !(vol >= 10 && (tam === 'M' || tam === 'P'))) return false;

  // Enfriamiento tras foto previa
  if ((store.fotosSorpresaTomadas || 0) > 0) {
    if ((store.toquesDesdeUltimaFoto || 0) < (store.cooldownToquesActual || 0)) return false;
    if (store.timestampUltimaFoto) {
      const segTranscurridos = (Date.now() - store.timestampUltimaFoto) / 1000;
      if (segTranscurridos < 30 && (store.toquesDesdeUltimaFoto || 0) < ((store.cooldownToquesActual || 0) + 3)) return false;
    }
  }

  // Probabilidades base con nuevos fallbacks
  const pG = Number(cfg.prob_grande ?? 0.02);
  const pM = Number(cfg.prob_mediano ?? 0.08);
  const pP = Number(cfg.prob_pequeno ?? 0.15);

  let pBase = pG;
  if (tam === 'M') pBase = pM;
  if (tam === 'P') pBase = pP;

  // Factor de volumen
  const fVolumen = vol <= 2 ? 0.7 : vol <= 5 ? 1.0 : vol <= 9 ? 1.4 : 1.8;

  // Presión progresiva (bProgreso)
  const exceso = Math.max(0, (store.toquesDesdeUltimaFoto || 0) - (store.cooldownToquesActual || 0));
  let bProgreso = 0;
  if (tam === 'M' || tam === 'P') bProgreso = Math.min(0.25, exceso * 0.03);
  else bProgreso = Math.min(0.08, exceso * 0.01);

  // Bono de racha
  const lastGlobal = (store.tapsHistory || []).slice(-4);
  const bRacha = (lastGlobal.length === 4 && lastGlobal.every(s => s === 'M' || s === 'P')) ? 0.20 : 0;

  const pCombined = (pBase * fVolumen) + bProgreso + bRacha;
  const threshold = Math.min(0.65, pCombined);

  return Math.random() < threshold;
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
  // Limpiar racha para evitar disparos inmediatos consecutivos
  useHarvestStore.getState().limpiarRacha();

  return evidencia;
};

export default {
  shouldTriggerSurprise,
  handleSurpriseEvidence,
};
