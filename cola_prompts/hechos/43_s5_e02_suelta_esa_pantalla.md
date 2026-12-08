# S5E02 — «¡Suelta Esa Pantalla!» (Temporada 5 · Modo PUNK · Fusión `@liesyoutell2` + 3D Multicolor)

## 0. INSPECCIÓN OBLIGATORIA DE REFERENCIA ANTES DE PROGRAMAR
Antes de escribir `scene.js`, **inspecciona estos 3 archivos ya presentes en el repositorio**:
- `referencias_t5/storyboard_liesyoutell2_ref1.jpg` (referencia `@liesyoutell2` 10M views — ojo con pantalla adentro, tipografía gigante y cortes crema/rojo/negro)
- `referencias_t5/storyboard_liesyoutell2_ref2.jpg` (referencia `@liesyoutell2` 1.8M views — teléfono rojo, reloj y flashcards de contraste)
- `referencias_t5/ref_liesyoutell2_10M.mp4`

**OBJETIVO EXPERIMENTAL DE TEMPORADA 5 (PRUEBA Y ERROR):**
Subtítulos cinéticos tipo póster iguales a `@liesyoutell2` + **paleta multicolor vibrante cyberpunk/punk** + **NUESTRO STICKMAN 2D ORGÁNICO DE SIEMPRE** (12 fps) en **entornos 3D ricos (30 fps)**.
- Formato: **1080×1920 vertical (9:16), 30 fps**.
- Duración total: **`47.4 s`** (voz dura `46.19 s`, cierre explosivo hasta `47.4 s`).
- Voz obligatoria: **`voces_t5/s5_e02_voz.mp3`** (`46.19 s`, 48 kHz mono).
- Música obligatoria: **`beats edit/32 - Opr - Gesaffelstein [T5 Punk].mp3`** (seleccionar segmento industrial hipnótico con drop pesado en `31.41 s`).
- Salida final: `output/s5_e02_suelta_esa_pantalla_es.mp4` + `output/preview_s5_e02_es.jpg`.

---

## 1. PALETA MULTICOLOR PUNK DE ESTE EPISODIO (CAOS DOPAMÍNICO → FUEGO REAL)
1. **Negro Profundo (`#07080D`)** — fondo abisal y contraste brutal.
2. **Cian Neón Pantallas (`#00E5FF`)** — luz hipnótica fría del scroll infinito.
3. **Magenta Ácido (`#FF006E`)** — alerta de dopamina barata, badges y flashes punk.
4. **Papel Crema Editorial (`#F4EFEA`)** — Poster Flips de contraste seco tipo `@liesyoutell2`.
5. **Naranja Fuego + Oro Kintsugi (`#FF5E00` / `#FFC300`)** — explosión de vida real al romper las pantallas.

---

## 2. SUBTÍTULOS CINÉTICOS ESTILO `@liesyoutell2` (OBLIGATORIO)
Usa Whisper (`s5_e02/voz_palabras.json`) sobre `voces_t5/s5_e02_voz.mp3`.
- **Tipografía póster integrada en escena** (cambiando de zona superior/media/inferior según plano, respetando `left >= 90px, right >= 150px, top >= 190px, bottom >= 300px` y **jamás tapando la cabeza del stickman**).
- **Sans-serif ULTRA-BOLD ALL-CAPS** en bloques de **2–4 palabras gigantes** con palabra clave en **Magenta Ácido `#FF006E`**, **Cian Neón `#00E5FF`** o **Naranja Fuego `#FF5E00`**.
- **Serif cursiva editorial en comillas** para las mentiras/excusas: `«no tengo tiempo»` sobre tarjeta crema/negra.
- **Badges / Iconos Punk:** `[ 03:00 HRS SCROLL ]`, `[ EN PAUSA ]`, `[ 15 SEGUNDOS ]`, `[ EXCUSAS ]` con inclinación ligera y entrada con golpe.

---

## 3. GUION EXACTO Y PLANIFICACIÓN VISUAL SINCRONIZADA (`0.0 s` → `47.4 s`)

### Escena 1 (`0.00–5.70 s`) — HOOK: EL ZOMBI EN LA JAULA DE PANTALLAS
- **Voz:** `0.00–0.65`: *"Mírate."* · `1.02–5.18`: *"Otra vez ahí tirado. Tres horas deslizando el dedo como un zombi."* (pausa `5.18–5.70 s`).
- **Visual:** Arranque con **Extreme Close-Up** inspirado en `storyboard_liesyoutell2_ref1.jpg` (el ojo gigante): un primer plano de los ojos de nuestro stickman con un feed vertical de videos deslizando en cian/magenta reflejado dentro de sus pupilas, luego zoom-out rápido a su cuarto/fondo submarino oscuro 3D donde está tirado en un sofá hundiéndose rodeado de pantallas flotantes con contador `[ 03:00:00 ]`.

### Escena 2 (`5.70–13.85 s`) — OTROS VIVEN, TÚ EN PAUSA
- **Voz:** `5.70–13.14`: *"Viendo cómo otros entrenan, viendo cómo otros construyen, viendo cómo otros VIVEN... mientras tu vida se pudre en pausa."* (pausa `13.14–13.85 s`).
- **Visual:** Tres pantallas flotantes gigantes en 3D delante del stickman sentado (Regla 9 `pull` real, pies apoyados, cero clipping): una pantalla cian muestra silueta entrenando, una amarilla construyendo, una naranja celebrando (`VIVEN`), mientras sobre la cabeza de nuestro stickman (con margen limpio) aparece un icono gigante de pausa `[ ❚❚ EN PAUSA ]` en magenta parpadeante y cables luminosos lo atan al sofá.

### Escena 3 (`13.85–23.41 s`) — POSTER FLIP #1: «¡TE ESTÁN DOMESTICANDO!»
- **Voz:** `13.85–15.09`: **GRITO:** *"¡TE ESTÁN DOMESTICANDO!"* (pausa `15.09–15.66`) · `15.66–22.81`: *"Te tienen dopado, distraído y mansito frente a un vidrio de seis pulgadas. Te cambiaron los sueños por videos de quince segundos."* (pausa `22.81–23.41`).
- **Visual:** En `13.85 s`, **Poster Flip #1 a fondo Magenta Ácido `#FF006E` sólido**: nuestro stickman atado con una correa digital que sale de un smartphone gigante negro, tipografía blanca/negra monumental `¡TE ESTÁN / DOMESTICANDO!` con *camera-shake*. En `15.66 s`, vuelve al abismo 3D donde un celular monumental de `6"` brilla en cian hipnótico; en `19.86 s`, **Poster Flip #2 en Papel Crema `#F4EFEA`**: una balanza gráfica inclinada brutalmente donde un trofeo dorado (`SUEÑOS`) es reemplazado por una tarjeta roja/magenta `[ 00:15 ]`.

### Escena 4 (`23.41–31.41 s`) — LA EXCUSA + HARD SILENCE DROP
- **Voz:** `23.41–26.09`: *"Y luego tienes el descaro de decir que «no tienes tiempo»."* (pausa `26.09–26.58`) · `26.58–30.59`: *"¡SÍ TIENES TIEMPO! Lo que te sobran son excusas y te faltan agallas."* (pausa `30.59–31.41 s` — **HARD SILENCE DROP: música cae a `-40 dB` en `30.65–31.35 s`**).
- **Visual:** En `23.41 s`, fondo crema con máquina/ticket gráfico estilo `@liesyoutell2` imprimiendo en serif cursiva `«No tengo tiempo.»` bajo sello `[ EXCUSAS ]`. En `26.58 s`, corte a negro: el ticket se incendia en naranja/magenta mientras la tipografía explota `¡SÍ TIENES / TIEMPO!`. En `30.65 s`, silencio tenso: **Extreme Close-Up** de la mano de nuestro stickman cerrándose en puño sobre el cable eléctrico cian, encendiendo venas Kintsugi naranjas.

### Escena 5 (`31.41–42.04 s`) — CLÍMAX: APAGA, ROMPE Y SALE A LA SUPERFICIE
- **Voz:** `31.41–34.14`: *"¡APAGA ESO! ¡SUELTA EL TELÉFONO AHORA MISMO!"* · `34.68–37.76`: *"Sal de la maldita pantalla y entra en tu propia vida."* · `38.27–42.04`: *"Sudor real. (39.05) Golpes reales. (40.44) Resultados reales."*
- **Visual:** **DROP INDUSTRIAL EN `31.41 s`!**
  - En `31.41 s`: el stickman estrella el teléfono gigante contra el suelo 3D — explosión de cristales cian y chispas naranja fuego + *camera-shake*.
  - En `34.68 s`: rompe el marco luminoso de una pantalla 3D gigante saltando **de perfil** a través de ella hacia el mundo real exterior (match cut de luz cian → amanecer fuego/naranja).
  - En **`38.27–42.04 s` (3 POSTER FLIPS RÁPIDOS MULTICOLOR):**
    - `38.27–39.47`: Fondo **Papel Crema `#F4EFEA`** + stickman entrenando/corriendo de perfil + `SUDOR REAL` (naranja/negro).
    - `39.47–40.78`: Fondo **Magenta `#FF006E`** + stickman golpeando bolsa/obstáculo + `GOLPES REALES` (amarillo/blanco).
    - `40.78–42.04`: Fondo **Naranja Fuego `#FF5E00`** + stickman levantando estructura dorada + `RESULTADOS REALES` (negro/crema).

### Escena 6 (`42.04–47.40 s`) — CIERRE: EL ESPECTÁCULO ERES TÚ
- **Voz:** `42.04–46.19`: *"¡Deja de ser espectador y conviértete en el espectáculo!"* (`46.19–47.40` golpe final).
- **Visual:** Escenario 3D monumental lleno de reflectores cálidos naranjas, magenta y cian apuntando a nuestro stickman en el centro del escenario con aura Kintsugi encendida y los brazos abiertos. Arriba, póster tipográfico final:
  `DEJA DE MIRAR` (blanco) / `SÉ EL ESPECTÁCULO` (naranja fuego + crema).

---

## 4. LAS 12 REGLAS TÉCNICAS OBLIGATORIAS
Cumplir estrictamente las **12 reglas** (zona segura TikTok `left>=90, right>=150, top>=190, bottom>=300`, tipografía cinética `@liesyoutell2` con tildes impecables, `depthTest` + rim-light legible al 40%, actuación punk orgánica a 12 fps, entornos 3D ricos en escenas 3D, caminatas/saltos siempre de perfil o 3/4, cero clipping verificado en recortes, mínimo 2 *Extreme Close-Ups*, *camera-shake* en golpes, separación cabeza-texto).
- **Mezcla Audio Punk:** voz `voces_t5/s5_e02_voz.mp3` a `~-14.0 LUFS` (true peak `<= -0.8 dBFS`), beat `32 - Opr - Gesaffelstein` en `-23` a `-25 dB` bajo voz, **Hard Cut Silence `-40 dB` en `30.65–31.35 s`**, drop potente a `-16`/`-18 dB` en `31.41–47.40 s` (`voz >= +7.5 dB` siempre), SFX de vidrio rompiéndose (`31.41 s`), corte eléctrico y *whoosh* rápido en los 3 Poster Flips (`38.27 / 39.47 / 40.78 s`).
