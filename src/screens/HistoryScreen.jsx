import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { getDB } from '../database/dbInit';
import syncService from '../services/syncService';
import { useState } from 'react';

const HistoryScreen = ({ navigation }) => {
  const [ventas, setVentas] = useState([]);

  const load = () => {
    try {
      const db = getDB();
      const rows = db.getAllSync(`SELECT v.*, (SELECT COUNT(*) FROM evidencias_auditoria e WHERE e.id_venta = v.id_venta) as evidencias_count, (SELECT SUM(CASE WHEN e.alerta_sospecha = 1 THEN 1 ELSE 0 END) FROM evidencias_auditoria e WHERE e.id_venta = v.id_venta) as alertas_count FROM ventas v ORDER BY fecha_creacion DESC`, []);
      // format fields
      const formatted = rows.map(r => ({
        ...r,
        monto_total: Number(r.monto_total),
        fecha_creacion: new Date(r.fecha_creacion).toLocaleString(),
      }));
      setVentas(formatted);
    } catch (err) { console.error(err); }
  };

  React.useEffect(() => { load(); }, []);

  const onSync = async () => {
    const ok = await syncService.syncPending();
    load();
    Alert.alert('Sincronización', ok ? 'Sincronización completada' : 'Error al sincronizar');
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Historial de Ventas</Text>
      <TouchableOpacity style={{ backgroundColor: '#008080', padding: 10, borderRadius: 8, marginBottom: 12 }} onPress={onSync}><Text style={{ color: '#fff' }}>Sincronizar pendientes</Text></TouchableOpacity>
      {ventas.length === 0 ? (
        <View style={{ padding: 12 }}><Text style={{ color: '#666' }}>No hay ventas registradas.</Text></View>
      ) : (ventas.map(v => (
        <View key={v.id_venta} style={styles.item}>
          <Text style={styles.buyer}>{v.nombre_comprador}</Text>
          <Text>{v.fecha_creacion}</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <Text>Racimos: {v.total_racimos}</Text>
            <Text>Monto: ${v.monto_total.toFixed(2)}</Text>
            <Text>Evidencias: {v.evidencias_count}</Text>
            <Text>Alertas: {v.alertas_count || 0}</Text>
            <Text>{v.estado_sync}</Text>
          </View>
        </View>
      )))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({ container: { padding: 16 }, title: { fontSize: 18, fontWeight: '800', marginBottom: 12 }, item: { backgroundColor: '#fff', padding: 12, borderRadius: 8, marginBottom: 10 }, buyer: { fontWeight: '700' } });

export default HistoryScreen;
