import { create } from 'zustand';

export const useHarvestStore = create((set, get) => ({
  clienteActual: null,
  categoriaActiva: 'MAQUENO', // MAQUENO, VERDE, SEDA, ORITO
  tamanoActivo: 'G',          // G, M, P
  fotosSorpresaTomadas: 0,
  toquesTotales: 0,
  toquesDesdeUltimaFoto: 0,
  timestampUltimaFoto: null,
  cooldownToquesActual: 0,
  limiteFotosLote: null,
  bloqueoDeshacer: false,
  // mapa para bloquear deshacer por producto_tamano -> longitud minima permitida
  minLengthBloqueado: {},
  
  // Registro de secuencias idéntico a la libreta física
  conteo: {
    MAQUENO: { G: [], M: [], P: [] },
    VERDE:   { G: [], M: [], P: [] },
    SEDA:    { G: [], M: [], P: [] },
    ORITO:   { G: [], M: [], P: [] },
  },
  
  evidenciasTemp: [],
  // Historial cronológico de toques para detectar rachas (ej: ['G','M','P',...])
  tapsHistory: [],

  // Bloqueo para impedir deshacer cuando una foto sorpresa fue tomada
  bloquearDeshacer: () => set((state) => {
    const cat = state.categoriaActiva;
    const tam = state.tamanoActivo;
    const seq = state.conteo[cat][tam] || [];
    const key = `${cat}_${tam}`;
    return {
      bloqueoDeshacer: true,
      minLengthBloqueado: { ...state.minLengthBloqueado, [key]: seq.length }
    };
  }),
  desbloquearDeshacer: () => set({ bloqueoDeshacer: false }),

  // Registrar evidencia sorpresa en memoria temporal y contarla
  registrarEvidenciaSorpresa: (evidencia) => set((state) => ({
    evidenciasTemp: [...state.evidenciasTemp, evidencia],
    fotosSorpresaTomadas: state.fotosSorpresaTomadas + 1,
    toquesDesdeUltimaFoto: 0,
    timestampUltimaFoto: Date.now(),
    cooldownToquesActual: Math.floor(Math.random() * 4) + 5
  })),

  setLimiteFotosLote: (limite) => set({ limiteFotosLote: limite }),

  // Deshacer último toque (si no hay bloqueo o no se ha alcanzado el minLength bloqueado)
  deshacerUltimo: () => set((state) => {
    const cat = state.categoriaActiva;
    const tam = state.tamanoActivo;
    const seq = state.conteo[cat][tam];
    const key = `${cat}_${tam}`;
    const minLen = state.minLengthBloqueado[key] || 0;
    if (state.bloqueoDeshacer || seq.length <= minLen) return {};
    const nueva = seq.slice(0, -1);
    // remove last occurrence of tam from tapsHistory
    const history = [...state.tapsHistory];
    const lastIdx = history.lastIndexOf(tam);
    if (lastIdx !== -1) history.splice(lastIdx, 1);
    return {
      conteo: { ...state.conteo, [cat]: { ...state.conteo[cat], [tam]: nueva } },
      tapsHistory: history,
      toquesTotales: Math.max(0, state.toquesTotales - 1),
      toquesDesdeUltimaFoto: Math.max(0, state.toquesDesdeUltimaFoto - 1)
    };
  }),

 agregarRacimos: (cantidad) => set((state) => {
    const cat = state.categoriaActiva;
    const tam = state.tamanoActivo;
    const nuevaSecuencia = [...state.conteo[cat][tam], cantidad];
    return {
      conteo: {
        ...state.conteo,
        [cat]: { ...state.conteo[cat], [tam]: nuevaSecuencia }
      },
      tapsHistory: [...state.tapsHistory, tam].slice(-100),
      bloqueoDeshacer: false,
      toquesTotales: (state.toquesTotales || 0) + 1,
      toquesDesdeUltimaFoto: (state.toquesDesdeUltimaFoto || 0) + 1
    };
  }),

  limpiarRacha: () => set(() => ({ tapsHistory: [] })),

  // iniciar nuevo lote sin tocar clienteActual (si es null lo asigna 'Venta General')
  iniciarNuevoLote: () => set((state) => ({
    clienteActual: state.clienteActual || 'Venta General',
    fotosSorpresaTomadas: 0,
    evidenciasTemp: [],
    tapsHistory: [],
    bloqueoDeshacer: false,
    minLengthBloqueado: {},
    categoriaActiva: 'MAQUENO',
    tamanoActivo: 'G',
    toquesTotales: 0,
    toquesDesdeUltimaFoto: 0,
    timestampUltimaFoto: null,
    cooldownToquesActual: 0,
    limiteFotosLote: null,
    conteo: {
      MAQUENO: { G: [], M: [], P: [] },
      VERDE:   { G: [], M: [], P: [] },
      SEDA:    { G: [], M: [], P: [] },
      ORITO:   { G: [], M: [], P: [] },
    }
  })),

  reiniciarVenta: () => set({
    clienteActual: null,
    fotosSorpresaTomadas: 0,
    evidenciasTemp: [],
    bloqueoDeshacer: false,
    tapsHistory: [],
    minLengthBloqueado: {},
    categoriaActiva: 'MAQUENO',
    tamanoActivo: 'G',
    toquesTotales: 0,
    toquesDesdeUltimaFoto: 0,
    timestampUltimaFoto: null,
    cooldownToquesActual: 0,
    limiteFotosLote: null,
    conteo: {
      MAQUENO: { G: [], M: [], P: [] },
      VERDE:   { G: [], M: [], P: [] },
      SEDA:    { G: [], M: [], P: [] },
      ORITO:   { G: [], M: [], P: [] },
    }
  })
}));