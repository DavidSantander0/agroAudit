import { create } from 'zustand';

export const DEFAULT_BUYER = 'Maria Patricia Moreno Rivera';
export const OCCASIONAL_BUYER = 'Comprador Ocasional';

export const PRODUCT_SIZES = {
  MAQUENO: ['G', 'M', 'P'],
  VERDE: ['G', 'M'],
  SEDA: ['G', 'M', 'P'],
  ORITO: ['U'],
};

const createConteo = () => ({
  MAQUENO: { G: [], M: [], P: [] },
  VERDE: { G: [], M: [] },
  SEDA: { G: [], M: [], P: [] },
  ORITO: { U: [] },
});

export const useHarvestStore = create((set, get) => ({
  clienteActual: DEFAULT_BUYER,
  categoriaActiva: 'MAQUENO', // MAQUENO, VERDE, SEDA, ORITO
  tamanoActivo: 'G',          // G, M, P, U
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
  conteo: createConteo(),
  
  evidenciasTemp: [],
  inicioLoteTs: null,
  // Historial cronológico de toques para detectar rachas (ej: ['G','M','P',...])
  tapsHistory: [],

  // Bloqueo para impedir deshacer cuando una foto sorpresa fue tomada
  bloquearDeshacer: () => set((state) => {
    const cat = state.categoriaActiva;
    const tam = state.tamanoActivo;
    const seq = (state.conteo[cat] && state.conteo[cat][tam]) || [];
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
    cooldownToquesActual: Math.floor(Math.random() * 6) + 11
  })),

  setLimiteFotosLote: (limite) => set({ limiteFotosLote: limite }),

  // Deshacer último toque (si no hay bloqueo o no se ha alcanzado el minLength bloqueado)
  deshacerUltimo: () => set((state) => {
    const cat = state.categoriaActiva;
    const tam = state.tamanoActivo;
    const seq = (state.conteo[cat] && state.conteo[cat][tam]) || [];
    const key = `${cat}_${tam}`;
    const minLen = state.minLengthBloqueado[key] || 0;
    if (state.bloqueoDeshacer || seq.length <= minLen) return {};
    const nueva = seq.slice(0, -1);
    // remove last occurrence of tam from tapsHistory
    const history = [...state.tapsHistory];
    for (let i = history.length - 1; i >= 0; i -= 1) {
      const entryTam = typeof history[i] === 'string' ? history[i] : history[i]?.tam;
      if (entryTam === tam) {
        history.splice(i, 1);
        break;
      }
    }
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
    const seq = (state.conteo[cat] && state.conteo[cat][tam]) || [];
    const nuevaSecuencia = [...seq, cantidad];
    return {
      inicioLoteTs: state.inicioLoteTs ?? Date.now(),
      conteo: {
        ...state.conteo,
        [cat]: { ...state.conteo[cat], [tam]: nuevaSecuencia }
      },
      tapsHistory: [...state.tapsHistory, { tam, valor: Number(cantidad) }].slice(-100),
      bloqueoDeshacer: false,
      toquesTotales: (state.toquesTotales || 0) + 1,
      toquesDesdeUltimaFoto: (state.toquesDesdeUltimaFoto || 0) + 1
    };
  }),

  limpiarRacha: () => set(() => ({ tapsHistory: [] })),

  setCategoriaActiva: (cat) => set((state) => {
    const valid = PRODUCT_SIZES[cat] || ['G'];
    const nextTam = valid.includes(state.tamanoActivo) ? state.tamanoActivo : valid[0];
    return { categoriaActiva: cat, tamanoActivo: nextTam };
  }),

  setTamanoActivo: (size) => set((state) => {
    const valid = PRODUCT_SIZES[state.categoriaActiva] || ['G'];
    if (!valid.includes(size)) return {};
    return { tamanoActivo: size };
  }),

  // iniciar nuevo lote con comprador único por defecto
  iniciarNuevoLote: (nombreComprador = DEFAULT_BUYER) => set((state) => ({
    clienteActual: nombreComprador || DEFAULT_BUYER,
    inicioLoteTs: Date.now(),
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
    conteo: createConteo()
  })),

  reiniciarVenta: () => set({
    clienteActual: null,
    inicioLoteTs: null,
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
    conteo: createConteo()
  })
}));