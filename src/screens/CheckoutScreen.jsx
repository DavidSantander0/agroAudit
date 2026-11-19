import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { useHarvestStore } from '../store/useHarvestStore';
import salesRepository from '../database/salesRepository';
import SurpriseCameraModal from '../components/SurpriseCameraModal';

const CheckoutScreen = ({ navigation }) => {
  const clienteActual = useHarvestStore(state => state.clienteActual);
  const conteo = useHarvestStore(state => state.conteo);
  const evidenciasTemp = useHarvestStore(state => state.evidenciasTemp);
  const reiniciarVenta = useHarvestStore(state => state.reiniciarVenta);
  const [modalVisible, setModalVisible] = React.useState(false);
  const [fotoCamionUri, setFotoCamionUri] = React.useState(null);
  const resumen = salesRepository.calcularResumenVenta(conteo);

  const onCaptureComplete = ({ foto_uri }) => {
    setFotoCamionUri(foto_uri);
    setModalVisible(false);
  };

  const confirmar = () => {
    // guardar venta completa
    const idVenta = salesRepository.guardarVentaCompleta({ nombreComprador: clienteActual || 'Venta', conteo, evidenciasTemp, fotoCamionUri });
    reiniciarVenta();
    navigation.navigate('Home');
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Resumen de Venta</Text>
      {resumen.detalles.map(d => (
        <View key={`${d.producto}-${d.tamano}`} style={styles.row}>
          <Text>{d.producto} {d.tamano}</Text>
          <Text>{d.cantidad_total} x {d.precio_unitario} = {d.subtotal}</Text>
        </View>
      ))}
      <View style={styles.row}><Text>Total racimos:</Text><Text>{resumen.totalRacimos}</Text></View>
      <View style={styles.row}><Text>Monto total:</Text><Text>{resumen.montoTotal}</Text></View>

      <TouchableOpacity style={styles.photoBtn} onPress={() => setModalVisible(true)}>
        <Text style={{ color: '#fff' }}>{fotoCamionUri ? 'Foto tomada' : 'Tomar foto del camión'}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={[styles.confirmBtn, !fotoCamionUri && { opacity: 0.5 }]} onPress={confirmar} disabled={!fotoCamionUri}>
        <Text style={{ color: '#fff' }}>CONFIRMAR Y GUARDAR VENTA</Text>
      </TouchableOpacity>

      <SurpriseCameraModal visible={modalVisible} tiempoLimiteSeg={40} mostrarTimer={false} datosToque={{}} onCaptureComplete={onCaptureComplete} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({ container: { padding: 16 }, title: { fontSize: 18, fontWeight: '800', marginBottom: 12 }, row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 }, photoBtn: { backgroundColor: '#008080', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 12 }, confirmBtn: { backgroundColor: '#006666', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 12 } });

export default CheckoutScreen;
