import React, { useEffect, useRef, useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as FileSystem from 'expo-file-system/legacy';

const SurpriseCameraModal = ({ visible, tiempoLimiteSeg = 40, mostrarTimer = false, datosToque = {}, onCaptureComplete, allowCancel = false }) => {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef(null);
  const [secondsLeft, setSecondsLeft] = useState(tiempoLimiteSeg);
  const timerRef = useRef(null);
  const capturedRef = useRef(false);
  const [isCapturing, setIsCapturing] = useState(false);

  useEffect(() => {
    // reset capturedRef when modal becomes visible so subsequent opens can capture again
    if (visible) capturedRef.current = false;
    // start timer only when mostrarTimer is true
    if (visible && mostrarTimer) {
      setSecondsLeft(tiempoLimiteSeg);
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        setSecondsLeft(s => {
          if (s <= 1) {
            if (timerRef.current) {
              clearInterval(timerRef.current);
              timerRef.current = null;
            }
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    }

    return () => { if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; } capturedRef.current = false; setIsCapturing(false); };
  }, [visible, mostrarTimer, tiempoLimiteSeg]);

  // ensure secondsLeft is reset when modal is closed to avoid residual 0 triggering on reopen
  useEffect(() => {
    if (!visible) {
      setSecondsLeft(tiempoLimiteSeg);
      if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    }
  }, [visible, tiempoLimiteSeg]);

  useEffect(() => {
    if (visible && (!permission || !permission.granted)) requestPermission();
  }, [visible]);

  // trigger timeout handling outside of state updater
  useEffect(() => {
    if (secondsLeft === 0 && visible && mostrarTimer && !capturedRef.current) {
      capturedRef.current = true;
      try {
        onCaptureComplete({ foto_uri: null, tiempo_respuesta_seg: tiempoLimiteSeg, alerta_sospecha: 1 });
      } catch (e) {
        console.warn('onCaptureComplete fallo en timeout:', e);
      }
    }
  }, [secondsLeft, visible, mostrarTimer, tiempoLimiteSeg, onCaptureComplete]);

  const takePicture = async () => {
    if (!cameraRef.current || capturedRef.current || isCapturing) return;
    try {
      // prevent double capture and stop timer immediately
      if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
      capturedRef.current = true;
      setIsCapturing(true);

      const photo = await cameraRef.current.takePictureAsync({ quality: 0.6, skipProcessing: true });

      // move file to persistent folder, try move first
      try {
        const docDir = FileSystem.documentDirectory || FileSystem.cacheDirectory;
        const evidenciasDir = `${docDir}evidencias/`;
        const info = await FileSystem.getInfoAsync(evidenciasDir);
        if (!info.exists) await FileSystem.makeDirectoryAsync(evidenciasDir, { intermediates: true });
        const filename = `evidencia_${Date.now()}.jpg`;
        const dest = evidenciasDir + filename;
        try {
          await FileSystem.moveAsync({ from: photo.uri, to: dest });
          console.log('Evidencia movida a:', dest);
        } catch (moveErr) {
          // fallback to copy if move fails
          try {
            await FileSystem.copyAsync({ from: photo.uri, to: dest });
            console.log('Evidencia copiada a:', dest);
          } catch (copyErr) {
            console.warn('Error persistiendo evidencia:', copyErr);
            throw copyErr;
          }
        }

        onCaptureComplete({ foto_uri: dest, tiempo_respuesta_seg: mostrarTimer ? (tiempoLimiteSeg - secondsLeft) : 0, alerta_sospecha: 0 });
      } catch (fsErr) {
        console.warn('Error persistiendo evidencia:', fsErr);
        onCaptureComplete({ foto_uri: photo.uri, tiempo_respuesta_seg: mostrarTimer ? (tiempoLimiteSeg - secondsLeft) : 0, alerta_sospecha: 0 });
      }
    } catch (err) {
      console.error('Error tomando foto sorpresa:', err);
      if (!capturedRef.current) {
        capturedRef.current = true;
        onCaptureComplete({ foto_uri: null, tiempo_respuesta_seg: mostrarTimer ? (tiempoLimiteSeg - secondsLeft) : 0, alerta_sospecha: 1 });
      } else {
        // if capturedRef already true but we arrived here, still notify
        onCaptureComplete({ foto_uri: null, tiempo_respuesta_seg: mostrarTimer ? (tiempoLimiteSeg - secondsLeft) : 0, alerta_sospecha: 1 });
      }
    } finally {
      setIsCapturing(false);
    }
  };
  if (!visible) return null;

  // If permission denied show a friendly UI
  if (!permission?.granted) {
    return (
      <Modal visible={visible} transparent animationType="slide" onRequestClose={() => { if (allowCancel) onCaptureComplete({ foto_uri: null, cancelled: true }); }}>
        <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
          <View style={{ backgroundColor: '#fff', padding: 20, borderRadius: 12, width: '90%', alignItems: 'center' }}>
            <Text style={{ fontSize: 16, fontWeight: '700', marginBottom: 12, textAlign: 'center' }}>La aplicación necesita permiso de cámara</Text>
            <Text style={{ marginBottom: 16, textAlign: 'center' }}>Concede el permiso para tomar la evidencia fotográfica.</Text>
            <View style={{ flexDirection: 'row', width: '100%', justifyContent: 'space-between' }}>
              <TouchableOpacity style={{ padding: 12, backgroundColor: '#008080', borderRadius: 8, flex: 1, marginRight: 6, alignItems: 'center' }} onPress={() => requestPermission()}>
                <Text style={{ color: '#fff', fontWeight: '700' }}>Conceder permiso</Text>
              </TouchableOpacity>
              {allowCancel && (
                <TouchableOpacity style={{ padding: 12, backgroundColor: '#ccc', borderRadius: 8, flex: 1, marginLeft: 6, alignItems: 'center' }} onPress={() => onCaptureComplete({ foto_uri: null, cancelled: true })}>
                  <Text style={{ fontWeight: '700' }}>Cerrar</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => { if (allowCancel) onCaptureComplete({ foto_uri: null, tiempo_respuesta_seg: 0, alerta_sospecha: 1 }); }}>
      <View style={styles.container}>
        <View style={styles.headerInfo}>
          <Text style={styles.headerText}>{datosToque && datosToque.producto ? `${datosToque.producto} ${datosToque.tamano} x ${datosToque.cantidad}` : 'Foto obligatoria del camión'}</Text>
        </View>
        <CameraView style={styles.camera} ref={cameraRef} ratio="16:9" />
        {mostrarTimer && (
          <View style={styles.timerContainer}><Text style={styles.timerText}>{secondsLeft}s</Text></View>
        )}
        <View style={styles.controls}>
          <TouchableOpacity style={[styles.captureButton, isCapturing && { opacity: 0.6 }]} onPress={takePicture} disabled={isCapturing}>
            <Text style={styles.captureText}>{isCapturing ? 'Tomando...' : 'Tomar Foto'}</Text>
          </TouchableOpacity>
          {allowCancel && (
            <TouchableOpacity style={[styles.cancelCapture, { marginTop: 12 }]} onPress={() => onCaptureComplete({ foto_uri: null, cancelled: true })}>
              <Text style={{ color: '#fff', fontWeight: '700' }}>Cancelar</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  headerInfo: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10, backgroundColor: 'rgba(0,0,0,0.6)', paddingVertical: 8, alignItems: 'center' },
  headerText: { color: '#fff', fontSize: 16, fontWeight: '700', textAlign: 'center' },
  camera: { flex: 1 },
  controls: { position: 'absolute', bottom: 40, left: 0, right: 0, alignItems: 'center' },
  captureButton: { backgroundColor: '#ff4444', paddingHorizontal: 36, paddingVertical: 18, borderRadius: 40 },
  captureText: { color: '#fff', fontWeight: 'bold', fontSize: 18 },
  cancelCapture: { backgroundColor: '#666', paddingHorizontal: 28, paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  timerContainer: { position: 'absolute', top: 40, right: 20, backgroundColor: 'rgba(0,0,0,0.6)', padding: 8, borderRadius: 6 },
  timerText: { color: '#fff', fontSize: 16, fontWeight: '700' }
});

export default SurpriseCameraModal;
