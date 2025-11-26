# 🎮 NEXUS GAMING OS - Game Hub Profesional AAA

## 📋 Descripción General

**Nexus Gaming OS** es un hub de juegos de consola moderna, inspirado en **Xbox, PS5, Steam y Nintendo Switch**, con identidad visual única, futurista y elegante.

### Características principales

- ✅ **Sistema operativo de consola** (Crystal OS v2.5)
- ✅ **Carrusel 3D de juegos** con física suave
- ✅ **Biblioteca completa** con 60+ juegos integrados
- ✅ **4 temas visuales profesionales**:
  - Dark Gaming (oscuro, energético)
  - Light Minimal (claro, limpio)
  - Glass Futuristic (cristal, translúcido)
  - Neon Pro (neon, brillos dinámicos)
- ✅ **Ajustes avanzados**:
  - Control de opacidad de paneles
  - Intensidad de efectos visuales
  - Objetivo 60/120 FPS
  - Volumen, brillo, notificaciones
- ✅ **Tienda integrada** (CRYSTAL STORE)
- ✅ **Asistente de IA** (Gemini API)
- ✅ **Persistencia en localStorage**
- ✅ **Soporte multiidioma** (EN / ES)
- ✅ **Responsive** (desktop, tablet, móvil)

---

## 🚀 Inicio rápido

### Opción 1: Script automático (RECOMENDADO)

#### En Windows:

**Doble clic en:**
```
install-and-run.bat
```

O en PowerShell:
```powershell
.\install-and-run.ps1
```

#### En Mac/Linux:

```bash
chmod +x install-and-run.sh
./install-and-run.sh
```

---

### Opción 2: Manual (paso a paso)

#### 1. Instalar Node.js

Descarga desde: https://nodejs.org (versión LTS recomendada)

Verifica la instalación:
```bash
node --version
npm --version
```

#### 2. Instalar dependencias

```bash
npm install
```

#### 3. Ejecutar en localhost

```bash
npm run dev
```

Abre en tu navegador: **http://localhost:5173**

---

## 📁 Estructura del proyecto

```
nexus-gaming-os/
├── src/
│   ├── App.tsx                 # Componente principal (HUB)
│   ├── index.tsx               # Punto de entrada React
│   ├── index.html              # HTML base
│   ├── types.ts                # Tipos TypeScript
│   ├── constants.ts            # Datos de juegos (GAMES_DATA)
│   ├── components/
│   │   ├── Sidebar.tsx         # Navegación lateral
│   │   ├── GameCard.tsx        # Tarjeta de juego
│   │   ├── GameView.tsx        # Vista del juego
│   │   ├── AiAssistant.tsx     # Asistente IA
│   │   ├── MobileControls.tsx  # Controles táctiles
│   │   └── games/              # Componentes de juegos (60+)
│   │       ├── NeonMemory.tsx
│   │       ├── NeonSnake.tsx
│   │       ├── HellRun.tsx
│   │       └── ... (más juegos)
│   └── services/
│       ├── soundService.ts     # Efectos de sonido
│       └── geminiService.ts    # Integración Gemini AI
├── package.json                # Dependencias
├── vite.config.ts              # Configuración Vite
├── tsconfig.json               # Configuración TypeScript
├── tailwind.config.js          # Configuración Tailwind CSS
├── install-and-run.bat         # Script de instalación (Windows)
├── install-and-run.ps1         # Script PowerShell
├── SETUP_INSTRUCTIONS.md       # Instrucciones detalladas
└── README_PROFESIONAL.md       # Este archivo
```

---

## 🎮 Juegos incluidos

### Categorías

- **Action**: Hell Run, Contra Run, Zombie Horde, Neon Runner...
- **Arcade**: Neon Snake, Cyber Bricks, Pac-Ex, Neon Pinball...
- **Puzzle**: Neon Tetris, Mines Pro, Color Tube, Tangle Master...
- **Racing**: Neon GT Racing, Moto Xtreme, Cyber Traffic Racer...
- **Strategy**: Clash Wars, Card Battle, Neon Chess, Neon Monopoly...
- **Simulation**: Block Quest, City Builder, Chef Rush, Parking Master...
- **Casino**: Neon Roulette, Cyber Slots, Neon Poker...
- **Creative**: Crystal Paint, Poly Paint, Glamour Studio...
- **Sports**: Penalty Shootout, Neon Tennis, Cyber Pool...
- **Board**: Neon Ludo, Dragons & Ladders, Neon Checkers...
- **Card**: Neon Solitaire, Cuarenta, Elemental Royale...
- **Trivia**: Legal Eagle Millionaire...

**Total: 60+ juegos funcionales**

---

## 🎨 Temas visuales

### Dark Gaming (Predeterminado)

- **Colores**: Negro profundo (#0B0B0D), Morado (#7A3FFF), Cian (#00E5FF)
- **Efectos**: Cristal oscuro, glow suave, sombras dinámicas
- **Uso**: Ideal para sesiones largas, menos fatiga visual

### Light Minimal

- **Colores**: Blanco puro (#FFFFFF), Azul tenue (#3E82FC)
- **Efectos**: Sombras suaves, bordes difusos
- **Uso**: Espacios bien iluminados, interfaz limpia

### Glass Futuristic

- **Colores**: Gradientes azules/morados, bordes neon
- **Efectos**: Blur dinámico, paneles translúcidos, partículas suaves
- **Uso**: Estética futurista, máxima elegancia

### Neon Pro

- **Colores**: Negro, Morado neon (#B400FF), Azul eléctrico (#00AFFF), Verde tóxico (#00FF72)
- **Efectos**: Brillos dinámicos, reflejos, iluminación tipo arcade
- **Uso**: Gaming intenso, máximo impacto visual

---

## ⚙️ Ajustes disponibles

### Visual

- **Tema**: Selector de 4 temas
- **Panel Opacity**: 30% - 100% (controla translucidez)
- **Effects Intensity**: 0% - 100% (partículas, glows, halos)

### Sistema

- **Audio Volume**: Control de volumen
- **Screen Brightness**: Brillo de pantalla
- **Target FPS**: 60 o 120 fps (optimización)
- **Notifications**: Toggle de notificaciones

Todos los ajustes se guardan automáticamente en `localStorage`.

---

## 🕹️ Controles

### Teclado (PC)

- **Flechas ← →**: Navegar carrusel
- **Enter**: Seleccionar juego
- **ESC**: Volver atrás

### Ratón

- **Hover**: Resaltar tarjeta
- **Click**: Seleccionar juego
- **Scroll**: Navegar lista

### Móvil / Tablet

- **Swipe ←→**: Navegar carrusel
- **Tap**: Seleccionar
- **Hold**: Menú contextual

### Gamepad

- **D-Pad / Stick**: Navegar
- **Botón A**: Seleccionar
- **Botón B**: Retroceder
- **LB/RB**: Saltar categorías

---

## 🔧 Tecnologías usadas

- **React 19** - UI framework
- **TypeScript** - Tipado estático
- **Vite 6** - Build tool (rápido)
- **Tailwind CSS** - Estilos utilitarios
- **Canvas API** - Gráficos 2D/3D en juegos
- **Web Audio API** - Sonido
- **Gemini AI** - Asistente inteligente
- **localStorage** - Persistencia de datos

---

## 📊 Rendimiento

- **Carga inicial**: ~2-3 segundos
- **FPS objetivo**: 60 o 120 (configurable)
- **Tamaño bundle**: ~500KB (gzipped)
- **Soporte navegadores**: Chrome, Firefox, Edge, Safari (últimas 2 versiones)

---

## 🌐 Despliegue

### Cloudflare Pages

1. Construye el proyecto:
   ```bash
   npm run build
   ```

2. Sube la carpeta `dist/` a Cloudflare Pages

3. Configuración automática (Vite + React)

### Netlify

1. Conecta tu repositorio Git
2. Build command: `npm run build`
3. Publish directory: `dist`

### Servidor propio

```bash
npm run build
# Sirve la carpeta 'dist' con cualquier servidor web
```

---

## 🐛 Troubleshooting

### "npm: comando no encontrado"

**Solución**: Node.js no está instalado o no está en el PATH.
- Descarga desde https://nodejs.org
- Reinicia la terminal después de instalar

### "Puerto 5173 ya está en uso"

**Solución**: Otro proceso usa ese puerto.
```bash
npm run dev -- --port 5174
```

### "Error de dependencias"

**Solución**: Instala con legacy peer deps.
```bash
npm install --legacy-peer-deps
```

### "Juego no carga"

**Solución**: Limpia el cache del navegador (Ctrl+Shift+Delete) y recarga.

---

## 📝 Licencia

Proyecto de demostración profesional. Uso libre para propósitos educativos y comerciales.

---

## 👨‍💻 Autor

Desarrollado como **Game Hub AAA profesional** con:
- Arquitectura escalable
- Código limpio y tipado
- Diseño de consola moderna
- Experiencia de usuario premium

---

## 🚀 Próximas mejoras (roadmap)

- [ ] Más juegos (100+)
- [ ] Multijugador en línea
- [ ] Sistema de logros/trofeos
- [ ] Guardado en la nube
- [ ] Aplicación nativa (Electron)
- [ ] Soporte VR/AR
- [ ] Marketplace de temas

---

## 📞 Soporte

Para problemas o sugerencias:
1. Revisa `SETUP_INSTRUCTIONS.md`
2. Limpia cache y recarga
3. Verifica que Node.js esté actualizado

---

**¡Disfruta del Game Hub profesional! 🎮✨**

Versión: 2.5  
Última actualización: Noviembre 2025
