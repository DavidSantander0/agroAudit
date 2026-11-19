import React, { useEffect, useRef, useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';

const SurpriseCameraModal = ({ visible, tiempoLimiteSeg = 40, mostrarTimer = false, datosToque = {}, onCaptureComplete }) => {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef(null);
  const [secondsLeft, setSecondsLeft] = useState(tiempoLimiteSeg);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    let timer;
    if (visible && mostrarTimer) {
      setSecondsLeft(tiempoLimiteSeg);
      setRunning(true);
      timer = setInterval(() => {
        setSecondsLeft(s => {
          if (s <= 1) {
            clearInterval(timer);
            setRunning(false);
            // timeout: close modal and report alerta_sospecha
            onCaptureComplete({ foto_uri: null, tiempo_respuesta_seg: tiempoLimiteSeg, alerta_sospecha: 1 });
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    }

    return () => { if (timer) clearInterval(timer); setRunning(false); };
  }, [visible, mostrarTimer, tiempoLimiteSeg]);

  useEffect(() => {
    if (visible && (!permission || !permission.granted)) requestPermission();
  }, [visible]);

  const takePicture = async () => {
    if (!cameraRef.current) return;
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.4, skipProcessing: true });
      // Return immediately without preview
      onCaptureComplete({ foto_uri: photo.uri, tiempo_respuesta_seg: mostrarTimer ? (tiempoLimiteSeg - secondsLeft) : 0, alerta_sospecha: 0 });
    } catch (err) {
      console.error('Error tomando foto sorpresa:', err);
      onCaptureComplete({ foto_uri: null, tiempo_respuesta_seg: mostrarTimer ? (tiempoLimiteSeg - secondsLeft) : 0, alerta_sospecha: 1 });
    }
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.container}>
        <CameraView style={styles.camera} ref={cameraRef} ratio="16:9" />
        {mostrarTimer && (
          <View style={styles.timerContainer}><Text style={styles.timerText}>{secondsLeft}s</Text></View>
        )}
        <View style={styles.controls}>
          <TouchableOpacity style={styles.captureButton} onPress={takePicture}>
            <Text style={styles.captureText}>Tomar Foto</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },
  controls: { position: 'absolute', bottom: 40, left: 0, right: 0, alignItems: 'center' },
  captureButton: { backgroundColor: '#ff4444', paddingHorizontal: 36, paddingVertical: 18, borderRadius: 40 },
  captureText: { color: '#fff', fontWeight: 'bold', fontSize: 18 },
  timerContainer: { position: 'absolute', top: 40, right: 20, backgroundColor: 'rgba(0,0,0,0.6)', padding: 8, borderRadius: 6 },
  timerText: { color: '#fff', fontSize: 16, fontWeight: '700' }
});

export default SurpriseCameraModal;
