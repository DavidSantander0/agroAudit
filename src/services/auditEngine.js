import configRepository from '../database/configRepository';
import { useHarvestStore } from '../store/useHarvestStore';
import * as Crypto from 'expo-crypto';

/**
 * Decide si se debe activar la foto sorpresa tras un toque.
 * Recibe categoría, tamaño y volumen para calibrar el motor de auditoría.
 */
export const shouldTriggerSurprise = (categoriaOrObj, tamanoArg, valorArg) => {
  const cfg = configRepository.getConfig();
  if (!cfg) return false;

  const input = typeof categoriaOrObj === 'object' && categoriaOrObj !== null
    ? categoriaOrObj
    : { categoria: categoriaOrObj, tamano: tamanoArg, valor: valorArg };

  const categoria = input.categoria || input.producto || useHarvestStore.getState().categoriaActiva;
  const tamano = input.tamano || input.size || useHarvestStore.getState().tamanoActivo;
  const valor = Number(input.valor ?? input.cantidad ?? valorArg ?? 1) || 1;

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

  const tam = tamano; // 'G'|'M'|'P'|'U'
  const vol = valor;

  // Calentamiento inicial: evitar disparos en los primeros 4 toques salvo grandes volúmenes
  if ((store.toquesTotales || 0) < 4 && !(categoria === 'MAQUENO' && (tam === 'M' || tam === 'P') && vol >= 5)) return false;

  // Enfriamiento tras foto previa
  if ((store.fotosSorpresaTomadas || 0) > 0) {
    if ((store.toquesDesdeUltimaFoto || 0) < (store.cooldownToquesActual || 0)) return false;
    if (store.timestampUltimaFoto) {
      const segTranscurridos = (Date.now() - store.timestampUltimaFoto) / 1000;
      if (segTranscurridos < 90 && (store.toquesDesdeUltimaFoto || 0) < ((store.cooldownToquesActual || 0) + 3)) return false;
    }
  }

  // Probabilidades base con nuevos fallbacks
  const pG = Number(cfg.prob_grande ?? 0.015);
  const pM = Number(cfg.prob_mediano ?? 0.06);
  const pP = Number(cfg.prob_pequeno ?? 0.11);

  let pBase = pG;
  if (tam === 'M') pBase = pM;
  if (tam === 'P') pBase = pP;
  if (tam === 'U') pBase = 0.01;

  const PRODUCT_WEIGHTS = {
    MAQUENO: 1.5,
    VERDE: 1.0,
    SEDA: 0.65,
    ORITO: 0.2,
  };

  pBase *= (PRODUCT_WEIGHTS[categoria] || 1.0);

  // Factor de volumen
  const fVolumen = vol === 1 ? 0.2 : vol === 2 ? 0.65 : vol <= 5 ? 1.25 : 1.9;

  // Presión progresiva (bProgreso)
  const exceso = Math.max(0, (store.toquesDesdeUltimaFoto || 0) - (store.cooldownToquesActual || 0));
  let bProgreso = 0;
  if (tam === 'M' || tam === 'P') bProgreso = Math.min(0.20, exceso * 0.02);
  else bProgreso = Math.min(0.06, exceso * 0.008);

  // Bono de racha
  const ultimos6 = (store.tapsHistory || []).slice(-6);
  const bRacha = (ultimos6.length === 6 && ultimos6.every((item) => {
    const tTam = typeof item === 'string' ? item : item?.tam;
    const tValor = typeof item === 'string' ? 1 : Number(item?.valor || 0);
    return (tTam === 'M' || tTam === 'P') && tValor >= 2;
  })) ? 0.15 : 0;

  const pCombined = (pBase * fVolumen) + bProgreso + bRacha;
  const threshold = Math.min(0.50, pCombined);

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
