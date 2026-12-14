# 📍 RutaPro — Planificador Inteligente de Entregas

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Leaflet](https://img.shields.io/badge/Leaflet-199900?style=for-the-badge&logo=leaflet&logoColor=white)
![GitHub Pages](https://img.shields.io/badge/Listo%20para-GitHub%20Pages-4f46e5?style=for-the-badge&logo=github&logoColor=white)

> **Entregas más cortas, menos gasolina y control total en tiempo real.**  
> Aplicación web interactiva para organizar repartos urbanos sobre calles reales, reducir distancia y tiempo de viaje, y llevar el seguimiento en vivo de cada entrega sin necesidad de instalaciones ni servidores.

### 👥 Autores del Proyecto

| Nombre completo | Código |
| :--- | :---: |
| **Henrry Higinio Quispe Ramos** | `194926` |
| **Israel Josias Huanacuni Chura** | `231208` |

![Vista previa de RutaPro](preview.png)

---

## ✨ Características principales

### 🗺️ 1. Mejor Ruta automática
- Calcula automáticamente el orden de entregas más corto y económico por **calles reales** (hasta **42% menos recorrido** frente al orden de llegada).
- Muestra de inmediato el **ahorro en gasolina**, el **ahorro en tiempo** y el **recorrido total** (`km`, `min` y `cuadras`).
- Permite comparar visualmente tres opciones en el mapa:
  - **Mejor Ruta (Recomendada)**
  - **Ruta Rápida** (siempre al pedido más cercano)
  - **Orden de Llegada** (sin optimizar)
- Interruptores rápidos para activar/desactivar el **regreso al punto de partida** y superponer la Ruta Rápida en el mapa.

### 📦 2. Gestión ágil de pedidos y direcciones
- **Buscador inteligente** de calles, jirones y referencias con autocompletado.
- **Pines arrastrables** y selección directa sobre el mapa (`📍`) con detección automática de dirección.
- Botón de **ubicación actual (GPS)** (`⌖`) para fijar el punto de partida en un clic.
- Explorador de **hasta 3 rutas alternas** por pedido desde el punto de partida.
- Botón **«Otros de ejemplo»** para generar nuevos escenarios de prueba al instante.

### ✅ 3. Control de entregas en vivo (Check-in + Mapa dinámico)
- Marca cada parada como entregada (`✓`) con barra de progreso en tiempo real.
- **Tiempo restante dinámico:** tras cada check-in, recalcula automáticamente los minutos y kilómetros que faltan, así como la hora estimada de finalización (`Fin est. HH:MM`) y el tiempo para cada parada pendiente.
- **Limpieza automática del mapa:** al completar una entrega, **el tramo ya recorrido desaparece del mapa**, dejando visible únicamente el camino que falta por recorrer.
- Botón **Navegar en Google Maps** (envía únicamente las paradas pendientes) y botón **Copiar** con resumen listo para compartir por **WhatsApp**.

### 🏍️ 4. Perfiles de vehículo, simulación y diseño moderno
- Perfiles preconfigurados en un toque: **Moto**, **Auto** y **Furgón**.
- Panel de ajustes simples: moneda, precio de gasolina, consumo (`L/km`), velocidad urbana (`km/h`), minutos por entrega y jornada laboral (`min`).
- **Simulador de viaje animado** sobre el mapa con velocidades `2×`, `5×` y `10×`, pausa y avance en tiempo real.
- **Modo Claro y Modo Noche** sincronizados automáticamente con el mapa vectorial (`Día`, `Claro` y `Noche`).
- **Guardado automático local** en el navegador para no perder pedidos ni check-ins al recargar.

---

## 🚀 Cómo usarlo

### Opción 1: Uso local (sin instalar nada)
1. Clona o descarga este repositorio:
   ```bash
   git clone https://github.com/henrryqr/rutapro-app.git
   cd rutapro-app
   ```
2. Abre el archivo `index.html` directamente en tu navegador favorito (Chrome, Edge, Firefox o Safari).

### Opción 2: Publicarlo gratis en GitHub Pages
1. Ve a **Settings → Pages** en tu repositorio de GitHub.
2. En **Branch**, selecciona `main` y la carpeta `/ (root)`, luego haz clic en **Save**.
3. En menos de 1 minuto tu app estará publicada en:
   ```text
   https://henrryqr.github.io/rutapro-app/
   ```

---

## 📁 Estructura del proyecto

```text
rutapro-app/
├── index.html     # Estructura de la interfaz (3 pestañas + mapa interactivo)
├── styles.css     # Diseño moderno responsivo, paleta Índigo/Esmeralda y tema Claro/Oscuro
├── app.js         # Lógica de rutas, mapa vectorial, check-ins, tiempo restante y simulador
├── preview.png    # Captura de pantalla para la presentación del repositorio
└── README.md      # Documentación de presentación en GitHub
```

---

## 🛠️ Tecnologías utilizadas

- **Frontend puro:** HTML5, CSS3 (variables CSS, Grid/Flexbox, diseño responsivo) y JavaScript (ES6+).
- **Mapas vectoriales:** [Leaflet](https://leafletjs.com/) + [MapLibre GL](https://maplibre.org/) con estilos de [OpenFreeMap](https://openfreemap.org/).
- **Rutas y direcciones:** Enrutamiento por calles reales y búsqueda/geocodificación basada en datos abiertos de OpenStreetMap (con respaldo automático aproximado por cuadras si se pierde la conexión).

---

## 🗺️ Próximas mejoras (Roadmap)

- [ ] Cantidad dinámica de pedidos (añadir/eliminar paradas libremente).
- [ ] Contacto directo por llamada/WhatsApp y notas por cliente.
- [ ] Importación rápida de direcciones desde Excel o texto.
- [ ] Versión instalable como PWA para celulares.
- [ ] Prueba de entrega digital (foto/firma) e historial en la nube.

---

## 👥 Autores

- **Henrry Higinio Quispe Ramos** — Código: `194926` ([@henrryqr](https://github.com/henrryqr))
- **Israel Josias Huanacuni Chura** — Código: `231208`

⭐ Si te resulta útil este proyecto, ¡déjale una estrella en GitHub!
