import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import salesRepository from '../database/salesRepository';
import { syncPendingSales, subscribeSyncCompleted } from '../services/syncService';
import { OCCASIONAL_BUYER } from '../store/useHarvestStore';

const HistoryScreen = ({ navigation, route }) => {
  const isAdmin = Boolean(route?.params?.isAdmin);
  const [ventas, setVentas] = React.useState([]);
  const [syncing, setSyncing] = React.useState(false);

  const load = React.useCallback(() => {
    try {
      const rows = salesRepository.getVentas();
      setVentas((rows || []).map((r) => ({
        ...r,
        monto_total: Number(r.monto_total ?? r.montoTotal ?? 0),
        fecha_local: new Date(r.fecha_creacion).toLocaleString(),
      })));
    } catch (err) {
      console.error(err);
    }
  }, []);

  React.useEffect(() => {
    load();
    const unsub = navigation.addListener('focus', load);
    const unsubSync = subscribeSyncCompleted(() => {
      load();
    });
    return () => {
      if (typeof unsub === 'function') unsub();
      if (typeof unsubSync === 'function') unsubSync();
    };
  }, [navigation, load]);

  const onSync = async () => {
    setSyncing(true);
    const result = await syncPendingSales();
    load();
    setSyncing(false);
    if (result.offline) {
      Alert.alert('Sincronización', 'Sin conexión');
      return;
    }
    Alert.alert('Sincronización', `Sincronizadas: ${result.synced}\nErrores: ${result.errors}`);
  };

  return (
    <ScrollView contentContainerStyle={styles.container} style={{ flex: 1, backgroundColor: '#F1F5F9' }}>
      <Text style={styles.title}>Historial de Ventas</Text>
      {isAdmin && (
        <TouchableOpacity style={styles.syncBtn} onPress={onSync} disabled={syncing}>
          <Text style={styles.syncText}>{syncing ? 'Sincronizando...' : 'Sincronizar pendientes'}</Text>
        </TouchableOpacity>
      )}
      {ventas.length === 0 ? (
        <View style={{ padding: 12 }}><Text style={{ color: '#475569' }}>No hay ventas registradas.</Text></View>
      ) : ventas.map((v) => {
        const Card = isAdmin ? TouchableOpacity : View;
        const cardProps = isAdmin ? { onPress: () => navigation.navigate('SaleDetail', { idVenta: v.id_venta }) } : {};
        return (
          <Card key={v.id_venta} style={styles.item} {...cardProps}>
            <Text style={styles.buyer}>{v.nombre_comprador}</Text>
            {isAdmin && v.nombre_comprador === OCCASIONAL_BUYER ? (
              <View style={styles.occasionalBadge}><Text style={styles.occasionalBadgeText}>VENTA OCASIONAL</Text></View>
            ) : null}
            <Text style={styles.secondary}>{v.fecha_local}</Text>
            <View style={styles.row}>
              <Text style={styles.secondary}>Racimos: {v.total_racimos}</Text>
              {isAdmin && <Text style={styles.secondary}>Monto: ${Number(v.monto_total ?? v.montoTotal ?? 0).toFixed(2)}</Text>}
              {isAdmin && <Text style={styles.secondary}>Evidencias: {v.evidencias_count}</Text>}
              {isAdmin && <Text style={Number(v.alertas_count || 0) > 0 ? styles.alert : styles.secondary}>Alertas: {v.alertas_count || 0}</Text>}
              <Text style={styles.secondary}>{v.estado_sync}</Text>
            </View>
          </Card>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 48 },
  title: { fontSize: 18, fontWeight: '800', marginBottom: 12, color: '#0F172A' },
  syncBtn: { backgroundColor: '#1E3A8A', padding: 10, borderRadius: 8, marginBottom: 12, alignItems: 'center' },
  syncText: { color: '#fff', fontWeight: '700' },
  item: { backgroundColor: '#FFFFFF', padding: 12, borderRadius: 8, marginBottom: 10, borderWidth: 1, borderColor: '#CBD5E1' },
  buyer: { fontWeight: '700', color: '#0F172A' },
  secondary: { color: '#475569' },
  occasionalBadge: { backgroundColor: '#FFF3E0', borderWidth: 1, borderColor: '#EA580C', alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, marginTop: 6, marginBottom: 6 },
  occasionalBadgeText: { color: '#C2410C', fontWeight: '800' },
  row: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' },
  alert: { color: '#B91C1C', fontWeight: '700' },
});

export default HistoryScreen;