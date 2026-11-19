import React, { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { useHarvestStore } from '../store/useHarvestStore';
import salesRepository from '../database/salesRepository';
import SurpriseCameraModal from '../components/SurpriseCameraModal';

const CheckoutScreen = ({ navigation }) => {
  const clienteActual = useHarvestStore(state => state.clienteActual);
  const conteo = useHarvestStore(state => state.conteo);
  const evidenciasTemp = useHarvestStore(state => state.evidenciasTemp);
  const reiniciarVenta = useHarvestStore(state => state.reiniciarVenta);
  const [modalVisible, setModalVisible] = useState(false);
  const [fotoCamionUri, setFotoCamionUri] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const resumen = useMemo(() => salesRepository.calcularResumenVenta(conteo), [conteo]);

  const onCaptureComplete = ({ foto_uri, cancelled } = {}) => {
    setFotoCamionUri(foto_uri);
    setModalVisible(false);
    return { foto_uri, cancelled };
  };

  const confirmar = () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const idVenta = salesRepository.guardarVentaCompleta({ nombreComprador: clienteActual || 'Venta', conteo, evidenciasTemp, fotoCamionUri });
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
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Resumen de Venta</Text>
      <Text style={{ marginBottom: 8, fontWeight: '700' }}>Comprador: {clienteActual || 'Venta General'}</Text>
      {resumen.detalles.map(d => (
        <View key={`${d.producto}-${d.tamano}`} style={styles.row}>
          <Text>{d.producto} {d.tamano}</Text>
          <Text>{d.cantidad_total} x ${d.precio_unitario.toFixed(2)} = ${d.subtotal.toFixed(2)}</Text>
        </View>
      ))}
      <View style={styles.row}><Text>Total racimos:</Text><Text>{resumen.totalRacimos}</Text></View>
      <View style={styles.row}><Text>Monto total:</Text><Text>${resumen.montoTotal.toFixed(2)}</Text></View>

      <TouchableOpacity style={styles.photoBtn} onPress={() => setModalVisible(true)}>
        <Text style={{ color: '#fff' }}>{fotoCamionUri ? 'Foto tomada' : 'Tomar foto del camión'}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={[styles.confirmBtn, !fotoCamionUri && { opacity: 0.5 }]} onPress={confirmar} disabled={!fotoCamionUri || isSaving}>
        <Text style={{ color: '#fff' }}>{isSaving ? 'Guardando...' : 'CONFIRMAR Y GUARDAR VENTA'}</Text>
      </TouchableOpacity>

      <SurpriseCameraModal visible={modalVisible} tiempoLimiteSeg={40} mostrarTimer={false} datosToque={{}} onCaptureComplete={(res) => {
        const result = res || {};
        onCaptureComplete(result);
        if (!result.cancelled && !result.foto_uri) {
          Alert.alert('Captura fallida', 'No se tomó la foto del camión.');
        }
      }} allowCancel={true} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({ container: { padding: 16 }, title: { fontSize: 18, fontWeight: '800', marginBottom: 12 }, row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 }, photoBtn: { backgroundColor: '#008080', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 12 }, confirmBtn: { backgroundColor: '#006666', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 12 } });

export default CheckoutScreen;
