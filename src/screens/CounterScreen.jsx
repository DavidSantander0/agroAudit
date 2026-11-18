import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Text } from 'react-native';
import CategoryTabs from '../components/CategoryTabs';
import SizeSelector from '../components/SizeSelector';
import SequenceTape from '../components/SequenceTape';
import QuickKeypad from '../components/QuickKeypad';
import SurpriseCameraModal from '../components/SurpriseCameraModal';
import { useHarvestStore } from '../store/useHarvestStore';
import { handleSurpriseEvidence } from '../services/auditEngine';
import { SafeAreaView } from 'react-native-safe-area-context';

const CounterScreen = () => {
  const [modalVisible, setModalVisible] = useState(false);
  const [modalData, setModalData] = useState(null);
  const tiempoLimite = 40; // default; could leerse desde DB
  const nivel3 = false; // placeholder: leer desde configRepository si necesario

  const bloqueoDeshacer = useHarvestStore(state => state.bloqueoDeshacer);

  const onTriggerSurprise = (datosToque) => {
    setModalData(datosToque);
    setModalVisible(true);
  };

  const onCaptureComplete = ({ foto_uri, tiempo_respuesta_seg, alerta_sospecha }) => {
    // registrar evidencia temporal y bloquear deshacer a través de auditEngine
    handleSurpriseEvidence({ id_venta: null, producto: modalData.producto, tamano: modalData.tamano, valor_ingresado: modalData.cantidad, foto_uri, tiempo_respuesta_seg, alerta_sospecha });
    setModalVisible(false);
  };

  const deshacerUltimo = useHarvestStore(state => state.deshacerUltimo);

  return (
    <SafeAreaView style={styles.container}>
      <CategoryTabs />
      <SizeSelector />
      <SequenceTape />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8 }}>
        <TouchableOpacity onPress={deshacerUltimo} disabled={bloqueoDeshacer} style={{ opacity: bloqueoDeshacer ? 0.5 : 1, backgroundColor: '#ddd', padding: 10, borderRadius: 8 }}>
          <Text>Deshacer último</Text>
        </TouchableOpacity>
      </View>
      <QuickKeypad onTriggerSurprise={onTriggerSurprise} />

      <SurpriseCameraModal visible={modalVisible} tiempoLimiteSeg={tiempoLimite} mostrarTimer={nivel3} datosToque={modalData} onCaptureComplete={onCaptureComplete} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingHorizontal: 4,
  },
});

export default CounterScreen;