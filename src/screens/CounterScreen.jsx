import React, { useState, useEffect, useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity, Text } from 'react-native';
import { Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import CategoryTabs from '../components/CategoryTabs';
import SizeSelector from '../components/SizeSelector';
import SequenceTape from '../components/SequenceTape';
import QuickKeypad from '../components/QuickKeypad';
import SurpriseCameraModal from '../components/SurpriseCameraModal';
import { useHarvestStore } from '../store/useHarvestStore';
import { handleSurpriseEvidence } from '../services/auditEngine';
import configRepository from '../database/configRepository';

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
  const categoriaActiva = useHarvestStore(state => state.categoriaActiva);
  const tamanoActivo = useHarvestStore(state => state.tamanoActivo);
  const minLengthBloqueado = useHarvestStore(state => state.minLengthBloqueado);

  const seqActual = (conteo[categoriaActiva] && conteo[categoriaActiva][tamanoActivo]) || [];
  const subtotalActual = seqActual.reduce((a, b) => a + b, 0);
  const minBloqueado = (minLengthBloqueado && minLengthBloqueado[`${categoriaActiva}_${tamanoActivo}`]) || 0;
  const deshacerDeshabilitado = bloqueoDeshacer || seqActual.length === 0 || seqActual.length <= minBloqueado;

  const totalRacimos = useMemo(() => {
    let total = 0;
    Object.values(conteo).forEach(sizes => {
      Object.values(sizes).forEach(seq => {
        for (let i = 0; i < seq.length; i++) total += seq[i];
      });
    });
    return total;
  }, [conteo]);

  const onTriggerSurprise = (datosToque) => {
    setModalData(datosToque);
    setModalVisible(true);
  };

  const onCaptureComplete = ({ foto_uri, tiempo_respuesta_seg, alerta_sospecha }) => {
    handleSurpriseEvidence({
      id_venta: null,
      producto: modalData?.producto,
      tamano: modalData?.tamano,
      valor_ingresado: modalData?.cantidad,
      foto_uri,
      tiempo_respuesta_seg,
      alerta_sospecha,
    });
    setModalVisible(false);
  };

  useEffect(() => {
    const beforeRemove = (e) => {
      const state = useHarvestStore.getState();
      // compute live totals from store to avoid stale closure values
      let liveTotal = 0;
      const conteoLive = state.conteo || {};
      Object.values(conteoLive).forEach(sizes => { Object.values(sizes).forEach(seq => { for (let i = 0; i < seq.length; i++) liveTotal += seq[i]; }); });
      const evidenciasCount = (state.evidenciasTemp && state.evidenciasTemp.length) || 0;

      if (liveTotal > 0 || evidenciasCount > 0) {
        e.preventDefault();
        Alert.alert('Confirmar', 'Salir cancelará el lote actual. ¿Deseas continuar?', [
          { text: 'No', style: 'cancel', onPress: () => {} },
          { text: 'Sí', style: 'destructive', onPress: () => navigation.dispatch(e.data.action) }
        ]);
      }
    };

    const unsub = navigation.addListener('beforeRemove', beforeRemove);
    return () => { if (unsub) unsub(); };
  }, [navigation]);

  return (
    <SafeAreaView style={styles.container} edges={['bottom', 'left', 'right']}>
      <CategoryTabs />
      <SizeSelector />
      <SequenceTape />
      <View style={styles.bottomBar}>
        <TouchableOpacity
          onPress={deshacerUltimo}
          disabled={deshacerDeshabilitado}
          style={[styles.undoButton, deshacerDeshabilitado && { opacity: 0.5 }]}
        >
          <Text style={styles.undoText}>Deshacer último</Text>
        </TouchableOpacity>
        <Text style={styles.subtotalText}>{categoriaActiva} {tamanoActivo}: {subtotalActual}</Text>
      </View>
      <QuickKeypad onTriggerSurprise={(data) => onTriggerSurprise(data)} />

      <View style={styles.closeContainer}>
        <TouchableOpacity
          style={[styles.closeButton, totalRacimos === 0 && { opacity: 0.5 }]}
          disabled={totalRacimos === 0}
          onPress={() => navigation.navigate('Checkout')}
        >
          <Text style={styles.closeButtonText}>VER RESUMEN / CERRAR LOTE ({totalRacimos})</Text>
        </TouchableOpacity>
      </View>

      <SurpriseCameraModal
        visible={modalVisible}
        tiempoLimiteSeg={tiempoLimite}
        mostrarTimer={nivel3}
        datosToque={modalData}
        onCaptureComplete={onCaptureComplete}
      />
    </SafeAreaView>
  );
};

export default CounterScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  bottomBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8, paddingVertical: 6 },
  undoButton: { backgroundColor: '#E2E8F0', padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#64748B' },
  undoText: { color: '#0F172A', fontWeight: '600' },
  subtotalText: { alignSelf: 'center', fontWeight: '700', color: '#0F172A' },
  closeContainer: { padding: 12 },
  closeButton: { backgroundColor: '#0F5132', padding: 14, borderRadius: 8, alignItems: 'center' },
  closeButtonText: { color: '#FFFFFF', fontWeight: '800' },
});