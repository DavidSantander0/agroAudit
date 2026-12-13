<div align="center">

# 🌱 AgroAudit
### Sistema Full-Stack de Auditoría de Cosechas y Control de Ventas Agrícolas

[![React Native](https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo-000020?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev/)
[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![SQLite](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://www.sqlite.org/)

**Plataforma Offline-First para registro de cosechas en campo con motor probabilístico de auditoría fotográfica y panel administrativo en tiempo real con detección de anomalías.**

[Arquitectura](#-arquitectura-del-sistema) • [Funcionalidades](#-funcionalidades-principales) • [Capturas](#-vista-previa) • [Instalación](#-instalación-y-configuración)

</div>

---

## 🎯 Problema y Solución

En operaciones agrícolas de campo, el registro manual en papel genera pérdidas por mermas no auditadas, errores de cálculo, baja conectividad y falta de trazabilidad en tiempo real.

**AgroAudit** resuelve esta brecha operativa mediante un monorepo dividido en dos aplicaciones sincronizadas:
1. **`agroaudit-mobile`**: Aplicación móvil *Offline-First* optimizada para hardware de gama baja y uso rápido en campo sin teclado nativo, con captura fotográfica sorpresa para prevenir manipulaciones.
2. **`agroaudit-web`**: Panel administrativo en tiempo real que consolida ventas, detecta patrones anómalos de conteo, gestiona niveles de auditoría de forma remota y exporta reportes de facturación.

---

## 🏗️ Arquitectura del Sistema

```mermaid
flowchart LR
    subgraph Campo ["📱 AgroAudit Mobile (Offline-First)"]
        UI[Interfaz Táctil Rápida] --> Store[Zustand Store]
        Store --> Audit[Motor de Auditoría Probabilística]
        Audit --> Cam[Expo Camera + FileSystem]
        Store --> LocalDB[(SQLite Local)]
    end

    subgraph Nube ["☁️ Firebase Backend"]
        FS[(Cloud Firestore)]
        Auth[Firebase Auth]
        Host[Firebase Hosting]
    end

    subgraph Oficina ["💻 AgroAudit Web (Admin Dashboard)"]
        RT[Monitor en Tiempo Real]
        Anom[Detector de Anomalías]
        Bill[Consolidación y Exportación]
        Cfg[Control Remoto de Auditoría]
    end

    LocalDB -- "Sincronización automática al recuperar señal" --> FS
    FS -- "Listeners en tiempo real" --> RT
    FS <--> Cfg
    Cfg -- "Actualización remota de probabilidades" --> LocalDB
    RT --> Anom
    RT --> Bill
```

---

## 🚀 Funcionalidades Principales

| 📱 Aplicación Móvil (`agroaudit-mobile`) | 💻 Panel Administrativo (`agroaudit-web`) |
| :--- | :--- |
| **Operación 100% Offline-First:** Persistencia local en `expo-sqlite` con cola de sincronización automática hacia Firestore. | **Monitoreo en Tiempo Real:** Visualización instantánea de lotes y ventas sincronizadas mediante suscripciones activas (`useVentasRealtime`). |
| **Motor de Auditoría Sorpresa:** Algoritmo probabilístico ponderado con *cooldowns*, límites por lote y detección de rachas que exige evidencia fotográfica aleatoria. | **Detector de Anomalías (`anomalyDetector`):** Alertas automáticas por conteos excesivamente rápidos, duraciones inusuales o ventas a compradores ocasionales. |
| **UX de Cero Fricción en Campo:** Botoneras táctiles de alto contraste (`QuickKeypad`), clasificación por variedad y calibre, y bloqueo de retroceso para integridad de datos. | **Facturación y Exportación (`billingExport`):** Consolidación de totales por período y generación de reportes estructurados listos para control contable. |
| **Gestión de Evidencias:** Almacenamiento persistente en el sistema de archivos local previo a la carga segura. | **Control de Roles y Configuración Remota:** Permisos diferenciados por rol para ajustar parámetros y niveles de exigencia de auditoría desde la web. |

---



---

## 📂 Estructura del Monorepo

```text
agroAudit/
├── agroaudit-mobile/          # Aplicación móvil (React Native + Expo)
│   ├── src/
│   │   ├── screens/           # Home, Counter, Checkout, History
│   │   ├── components/        # QuickKeypad y componentes táctiles
│   │   ├── repositories/      # Consultas SQLite (ventas y configuración)
│   │   ├── services/          # Sincronización y motor de auditoría
│   │   └── store/             # Estado global con Zustand
│   └── package.json
│
├── agroaudit-web/             # Panel administrativo (React + TypeScript + Vite)
│   ├── src/
│   │   ├── pages/             # MonitorPage, BillingPage, ConfigPage, LoginPage
│   │   ├── components/        # Layout, VentaDetailModal
│   │   ├── hooks/             # useVentasRealtime
│   │   ├── utils/             # anomalyDetector, billingExport, formatters
│   │   ├── context/           # AuthContext
│   │   └── services/          # Configuración de Firebase
│   └── package.json
│
└── README.md
```

---

## 🛠️ Stack Tecnológico

* **Mobile:** React Native, Expo, JavaScript, Zustand, `expo-sqlite`, `expo-camera`, `expo-file-system`, React Navigation, EAS Build & Update.
* **Web:** React, TypeScript, Vite, CSS responsivo.
* **Backend & Cloud:** Firebase Authentication, Cloud Firestore, Firebase Hosting.
* **Arquitectura:** Monorepo, Offline-First, Event-Driven Realtime UI.

---

## ⚙️ Instalación y Configuración

### 1. Clonar el repositorio
```bash
git clone [https://github.com/DavidSantander0/agroAudit.git](https://github.com/DavidSantander0/agroAudit.git)
cd agroAudit
```

### 2. Ejecutar el Panel Web (`agroaudit-web`)
```bash
cd agroaudit-web
npm install
```
Crea un archivo `.env` en `agroaudit-web/` con tus credenciales de Firebase:
```env
VITE_FIREBASE_API_KEY=tu_api_key
VITE_FIREBASE_AUTH_DOMAIN=tu_auth_domain
VITE_FIREBASE_PROJECT_ID=tu_project_id
VITE_FIREBASE_STORAGE_BUCKET=tu_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=tu_sender_id
VITE_FIREBASE_APP_ID=tu_app_id
```
Inicia el servidor de desarrollo:
```bash
npm run dev
```

### 3. Ejecutar la Aplicación Móvil (`agroaudit-mobile`)
```bash
cd ../agroaudit-mobile
npm install
npx expo start
```

---

## 👨‍💻 Autor

**David Santander**  
[![GitHub](https://img.shields.io/badge/GitHub-DavidSantander0-181717?style=for-the-badge&logo=github)](https://github.com/DavidSantander0)
