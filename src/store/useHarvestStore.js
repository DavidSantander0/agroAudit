import { create } from 'zustand';

export const useHarvestStore = create((set, get) => ({
  clienteActual: null,
  categoriaActiva: 'MAQUENO', // MAQUENO, VERDE, SEDA, ORITO
  tamanoActivo: 'G',          // G, M, P
  fotosSorpresaTomadas: 0,
  bloqueoDeshacer: false,
  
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
  bloquearDeshacer: () => set({ bloqueoDeshacer: true }),
  desbloquearDeshacer: () => set({ bloqueoDeshacer: false }),

  // Registrar evidencia sorpresa en memoria temporal y contarla
  registrarEvidenciaSorpresa: (evidencia) => set((state) => ({
    evidenciasTemp: [...state.evidenciasTemp, evidencia],
    fotosSorpresaTomadas: state.fotosSorpresaTomadas + 1
  })),

  // Registrar un toque en el historial cronológico
  registrarTap: (tamano) => set((state) => ({
    tapsHistory: [...state.tapsHistory, tamano].slice(-100) // guardamos un history limitado
  })),

  // Deshacer último toque (si no hay bloqueo)
  deshacerUltimo: () => set((state) => {
    if (state.bloqueoDeshacer) return {};
    const cat = state.categoriaActiva;
    const tam = state.tamanoActivo;
    const seq = state.conteo[cat][tam];
    const nueva = seq.slice(0, -1);
    return {
      conteo: { ...state.conteo, [cat]: { ...state.conteo[cat], [tam]: nueva } },
      tapsHistory: state.tapsHistory.slice(0, -1)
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
      tapsHistory: [...state.tapsHistory, tam].slice(-100)
    };
  }),

  reiniciarVenta: () => set({
    clienteActual: null,
    fotosSorpresaTomadas: 0,
    evidenciasTemp: [],
    bloqueoDeshacer: false,
    tapsHistory: [],
    conteo: {
      MAQUENO: { G: [], M: [], P: [] },
      VERDE:   { G: [], M: [], P: [] },
      SEDA:    { G: [], M: [], P: [] },
      ORITO:   { G: [], M: [], P: [] },
    }
  })
}));