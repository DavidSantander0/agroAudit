import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import NetInfo from '@react-native-community/netinfo';
import { AppState } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { dbFirestore, isFirebaseConfigured, isCloudinaryConfigured } from './firebaseConfig';
import salesRepository from '../database/salesRepository';
import configRepository from '../database/configRepository';

let isSyncing = false;
const syncListeners = new Set();
let wasOnline = false;

export const subscribeSyncCompleted = (listener) => {
  if (typeof listener === 'function') {
    syncListeners.add(listener);
  }
  return () => syncListeners.delete(listener);
};

export const hasInternetConnection = async () => {
  const state = await NetInfo.fetch();
  return Boolean(state.isConnected) && state.isInternetReachable !== false;
};

export const uploadImageToCloudinary = async (localUri, folder, publicId) => {
  if (!localUri) return null;
  if (localUri.startsWith('http://') || localUri.startsWith('https://')) return localUri;

  const info = await FileSystem.getInfoAsync(localUri);
  if (!info.exists) return null;

  const cloudName = String(process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME || '').trim();
  const uploadPreset = String(process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET || '').trim();
  const url = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;

  const uploadResult = await FileSystem.uploadAsync(url, localUri, {
    httpMethod: 'POST',
    uploadType: FileSystem.FileSystemUploadType.MULTIPART,
    fieldName: 'file',
    mimeType: 'image/jpeg',
    parameters: {
      upload_preset: uploadPreset,
      folder: `agroaudit/${folder}`,
      public_id: `${String(publicId)}_${Date.now()}`,
    },
  });

  let data = null;
  try {
    data = JSON.parse(uploadResult.body || '{}');
  } catch {
    data = null;
  }

  if (uploadResult.status < 200 || uploadResult.status >= 300 || !data?.secure_url) {
    throw new Error(
      data?.error?.message || `Error Cloudinary HTTP ${uploadResult.status}`
    );
  }
  return data.secure_url;
};

export const syncPendingSales = async () => {
  if (isSyncing) return { synced: 0, errors: 0, offline: false };
  isSyncing = true;
  try {
    if (!isFirebaseConfigured() || !isCloudinaryConfigured()) {
      return { synced: 0, errors: 0, offline: true };
    }
    if (!(await hasInternetConnection())) {
      return { synced: 0, errors: 0, offline: true };
    }

    const pendientes = salesRepository.getPendingSales();
    let synced = 0;
    let errors = 0;

    for (const item of pendientes) {
      try {
        const { venta, detalles, evidencias } = salesRepository.getVentaDetalle(item.id_venta);
        if (!venta) throw new Error('Venta no encontrada');

        const fotoCamionUrl = await uploadImageToCloudinary(venta.foto_camion_uri, `ventas/${venta.id_venta}`, `camion_${venta.id_venta}`);
        const evidenciasPayload = [];
        for (const ev of evidencias || []) {
          const fotoUrl = ev.foto_uri ? await uploadImageToCloudinary(ev.foto_uri, `ventas/${venta.id_venta}`, `ev_${ev.id_evidencia}`) : null;
          evidenciasPayload.push({
            id_evidencia: ev.id_evidencia,
            producto: ev.producto,
            tamano: ev.tamano,
            valor_ingresado: ev.valor_ingresado,
            foto_url: fotoUrl,
            tiempo_respuesta_seg: ev.tiempo_respuesta_seg,
            alerta_sospecha: ev.alerta_sospecha,
            fecha_captura: ev.fecha_captura,
          });
        }

        const payload = {
          id_venta: venta.id_venta,
          nombre_comprador: venta.nombre_comprador,
          fecha_creacion: venta.fecha_creacion,
          total_racimos: venta.total_racimos,
          monto_total: venta.monto_total,
          nivel_auditoria: Number(venta.nivel_auditoria || 1),
          duracion_conteo_seg: Number(venta.duracion_conteo_seg || 0),
          foto_camion_url: fotoCamionUrl,
          evidencias_count: evidenciasPayload.length,
          alertas_count: evidenciasPayload.filter((e) => Number(e.alerta_sospecha) === 1).length,
          synced_at: serverTimestamp(),
          detalles: (detalles || []).map((d) => ({
            producto: d.producto,
            tamano: d.tamano,
            secuencia: d.secuencia,
            cantidad_total: d.cantidad_total,
            precio_unitario: d.precio_unitario,
            subtotal: d.subtotal,
          })),
          evidencias: evidenciasPayload,
        };

        await setDoc(doc(dbFirestore, 'ventas', venta.id_venta), payload);
        salesRepository.updateSaleSyncStatus(venta.id_venta, 'SINCRONIZADO');
        synced += 1;
      } catch (err) {
        console.warn('Error sincronizando venta:', item.id_venta, err);
        salesRepository.updateSaleSyncStatus(item.id_venta, 'ERROR');
        errors += 1;
      }
    }

    if (synced > 0) {
      syncListeners.forEach((listener) => {
        try {
          listener({ synced, errors });
        } catch (err) {
          console.warn('Error notificando sincronización:', err);
        }
      });
    }

    return { synced, errors, offline: false };
  } finally {
    isSyncing = false;
  }
};

export const startAutoSync = () => {
  const netUnsub = NetInfo.addEventListener((state) => {
    const isOnline = Boolean(state.isConnected) && state.isInternetReachable !== false;
    if (isOnline && !wasOnline) {
      pullRemoteConfig().catch(() => {});
      syncPendingSales().catch(() => {});
    }
    wasOnline = isOnline;
  });

  const appStateSub = AppState.addEventListener('change', (nextState) => {
    if (nextState === 'active') {
      pullRemoteConfig().catch(() => {});
      syncPendingSales().catch(() => {});
    }
  });

  return () => {
    if (typeof netUnsub === 'function') netUnsub();
    else if (netUnsub && typeof netUnsub.remove === 'function') netUnsub.remove();

    if (appStateSub && typeof appStateSub.remove === 'function') appStateSub.remove();
  };
};

export const pullRemoteConfig = async () => {
  try {
    if (!isFirebaseConfigured()) return { updated: false };
    if (!(await hasInternetConnection())) return { updated: false };

    const localCfg = configRepository.getConfig();
    const snap = await getDoc(doc(dbFirestore, 'configuracion', 'sistema'));
    if (!snap.exists()) return { updated: false };

    const data = snap.data() || {};
    if (data.updated_at) {
      const remoteMs = typeof data.updated_at?.toMillis === 'function'
        ? data.updated_at.toMillis()
        : Date.parse(data.updated_at);
      const localRaw = localCfg?.ultima_actualizacion;
      const localMs = localRaw
        ? Date.parse(String(localRaw).includes('T') ? String(localRaw) : `${String(localRaw).replace(' ', 'T')}Z`)
        : null;
      if (!Number.isNaN(remoteMs) && remoteMs && localMs && remoteMs <= localMs) {
        return { updated: false };
      }
    }

    const updates = {};
    const allowed = ['nivel_auditoria', 'max_fotos_sorpresa', 'prob_grande', 'prob_mediano', 'prob_pequeno', 'tiempo_limite_seg', 'pin_admin_hash'];
    allowed.forEach((key) => {
      if (data[key] !== undefined && data[key] !== null && data[key] !== '') updates[key] = data[key];
    });
    if (data.precios_json !== undefined && data.precios_json !== null) {
      updates.precios_json = typeof data.precios_json === 'string' ? data.precios_json : JSON.stringify(data.precios_json);
    }

    if (Object.keys(updates).length === 0) return { updated: false };
    configRepository.updateConfig(updates);
    return { updated: true };
  } catch (err) {
    console.warn('pullRemoteConfig falló:', err);
    return { updated: false };
  }
};

export default {
  hasInternetConnection,
  uploadImageToCloudinary,
  syncPendingSales,
  pullRemoteConfig,
};