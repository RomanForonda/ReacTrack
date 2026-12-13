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

## Novedades de la versión 0.2

- **Conexión con PubChem**: al escribir el nombre de un reactivo (en inglés) aparecen
  sugerencias, y al elegirlo se rellenan el PM, la fórmula y el SMILES automáticamente.
  Sin internet, la app sigue funcionando y el PM se escribe a mano.
- **Disolventes** con volumen (mL) y cálculo de la concentración del limitante (M).
- **Condiciones**: temperatura (con sugerencias: t.a., 0 °C, reflujo…) y tiempo de reacción.
- Pulsar Enter en un campo ya no guarda el experimento por accidente.

## Novedades de la versión 0.3

- **Logo** en la barra superior y como icono de la pestaña del navegador (`logo.svg`).
- Cada experimento tiene **pestañas**: *Experimento*, *Papers* y *Fotos*.
- **Papers**: adjunta PDF; al pulsar el nombre se abre en otra pestaña.
- **Fotos**: galería de miniaturas; en el móvil puedes hacer la foto directamente
  con la cámara. Al pulsarla se ve a tamaño completo.
- Los archivos se guardan en el navegador con **IndexedDB** (admite archivos grandes).
  Igual que los datos, solo están en el dispositivo donde los añadiste, y
  **todavía no se incluyen en «Exportar copia»**.

## Cómo está organizado el código

| Archivo      | Qué contiene                                     | Lenguaje   |
|--------------|--------------------------------------------------|------------|
| `index.html` | La **estructura**: campos, botones, tablas       | HTML       |
| `styles.css` | El **aspecto**: colores, tamaños, móvil/ordenador | CSS        |
| `app.js`     | El **comportamiento**: guardar, calcular, listar | JavaScript |
| `pubchem.js` | La **conexión con PubChem** (nombres, PM, SMILES) | JavaScript |
| `archivos.js` | El **almacén de papers y fotos** (IndexedDB)   | JavaScript |
| `logo.svg`   | El **logo** (dibujo vectorial, editable como texto) | SVG     |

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
- [x] **v0.2** – Disolventes, condiciones y datos automáticos desde PubChem.
- [x] **v0.3** – Logo, pestañas, papers (PDF) y fotos.
- [ ] **v0.4** – Publicar con GitHub Pages (para abrirlo desde el móvil con una URL).
- [ ] **v0.5** – Copia de seguridad completa (datos + papers + fotos en un solo archivo).
- [ ] **v0.6** – Reactivos líquidos (densidad → volumen en µL/mL).
- [ ] **v0.7** – Instalable en el móvil y funcionando sin conexión (PWA).
- [ ] **v0.8** – Dibujar estructuras a partir del SMILES.
- [ ] **v1.0** – Sincronizar entre dispositivos con cuenta de usuario (base de datos en la nube).
