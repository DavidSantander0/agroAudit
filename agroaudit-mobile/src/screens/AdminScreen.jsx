import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput, Alert } from 'react-native';
import configRepository, { updateAdminPin } from '../database/configRepository';
import { PRODUCT_SIZES } from '../store/useHarvestStore';

const AdminScreen = ({ navigation }) => {
  const [config, setConfig] = React.useState(null);
  const [newPin, setNewPin] = React.useState('');

  const load = React.useCallback(() => {
    setConfig(configRepository.getConfig());
  }, []);

  React.useEffect(() => {
    load();
    const unsub = navigation.addListener('focus', load);
    return unsub;
  }, [navigation, load]);

  const save = async () => {
    if (!config) return;
    const precios = config.precios_json || {};
    const normalized = {};
    for (const product of Object.keys(PRODUCT_SIZES)) {
      normalized[product] = {};
      for (const size of PRODUCT_SIZES[product]) {
        const raw = String(precios?.[product]?.[size] ?? '').trim().replace(',', '.');
        const value = Number(raw);
        if (Number.isNaN(value) || value < 0) {
          Alert.alert('Error', `Tarifa inválida para ${product} ${size}`);
          return;
        }
        normalized[product][size] = value;
      }
    }
    const ok = configRepository.updateConfig({
      nivel_auditoria: Number(config.nivel_auditoria),
      max_fotos_sorpresa: Number(config.max_fotos_sorpresa),
      tiempo_limite_seg: Number(config.tiempo_limite_seg),
      precios_json: JSON.stringify(normalized),
    });
    if (ok) Alert.alert('Guardado');
  };

  const setPrice = (product, size, value) => {
    setConfig((prev) => ({
      ...prev,
      precios_json: {
        ...(prev?.precios_json || {}),
        [product]: {
          ...((prev?.precios_json || {})[product] || {}),
          [size]: value,
        },
      },
    }));
  };

  if (!config) return <View style={styles.container}><Text>Cargando...</Text></View>;

  return (
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Panel de Administración</Text>

      <Text style={styles.section}>Nivel de auditoría</Text>
      <View style={styles.row}>
        {[1, 2, 3].map((n) => (
          <TouchableOpacity key={n} style={[styles.pill, config.nivel_auditoria === n && styles.activePill]} onPress={() => setConfig((p) => ({ ...p, nivel_auditoria: n }))}>
            <Text style={[styles.pillText, config.nivel_auditoria === n && styles.activePillText]}>{n}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.section}>Máx. fotos sorpresa</Text>
      <View style={styles.row}>
        <TouchableOpacity style={styles.pill} onPress={() => setConfig((p) => ({ ...p, max_fotos_sorpresa: Math.max(0, Number(p.max_fotos_sorpresa) - 1) }))}><Text style={styles.pillText}>-</Text></TouchableOpacity>
        <Text style={styles.value}>{config.max_fotos_sorpresa}</Text>
        <TouchableOpacity style={styles.pill} onPress={() => setConfig((p) => ({ ...p, max_fotos_sorpresa: Math.min(5, Number(p.max_fotos_sorpresa) + 1) }))}><Text style={styles.pillText}>+</Text></TouchableOpacity>
      </View>

      <Text style={styles.section}>Tiempo límite (seg)</Text>
      <View style={styles.row}>
        <TouchableOpacity style={styles.pill} onPress={() => setConfig((p) => ({ ...p, tiempo_limite_seg: Math.max(15, Number(p.tiempo_limite_seg) - 5) }))}><Text style={styles.pillText}>-5</Text></TouchableOpacity>
        <Text style={styles.value}>{config.tiempo_limite_seg}</Text>
        <TouchableOpacity style={styles.pill} onPress={() => setConfig((p) => ({ ...p, tiempo_limite_seg: Math.min(90, Number(p.tiempo_limite_seg) + 5) }))}><Text style={styles.pillText}>+5</Text></TouchableOpacity>
      </View>

      <Text style={styles.section}>Tarifas</Text>
      {Object.keys(PRODUCT_SIZES).map((product) => (
        <View key={product} style={styles.productBlock}>
          <Text style={styles.productTitle}>{product}</Text>
          {PRODUCT_SIZES[product].map((size) => (
            <View key={size} style={styles.priceRow}>
              <Text>{size}</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={String(config.precios_json?.[product]?.[size] ?? '')}
                onChangeText={(t) => setPrice(product, size, t)}
              />
            </View>
          ))}
        </View>
      ))}

      <Text style={styles.section}>Nuevo PIN admin</Text>
      <TextInput value={newPin} onChangeText={setNewPin} secureTextEntry keyboardType="numeric" maxLength={6} style={styles.input} />
      <TouchableOpacity style={styles.saveBtn} onPress={async () => {
        if (newPin.length < 4 || newPin.length > 6) return Alert.alert('PIN inválido');
        await updateAdminPin(newPin);
        setNewPin('');
        Alert.alert('PIN actualizado');
      }}><Text style={styles.saveText}>Actualizar PIN</Text></TouchableOpacity>

      <TouchableOpacity style={styles.auditBtn} onPress={() => navigation.navigate('History', { isAdmin: true })}>
        <Text style={styles.saveText}>AUDITAR VENTAS Y EVIDENCIAS</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.saveBtn} onPress={save}><Text style={styles.saveText}>Guardar cambios</Text></TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 120, backgroundColor: '#F1F5F9' },
  title: { fontSize: 20, fontWeight: '800', marginBottom: 14, color: '#0F172A' },
  section: { fontSize: 16, fontWeight: '700', marginTop: 12, marginBottom: 8, color: '#0F172A' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pill: { backgroundColor: '#E2E8F0', padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#94A3B8' },
  activePill: { backgroundColor: '#0F5132', borderColor: '#0F5132' },
  pillText: { fontWeight: '800', color: '#222' },
  activePillText: { color: '#fff' },
  value: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  productBlock: { backgroundColor: '#FFFFFF', padding: 12, borderRadius: 10, marginBottom: 10, borderWidth: 1, borderColor: '#CBD5E1' },
  productTitle: { fontWeight: '800', marginBottom: 6, color: '#0F172A' },
  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#94A3B8', borderRadius: 8, paddingHorizontal: 10, minWidth: 90, backgroundColor: '#FFFFFF', color: '#0F172A' },
  saveBtn: { backgroundColor: '#0F5132', padding: 14, borderRadius: 10, alignItems: 'center', marginTop: 12 },
  auditBtn: { backgroundColor: '#1E3A8A', padding: 14, borderRadius: 10, alignItems: 'center', marginTop: 12 },
  saveText: { color: '#fff', fontWeight: '800' },
});

export default AdminScreen;