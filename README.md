# GB Soluciones - Admin Panel 🚀

Panel de administración Mobile-First e instalable (PWA) para gestionar el día a día de GB Soluciones Digitales: leads y conversaciones, clientes, proyectos, presupuestos, tareas y la contabilidad de la empresa.

---

## 🛠️ Tecnologías Utilizadas

* **Core:** [React 19](https://react.dev/) + [Vite](https://vitejs.dev/)
* **Enrutamiento:** [React Router v7](https://reactrouter.com/)
* **Estilos:** [Tailwind CSS v4](https://tailwindcss.com/)
* **Animaciones:** [Framer Motion](https://www.framer.com/motion/)
* **Iconografía:** [Lucide React](https://lucide.dev/)
* **Estado:** Context API (sesión y tema)
* **Data Fetching:** `fetch` nativo, centralizado en `src/services/api.js`
* **PWA:** `vite-plugin-pwa` + Workbox, con service worker propio (`src/sw.js`) para notificaciones push

---

## ✨ Secciones

| Sección | Ruta | Qué hace |
|---------|------|----------|
| **Inicio** | `/` | Resumen del día: tareas para hoy, conversaciones por atender, presupuestos y trabajos en curso |
| **Tablero** | `/tablero` | Kanban de tareas (por hacer, en curso, hecho) |
| **Calendario** | `/calendario` | Vista semanal y mensual de tareas con fecha y hora |
| **Conversaciones** | `/conversaciones` | Leads del bot (web y WhatsApp) con contactos extraídos y estados |
| **Clientes** | `/clientes` | Alta, edición y detalle de clientes |
| **Proyectos** | `/proyectos` | Gestión de proyectos propios y de clientes |
| **Presupuestos** | `/presupuestos` | Presupuestos con ítems, estados, duplicado y descarga en PDF |
| **Finanzas** | `/finanzas` | Ingresos y gastos por mes, con totales y balance por moneda (ARS y USD por separado) |

### Otras características

* **Mobile-First:** sidebar colapsable en escritorio y menú lateral en el celular.
* **Modo claro y oscuro:** se cambia desde el sidebar y se recuerda entre sesiones.
* **PWA con notificaciones push:** se instala en el celular y avisa de nuevas conversaciones (en iPhone hay que agregarla a la pantalla de inicio).
* **Protección de rutas:** autenticación con JWT; si la sesión vence, vuelve al login.

---

## ⚙️ Requisitos Previos

* [Node.js](https://nodejs.org/)
* npm
* El backend del admin corriendo (ver `backend_gb_soluciones_digitales`)

---

## 🚀 Instalación y Configuración

1.  **Clonar el repositorio:**
    ```bash
    git clone https://github.com/Brian13b/frontend_gb_soluciones_digitales.git
    cd frontend_gb_soluciones_digitales
    ```

2.  **Instalar dependencias:**
    ```bash
    npm install
    ```

3.  **Variables de entorno:**
    Crea un archivo `.env` tomando como referencia `.env.example`. La URL es la raíz del backend, sin `/api` (el prefijo ya lo agregan los servicios):
    ```env
    VITE_API_URL=http://localhost:8001
    ```

4.  **Ejecutar en desarrollo:**
    ```bash
    npm run dev
    ```
    El panel queda disponible en `http://localhost:5173`.

### Scripts

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción (genera también el service worker) |
| `npm run preview` | Sirve el build localmente |
| `npm run lint` | ESLint |

> El service worker y la instalación como PWA solo funcionan en el build (`npm run build` + `npm run preview`), no en `npm run dev`.

---

## 📁 Estructura del Proyecto

```text
src/
├── components/
│   ├── layout/         # AppShell, Sidebar, PushToggle
│   ├── ui/             # Button, Card, Modal, Input, Select, Toast, ThemeToggle...
│   ├── conversations/  # Lista, detalle y filtros de conversaciones
│   ├── clients/        # Lista, detalle y modal de clientes
│   ├── projects/       # Grilla, tarjeta y modal de proyectos
│   ├── quotes/         # Modal de presupuestos
│   ├── tasks/          # Tarjeta, modal y grilla semanal de tareas
│   └── finance/        # Modal de ingresos y gastos
├── context/            # AuthContext, ThemeContext
├── hooks/              # useConversations, useClients, useProjects, useQuotes, useTasks, useTransactions, usePush...
├── pages/              # Una página por sección, enlazadas en App.jsx
├── services/           # Llamadas HTTP al backend (un servicio por recurso)
├── utils/              # Constantes, formateadores y helpers de calendario
├── sw.js               # Service worker (precache y notificaciones push)
└── App.jsx             # Rutas protegidas
```

---

## 🛣️ Roadmap Próximo

- [ ] Recepción de mensajes de WhatsApp en tiempo real.
- [ ] Gráficos y reportes en Finanzas (por categoría y por año).
- [ ] Vincular movimientos de Finanzas con clientes, proyectos y presupuestos.
- [ ] Lazy Loading (code splitting) en las rutas para reducir el bundle inicial.

---

## 📄 Licencia
Propietario **GB Soluciones Digitales**. Uso interno únicamente.
