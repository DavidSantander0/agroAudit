import React from 'react';
import { View, Text, ScrollView, StyleSheet, Image, Modal, TouchableOpacity } from 'react-native';
import salesRepository from '../database/salesRepository';
import { subscribeSyncCompleted } from '../services/syncService';

const SaleDetailScreen = ({ route }) => {
  const idVenta = route?.params?.idVenta;
  const [data, setData] = React.useState(null);
  const [previewUri, setPreviewUri] = React.useState(null);

  React.useEffect(() => {
    if (idVenta) setData(salesRepository.getVentaDetalle(idVenta));
  }, [idVenta]);

  React.useEffect(() => {
    const unsub = subscribeSyncCompleted(() => {
      if (idVenta) {
        setData(salesRepository.getVentaDetalle(idVenta));
      }
    });
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, [idVenta]);

  if (!data?.venta) return <View style={styles.container}><Text>Cargando...</Text></View>;

  const { venta, detalles, evidencias } = data;
  const fallbackMonto = (detalles || []).reduce((acc, d) => acc + Number(d.subtotal || 0), 0);
  const montoTotal = venta.monto_total ?? fallbackMonto;
  const duracionSeg = Number(venta.duracion_conteo_seg ?? venta.duracionConteoSeg ?? 0);
  const minutos = Math.floor(duracionSeg / 60);
  const segundos = duracionSeg % 60;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Detalle de Auditoría</Text>
      <Text style={styles.line}>Comprador: {venta.nombre_comprador}</Text>
      <Text style={styles.line}>Fecha: {new Date(venta.fecha_creacion).toLocaleString()}</Text>
      <Text style={styles.line}>Estado: {venta.estado_sync}</Text>
      <Text style={styles.line}>Total racimos: {venta.total_racimos}</Text>
      <Text style={styles.line}>Monto: ${Number(montoTotal || 0).toFixed(2)}</Text>
      <Text style={styles.line}>Duración conteo: {minutos}m {segundos}s</Text>
      {Number(venta.total_racimos || 0) >= 30 && duracionSeg > 0 && duracionSeg < 180 ? (
        <Text style={styles.speedAlert}>ALERTA: POSIBLE TRANSCRIPCIÓN RÁPIDA (&lt; 3 min)</Text>
      ) : null}

      {venta.foto_camion_uri ? (
        <TouchableOpacity onPress={() => setPreviewUri(venta.foto_camion_uri)}>
          <Image source={{ uri: venta.foto_camion_uri }} style={styles.image} />
        </TouchableOpacity>
      ) : null}

      <Text style={styles.section}>Desglose</Text>
      {detalles.map((d) => (
        <View key={`${d.id_detalle}`} style={styles.card}>
          <Text style={styles.bold}>{d.producto} {d.tamano}</Text>
          <Text>{(d.secuencia || []).join(' + ')} = {d.cantidad_total}</Text>
          <Text>Precio unitario: ${Number(d.precio_unitario).toFixed(2)}</Text>
          <Text>Subtotal: ${Number(d.subtotal).toFixed(2)}</Text>
        </View>
      ))}

      <Text style={styles.section}>Evidencias</Text>
      {evidencias.map((e) => (
        <View key={e.id_evidencia} style={styles.card}>
          <Text style={styles.bold}>{e.producto} {e.tamano}</Text>
          <Text>Valor ingresado: {e.valor_ingresado}</Text>
          <Text>Tiempo respuesta: {e.tiempo_respuesta_seg ?? '-'} seg</Text>
          {Number(e.alerta_sospecha) === 1 && <Text style={styles.alert}>ALERTA SOSPECHA</Text>}
          {e.foto_uri ? (
            <TouchableOpacity onPress={() => setPreviewUri(e.foto_uri)}>
              <Image source={{ uri: e.foto_uri }} style={styles.thumb} />
            </TouchableOpacity>
          ) : null}
        </View>
      ))}

      <Modal visible={!!previewUri} transparent={false} onRequestClose={() => setPreviewUri(null)}>
        <View style={styles.previewWrap}>
          {previewUri ? <Image source={{ uri: previewUri }} style={styles.preview} resizeMode="contain" /> : null}
          <TouchableOpacity style={styles.closeBtn} onPress={() => setPreviewUri(null)}>
            <Text style={styles.closeText}>Cerrar</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 48 },
  title: { fontSize: 20, fontWeight: '800', marginBottom: 12 },
  section: { fontSize: 16, fontWeight: '800', marginTop: 16, marginBottom: 8 },
  line: { marginBottom: 4 },
  card: { backgroundColor: '#f5f5f5', padding: 12, borderRadius: 10, marginBottom: 10 },
  bold: { fontWeight: '800' },
  alert: { color: 'red', fontWeight: '800', marginTop: 6 },
  speedAlert: { color: '#d84315', fontWeight: '900', marginVertical: 10, backgroundColor: '#fff3e0', padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#ff9800' },
  image: { width: '100%', height: 220, borderRadius: 12, marginTop: 10 },
  thumb: { width: 120, height: 120, borderRadius: 8, marginTop: 8 },
  previewWrap: { flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' },
  preview: { width: '100%', height: '85%' },
  closeBtn: { position: 'absolute', bottom: 30, backgroundColor: '#fff', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 10 },
  closeText: { fontWeight: '800' },
});

export default SaleDetailScreen;