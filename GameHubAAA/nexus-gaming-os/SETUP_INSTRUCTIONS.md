# 🎮 Nexus Gaming OS - Setup Instructions

## Instrucciones de instalación y ejecución

### Requisitos previos

- **Windows 10/11** (o cualquier SO moderno)
- **Node.js 18+** (descargar desde https://nodejs.org)
- **npm** (viene incluido con Node.js)

---

## Paso 1: Instalar Node.js

1. Ve a https://nodejs.org
2. Descarga la versión **LTS** (recomendado)
3. Ejecuta el instalador `.msi`
4. Sigue los pasos por defecto (Next, Next, Install)
5. Al terminar, abre una **nueva terminal/PowerShell**

Verifica que Node está instalado:

```bash
node --version
npm --version
```

Deberías ver versiones (ej: `v20.11.0`, `10.2.0`)

---

## Paso 2: Instalar dependencias del proyecto

En la carpeta del proyecto (`C:\Users\PC_2\Downloads\nexus-gaming-os`), abre una terminal y ejecuta:

```bash
npm install
```

Esto descargará todas las librerías necesarias (React, Vite, Tailwind, etc.).  
Puede tardar 2-5 minutos la primera vez.

---

## Paso 3: Ejecutar en localhost

Una vez instaladas las dependencias, ejecuta:

```bash
npm run dev
```

Verás algo como:

```
  VITE v6.2.0  ready in 234 ms

  ➜  Local:   http://localhost:5173/
  ➜  press h to show help
```

---

## Paso 4: Abrir en el navegador

1. Copia la URL que aparece (típicamente `http://localhost:5173`)
2. Abre tu navegador (Chrome, Firefox, Edge, etc.)
3. Pega la URL en la barra de direcciones
4. **¡Disfruta el Game Hub!**

---

## Qué verás

- **Pantalla de arranque (BIOS):** Simulación de boot del sistema.
- **HUB principal:** Biblioteca de juegos con filtros por categoría.
- **Ajustes (⚙️):** Temas (Dark/Light/Glass/Neon), opacidad, efectos, FPS.
- **Tienda (💎):** Compra de monedas virtuales.
- **Juegos:** Decenas de juegos arcade, puzzle, racing, etc.

---

## Troubleshooting

### "npm: comando no encontrado"

- Node.js no está instalado o no está en el PATH.
- Reinicia la terminal después de instalar Node.
- Verifica con `node --version`.

### "Puerto 5173 ya está en uso"

- Otro proceso usa ese puerto.
- Ejecuta: `npm run dev -- --port 5174`

### "Error de dependencias"

- Ejecuta: `npm install --legacy-peer-deps`

---

## Para detener el servidor

Presiona `Ctrl + C` en la terminal.

---

## Notas

- El proyecto está optimizado para **Chrome/Edge** (mejor soporte WebGL).
- Los datos se guardan en `localStorage` del navegador.
- Para cambios de código, el servidor recarga automáticamente (Hot Module Replacement).

---

**¡Listo! Disfruta del Game Hub profesional. 🚀**
