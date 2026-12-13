# ⚗️ ReacTrack

Cuaderno de laboratorio electrónico para química orgánica, sencillo y adaptado al móvil.

## Cómo abrirlo

Haz doble clic en `index.html`: se abre en tu navegador. No hace falta instalar nada.

> ⚠️ **Los datos se guardan solo en ese navegador y en ese dispositivo.**
> Si borras los datos del navegador, se pierden. Usa **«Exportar copia»** a menudo
> y guarda el `.json` en OneDrive, Google Drive o similar.

## Qué hace la versión 0.1

- Lista de experimentos con buscador y estado (Planificado, En curso, Terminado, Fallido).
- Para cada experimento: código, fecha, título, procedimiento y observaciones.
- Tabla de reactivos: con la escala (mmol del limitante), el PM y los equivalentes
  calcula automáticamente los mmol y la masa (mg) de cada reactivo.
- Rendimiento a partir de la masa de producto obtenida (supone estequiometría 1:1).
- Exportar e importar copias de seguridad (`.json`).

## Cómo está organizado el código

| Archivo      | Qué contiene                                     | Lenguaje   |
|--------------|--------------------------------------------------|------------|
| `index.html` | La **estructura**: campos, botones, tablas       | HTML       |
| `styles.css` | El **aspecto**: colores, tamaños, móvil/ordenador | CSS        |
| `app.js`     | El **comportamiento**: guardar, calcular, listar | JavaScript |

`app.js` está dividido en secciones numeradas (1. Ajustes, 2. Datos, … 8. Arranque).

## Primeros cambios para practicar

1. **Cambiar el color principal**: en `styles.css`, cambia `--color-principal`.
2. **Tus iniciales en los códigos**: en `app.js`, cambia `PREFIJO_CODIGO = 'EXP'`.
3. **Añadir un estado nuevo** (p. ej. «Pendiente de análisis»): añade un
   `<option>` en el `<select name="estado">` de `index.html`.
4. **Añadir un campo nuevo** (p. ej. «Disolvente»):
   - en `index.html`, copia un `<label>…</label>` y ponle `name="disolvente"`;
   - en `app.js`, añade `'disolvente'` a la lista `CAMPOS`.

Tras cada cambio, guarda el archivo y recarga la página (F5).
Si algo falla, pulsa **F12 → Consola** en el navegador: ahí aparecen los errores.

## Hoja de ruta (ideas para ir creciendo)

- [x] **v0.1** – Experimentos, reactivos con cálculos, rendimiento, copias de seguridad.
- [ ] **v0.2** – Guardar el proyecto en Git/GitHub y publicarlo con GitHub Pages
      (para abrirlo desde el móvil con una URL).
- [ ] **v0.3** – Reactivos líquidos (densidad → volumen en µL/mL), fotos (TLC, montajes).
- [ ] **v0.4** – Instalable en el móvil y funcionando sin conexión (PWA).
- [ ] **v0.5** – Dibujar estructuras / SMILES y buscar el PM automáticamente en PubChem.
- [ ] **v1.0** – Sincronizar entre dispositivos con cuenta de usuario (base de datos en la nube).
