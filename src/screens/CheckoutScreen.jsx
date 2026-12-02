import React, { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { useHarvestStore, DEFAULT_BUYER } from '../store/useHarvestStore';
import salesRepository from '../database/salesRepository';
import SurpriseCameraModal from '../components/SurpriseCameraModal';
import { syncPendingSales } from '../services/syncService';

const CheckoutScreen = ({ navigation }) => {
  const clienteActual = useHarvestStore(state => state.clienteActual);
  const conteo = useHarvestStore(state => state.conteo);
  const evidenciasTemp = useHarvestStore(state => state.evidenciasTemp);
  const inicioLoteTs = useHarvestStore(state => state.inicioLoteTs);
  const reiniciarVenta = useHarvestStore(state => state.reiniciarVenta);
  const [modalVisible, setModalVisible] = useState(false);
  const [fotoCamionUri, setFotoCamionUri] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const resumen = useMemo(() => salesRepository.calcularResumenVenta(conteo), [conteo]);

  const onCaptureComplete = ({ foto_uri, cancelled } = {}) => {
    setModalVisible(false);
    if (cancelled) return;
    if (foto_uri) {
      setFotoCamionUri(foto_uri);
    } else {
      Alert.alert('Captura fallida', 'No se tomó la foto del camión.');
    }
  };

  const confirmar = () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const inicioTs = useHarvestStore.getState().inicioLoteTs;
      const duracionConteoSeg = inicioTs ? Math.max(1, Math.round((Date.now() - inicioTs) / 1000)) : 0;
      const idVenta = salesRepository.guardarVentaCompleta({ nombreComprador: clienteActual || DEFAULT_BUYER, conteo, evidenciasTemp, fotoCamionUri, duracionConteoSeg });
      syncPendingSales().catch(() => {});
      reiniciarVenta();
      Alert.alert('Venta guardada', `ID: ${idVenta}`);
      navigation.popToTop();
    } catch (err) {
      console.error('Error guardando venta:', err);
      Alert.alert('Error', 'No se pudo guardar la venta. Inténtalo de nuevo.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} style={{ flex: 1, backgroundColor: '#F1F5F9' }}>
      <Text style={styles.title}>Resumen de Venta</Text>
      <Text style={styles.mainText}>Comprador: {clienteActual || DEFAULT_BUYER}</Text>
      {resumen.detalles.map(d => (
        <View key={`${d.producto}-${d.tamano}`} style={styles.row}>
          <Text style={styles.mainText}>{d.producto} {d.tamano}</Text>
          <Text style={styles.mainText}>{d.cantidad_total} x ${d.precio_unitario.toFixed(2)} = ${d.subtotal.toFixed(2)}</Text>
        </View>
      ))}
      <View style={styles.row}><Text style={styles.mainText}>Total racimos:</Text><Text style={styles.mainText}>{resumen.totalRacimos}</Text></View>
      <View style={styles.row}><Text style={styles.mainText}>Monto total:</Text><Text style={styles.mainText}>${resumen.montoTotal.toFixed(2)}</Text></View>

      <TouchableOpacity style={styles.photoBtn} onPress={() => setModalVisible(true)}>
        <Text style={{ color: '#fff' }}>{fotoCamionUri ? 'Foto tomada' : 'Tomar foto del camión'}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={[styles.confirmBtn, !fotoCamionUri && { opacity: 0.5 }]} onPress={confirmar} disabled={!fotoCamionUri || isSaving}>
        <Text style={{ color: '#fff' }}>{isSaving ? 'Guardando...' : 'CONFIRMAR Y GUARDAR VENTA'}</Text>
      </TouchableOpacity>

      <SurpriseCameraModal visible={modalVisible} tiempoLimiteSeg={40} mostrarTimer={false} datosToque={{}} onCaptureComplete={(res) => onCaptureComplete(res || {})} allowCancel={true} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({ container: { padding: 16, paddingBottom: 48 }, title: { fontSize: 18, fontWeight: '800', marginBottom: 12, color: '#0F172A' }, mainText: { color: '#0F172A' }, row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#CBD5E1' }, photoBtn: { backgroundColor: '#1E3A8A', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 12 }, confirmBtn: { backgroundColor: '#0F5132', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 12 } });

export default CheckoutScreen;
