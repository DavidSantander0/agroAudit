import NetInfo from '@react-native-community/netinfo';
import { getDB } from '../database/dbInit';

const isConnected = async () => {
  const state = await NetInfo.fetch();
  return state.isConnected && state.isInternetReachable;
};

const syncPending = async () => {
  const connected = await isConnected();
  if (!connected) return false;

  try {
    const db = getDB();
    const pendientes = db.getAllSync(`SELECT * FROM ventas WHERE estado_sync = 'PENDIENTE'`, []);
    pendientes.forEach(v => {
      db.runSync(`UPDATE ventas SET estado_sync = 'SINCRONIZADO' WHERE id_venta = ?`, [v.id_venta]);
    });
    return true;
  } catch (err) {
    console.error('Error sincronizando:', err);
    return false;
  }
};

export default {
  isConnected,
  syncPending,
};
