import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, Text } from 'react-native';
import CategoryTabs from '../components/CategoryTabs';
import SizeSelector from '../components/SizeSelector';
import SequenceTape from '../components/SequenceTape';
import QuickKeypad from '../components/QuickKeypad';
import SurpriseCameraModal from '../components/SurpriseCameraModal';
import { useHarvestStore } from '../store/useHarvestStore';
import { handleSurpriseEvidence } from '../services/auditEngine';
import { getDB } from '../database/dbInit';
import salesRepository from '../database/salesRepository';
import configRepository from '../database/configRepository';
import { SafeAreaView } from 'react-native-safe-area-context';

const CounterScreen = ({ navigation }) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [modalData, setModalData] = useState(null);
  const [tiempoLimite, setTiempoLimite] = useState(40);
  const [nivel3, setNivel3] = useState(false);

  useEffect(() => {
    const cfg = configRepository.getConfig();
    if (cfg) {
      setTiempoLimite(cfg.tiempo_limite_seg || 40);
      setNivel3(cfg.nivel_auditoria === 3);
    }
  }, []);

  const bloqueoDeshacer = useHarvestStore(state => state.bloqueoDeshacer);
  const deshacerUltimo = useHarvestStore(state => state.deshacerUltimo);
  const conteo = useHarvestStore(state => state.conteo);
  const resumen = salesRepository.calcularResumenVenta(conteo);

  const onTriggerSurprise = (datosToque) => {
    setModalData(datosToque);
    setModalVisible(true);
  };

  const onCaptureComplete = ({ foto_uri, tiempo_respuesta_seg, alerta_sospecha }) => {
    // registrar evidencia temporal y bloquear deshacer a través de auditEngine
    handleSurpriseEvidence({ id_venta: null, producto: modalData?.producto, tamano: modalData?.tamano, valor_ingresado: modalData?.cantidad, foto_uri, tiempo_respuesta_seg, alerta_sospecha });
    setModalVisible(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <CategoryTabs />
      <SizeSelector />
      <SequenceTape />
      <View style={styles.bottomBar}>
        <TouchableOpacity onPress={deshacerUltimo} disabled={bloqueoDeshacer} style={[styles.undoButton, bloqueoDeshacer && { opacity: 0.5 }]}>
          <Text style={styles.undoText}>Deshacer último</Text>
        </TouchableOpacity>
      </View>
      <QuickKeypad onTriggerSurprise={onTriggerSurprise} />

      <View style={styles.closeContainer}>
        <TouchableOpacity style={[styles.closeButton, resumen.totalRacimos === 0 && { opacity: 0.5 }]} disabled={resumen.totalRacimos === 0} onPress={() => navigation.navigate('Checkout')}>
          <Text style={styles.closeButtonText}>VER RESUMEN / CERRAR LOTE</Text>
        </TouchableOpacity>
      </View>

      <SurpriseCameraModal visible={modalVisible} tiempoLimiteSeg={tiempoLimite} mostrarTimer={nivel3} datosToque={modalData} onCaptureComplete={onCaptureComplete} />
    </SafeAreaView>
  );
};

export default CounterScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  bottomBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8, paddingVertical: 6 },
  undoButton: { backgroundColor: '#ddd', padding: 10, borderRadius: 8 },
  undoText: { color: '#000', fontWeight: '600' },
  closeContainer: { padding: 12 },
  closeButton: { backgroundColor: '#006666', padding: 14, borderRadius: 8, alignItems: 'center' },
  closeButtonText: { color: '#fff', fontWeight: '800' }
});