# ⚗️ ReacTrack

Cuaderno de laboratorio electrónico para química orgánica, sencillo y adaptado al móvil.

## Cómo abrirlo

Haz doble clic en `index.html`: se abre en tu navegador. No hace falta instalar nada.

> ⚠️ **Los datos se guardan solo en ese navegador y en ese dispositivo.**
> Si borras los datos del navegador, se pierden. Usa **«Exportar copia completa»** a menudo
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

## Novedades de la versión 0.4

- **Esquema de reacción** al principio de cada experimento: materiales de partida →
  productos, dibujados a partir de su SMILES. Sobre la flecha aparecen los reactivos
  sin estructura (p. ej. «NaOH (aq)»); debajo, disolventes, temperatura y tiempo.
- **Varios productos** por experimento, cada uno con su masa y su rendimiento.
- Cada reactivo y producto tiene un campo **SMILES**: se rellena solo desde PubChem,
  o puedes pegarlo tú (p. ej. desde ChemDraw) y la app calcula **fórmula y PM**.
- Truco: un reactivo que quieras sobre la flecha en vez de dibujado (base, catalizador…)
  → deja su SMILES vacío.
- Los experimentos anteriores se adaptan solos (su producto pasa a la tabla nueva).

## Novedades de la versión 0.5

- **Menú principal** con tres secciones (abajo en el móvil, arriba en el ordenador):
  - **Cuaderno**: las reacciones del cuaderno en el que estás trabajando.
  - **Cuadernos**: un cuaderno por proyecto, cada uno con su prefijo de códigos
    (p. ej. `LIG-001`). Al pulsar uno pasa a ser el actual. Aquí están también las copias.
  - **Buscar**: en todos los cuadernos a la vez, por reactivo, producto, SMILES,
    disolvente, código, título, procedimiento… Sin importar tildes ni mayúsculas,
    y con filtros por cuaderno y estado.
- Cada tarjeta muestra un **esquema resumido** con las estructuras.
- Una reacción se puede **mover de cuaderno** desde su ficha (campo «Cuaderno»).
- Solo se pueden borrar cuadernos vacíos, para no perder reacciones por accidente.
- Tus reacciones anteriores pasan solas a un primer cuaderno, «Mi cuaderno».

## Novedades de la versión 0.6

- **Nueva ficha de reacción**: tras *Datos generales* y el *Esquema* vienen
  *Reactivos y disolventes* (una sola tabla), *Condiciones*, *Procedimiento*,
  *Purificación* y *Observaciones*.
- **Tabla única de compuestos**: cada fila es un compuesto con PM, masa (mg), mmol,
  eq, volumen (mL), densidad y **rol** (reactivo, catalizador, disolvente o producto).
  Escribe *uno* de masa, mmol, eq o mL y la app calcula el resto. Los disolventes
  comunes traen ya su densidad. Si pesas el reactivo de 1 eq, la escala se actualiza sola.
- El **rol** decide el esquema: catalizadores sobre la flecha, disolventes debajo.
- **Condiciones**: temperatura, tiempo, atmósfera (aire, N₂, Ar) y concentración.
- **Purificación**: método (recristalización, columna, destilación…) y detalles.
- **Seguridad**: pictogramas de peligro GHS de PubChem en cada compuesto y un
  resumen de los peligros de toda la reacción. Pulsa un pictograma para ver la ficha.
- **Duplicar** una reacción, para repetirla o cambiar la escala (multiplica las cantidades).
- **Reacciones cerradas**: al guardar una como «Terminado» queda en solo lectura, con
  la fecha de cierre. Para cambiarla hay que desbloquearla, y queda en su historial.
  (Las reacciones terminadas con versiones anteriores no se cierran solas.)
- **Copia de seguridad completa**: un solo `.json` con cuadernos, reacciones,
  papers y fotos. Las copias antiguas se pueden seguir importando.
- Los datos anteriores se adaptan solos a la tabla nueva.

## Cómo está organizado el código

| Archivo      | Qué contiene                                     | Lenguaje   |
|--------------|--------------------------------------------------|------------|
| `index.html` | La **estructura**: campos, botones, tablas       | HTML       |
| `styles.css` | El **aspecto**: colores, tamaños, móvil/ordenador | CSS        |
| `app.js`     | El **comportamiento**: vistas, guardar, duplicar, cerrar | JavaScript |
| `componentes.js` | La **tabla de compuestos**: cálculos, roles, seguridad | JavaScript |
| `copias.js`  | La **copia de seguridad completa** (exportar/importar) | JavaScript |
| `pubchem.js` | La **conexión con PubChem** (nombres, PM, SMILES) | JavaScript |
| `archivos.js` | El **almacén de papers y fotos** (IndexedDB)   | JavaScript |
| `estructuras.js` | **Dibujo de moléculas y esquemas**, fórmula y PM desde el SMILES | JavaScript |
| `cuadernos.js` | Los **cuadernos** (proyectos) y su ventana de edición | JavaScript |
| `busqueda.js` | La **búsqueda** en todos los cuadernos           | JavaScript |
| `lib/`       | Librerías de otros autores (SmilesDrawer, licencia MIT) y pictogramas GHS (`lib/ghs/`) — no hace falta tocarlas | JavaScript / SVG |
| `logo.svg`   | El **logo** (dibujo vectorial, editable como texto) | SVG     |

`app.js` está dividido en secciones numeradas (1. Ajustes, 2. Datos, … 12. Arranque).
Para añadir la densidad de un líquido que uses a menudo, edita `LIQUIDOS_CONOCIDOS` en `componentes.js`.

## Primeros cambios para practicar

1. **Cambiar el color principal**: en `styles.css`, cambia `--color-principal`.
2. **Tus iniciales en los códigos**: en `app.js`, cambia `PREFIJO_CODIGO = 'EXP'`.
3. **Añadir un estado nuevo** (p. ej. «Pendiente de análisis»): añade un
   `<option>` en el `<select name="estado">` de `index.html`.
4. **Añadir un campo nuevo** (p. ej. «Rf»):
   - en `index.html`, copia un `<label>…</label>` y ponle `name="rf"`;
   - en `app.js`, añade `'rf'` a la lista `CAMPOS`.

Tras cada cambio, guarda el archivo y recarga la página (F5).
Si algo falla, pulsa **F12 → Consola** en el navegador: ahí aparecen los errores.

## Hoja de ruta (ideas para ir creciendo)

- [x] **v0.1** – Experimentos, reactivos con cálculos, rendimiento, copias de seguridad.
- [x] **v0.2** – Disolventes, condiciones y datos automáticos desde PubChem.
- [x] **v0.3** – Logo, pestañas, papers (PDF) y fotos.
- [x] **v0.4** – Esquema de reacción con estructuras, varios productos, PM desde SMILES.
- [x] **v0.5** – Menú principal, cuadernos por proyecto, búsqueda global, esquemas en las tarjetas.
- [x] Publicada con GitHub Pages: https://romanforonda.github.io/ReacTrack/
- [x] **v0.6** – Tabla única de compuestos con roles, purificación, seguridad GHS, duplicar, reacciones cerradas y copia completa.
- [ ] Instalable en el móvil y funcionando sin conexión (PWA).
- [ ] Búsqueda por subestructura (p. ej. «todas las reacciones con un anillo de piridina»).
- [ ] Editor de estructuras (dibujar moléculas con el dedo/ratón).
- [ ] **v1.0** – Sincronizar entre dispositivos con cuenta de usuario (base de datos en la nube).
