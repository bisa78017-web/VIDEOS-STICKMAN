# S5E06 — «¿"Estudiando"? ¡Eso Es Colorear, Genio!» (Temporada 5 · Modo PUNK · Ref `@liesyoutell2` 1.8M)

## 0. INSPECCIÓN OBLIGATORIA DE REFERENCIA ANTES DE PROGRAMAR
Antes de escribir `scene.js`, **inspecciona estos archivos ya presentes en el repositorio**:
- **`referencias_t5/ref_liesyoutell2_1.8M.mp4`** (referencia directa de este episodio — 1.8M views: cortes `BOOK / PHONE`, subrayado `COLORING`, `NOTHING.`, examen y protocolo `25:00`)
- **`referencias_t5/storyboard_liesyoutell2_ref2.jpg`** (16 cuadros clave de la referencia)
- `referencias_t5/storyboard_liesyoutell2_ref1.jpg`

**MISIÓN:** Mantener el nivel brutal que lograste en `S5E01`–`S5E05`, fusionando el ritmo visual staccato y la tipografía póster de `ref_liesyoutell2_1.8M.mp4` + **MÁS COLORES VIBRANTES** + **NUESTRO STICKMAN 2D ORGÁNICO DE SIEMPRE** (12 fps) en **entornos 3D ricos (30 fps)**.
- Formato: **1080×1920 vertical (9:16), 30 fps**.
- Duración total: **`65.3 s`** (voz real `64.11 s`, cierre con golpe hasta `65.3 s`).
- Voz obligatoria: **`voces_t5/s5_e06_voz.mp3`** (`64.11 s`, 48 kHz mono — sarcasmo burlón + staccato + grito).
- Música obligatoria: **`beats edit/36 - Le Perv - Carpenter Brut [T5 Punk].mp3`** (adrenalina synth-punk rápida desde `0.0 s`, corte seco en `23.80–25.00 s` y drop feroz en `40.0 s`).
- Salida final: `output/s5_e06_eso_es_colorear_es.mp4` + `output/preview_s5_e06_es.jpg`.

---

## 1. PALETA MULTICOLOR PUNK DE ESTE EPISODIO
1. **Negro Carbón (`#090A0E`)** — escenas de examen y contraste.
2. **Papel Crema Editorial (`#F5F0E8`)** — Poster Flips de libreta/libro estilo `ref_liesyoutell2_1.8M.mp4`.
3. **Rojo Señal (`#EC1D16`)** — celular trampa, alertas y palabras gritadas.
4. **Amarillo Resaltador Neón (`#F9FF00`)** — burla del subrayado «Picasso» y chispas de enfoque.
5. **Turquesa Eléctrico + Oro Kintsugi (`#00E5D1` / `#FFB703`)** — escritorio 3D nocturno y cerebro encendiéndose al final.

---

## 2. SUBTÍTULOS CINÉTICOS ESTILO `@liesyoutell2` + REGLA 12B (PULIDO FINO)
Usa Whisper (`s5_e06/voz_palabras.json`) sobre `voces_t5/s5_e06_voz.mp3`.
- **Tipografía póster integrada en escena:** Sans-serif **ULTRA-BOLD ALL-CAPS** gigante en bloques de **2–4 palabras** con palabra clave en Rojo/Amarillo/Turquesa; **serif cursiva editorial en comillas** para burlas (`«estudiando»`, `«Picasso»`, `«genio»`).
- **REGLA 12B (aprendida de `S5E01`–`S5E05`):**
  - **Cero solapamiento** de subtítulos con tarjetas centrales/split-cards NI encima de la cabeza NI tapando las piernas del stickman (dejar aire limpio arriba `y: 210..420` o abajo `y: 1380..1580` según dónde esté el personaje/prop).
  - **Relojes y contadores siempre limpios** (sin cortes horizontales que deformen dígitos).

---

## 3. GUION EXACTO Y PLANIFICACIÓN VISUAL SINCRONIZADA (`0.0 s` → `65.3 s`)

### Escena 1 (`0.00–6.59 s`) — HOOK BURLÓN: «¿ESTUDIANDO? ¡PEDAZO DE FRAUDE!»
- **Voz:** `0.00–5.89`: *"¿Estudiando? ¡Llevas tres horas «estudiando» y no aprendiste NADA, pedazo de fraude!"* (pausa `5.89–6.59`).
- **Visual:** Arranque en **Poster Flip Crema `#F5F0E8`** estilo `storyboard_liesyoutell2_ref2.jpg`: reloj grande rojo/negro marcando 3 horas corriendo rápido + texto gigante `¿«ESTUDIANDO»?` (serif cursiva en rojo) → corte en `3.2 s` a escritorio 3D nocturno turquesa/negro donde nuestro stickman está encorvado frente a un libro con cara de perdido mientras cae un sello rojo `[ 3 HORAS = 0 ]`.

### Escena 2 (`6.59–12.78 s`) — STACCATO «LIBRO. CELULAR. LIBRO. CELULAR.»
- **Voz:** `6.59–11.92`: *"Libro abierto. Celular en la mano. Libro, celular, libro, celular. ¡ESO NO ES ESTUDIAR!"* (pausa `11.92–12.78`).
- **Visual (Homenaje directo a `ref2`):** Cortes relámpago de `0.4 s` al ritmo exacto de cada palabra (`LIBRO` → fondo crema con libro abierto 3D/gráfico; `CELULAR` → fondo rojo/negro con smartphone gigante brillando en magenta/turquesa; `LIBRO / CELULAR / LIBRO / CELULAR` cada vez más rápido!). En `10.0 s`, *camera-shake* + fondo Rojo Señal: `¡ESO NO ES / ESTUDIAR!`.

### Escena 3 (`12.78–20.58 s`) — «¡ESO ES COLOREAR, PICASSO!»
- **Voz:** `12.78–19.66`: *"¡Ah, pero subrayaste! ¡Subrayaste toda la maldita página, Picasso! ¡Eso no es estudiar, eso es COLOREAR! ¡SUELTA EL MARCADOR!"* (pausa `19.66–20.58`).
- **Visual:** Fondo Papel Crema con hoja gigante de cuaderno (`CAPÍTULO 4`): un marcador **Amarillo Neón `#F9FF00`** (y luego rosa/turquesa) raya frenéticamente TODA la página cubriendo las líneas por completo. En `17.2 s`, letras en bloques tipo `storyboard_liesyoutell2_ref2.jpg`: `[ C ][ O ][ L ][ O ][ R ][ E ][ A ][ R ]` saltando con golpe multicolor. En `18.6 s` (`¡SUELTA EL MARCADOR!`), nuestro stickman estrella el resaltador contra la mesa 3D en chispas amarillas.

### Escena 4 (`20.58–29.83 s`) — PRUEBA EN VIVO + HARD SILENCE DROP (`23.80–25.00 s`)
- **Voz:** `20.58–23.80`: *"¡Rápido! Cierra los ojos. ¿Qué decía la última página que leíste? ¡YA!"* (silencio largo `23.80–25.04 s` — **HARD SILENCE DROP: música cae a `-40 dB`!**) · `25.04–28.91`: *"Nada. La miraste, no la aprendiste. ¡LEER NO ES APRENDER!"* (pausa `28.91–29.83`).
- **Visual:**
  - `20.58–23.80 s`: **Extreme Close-Up** sobre negro puro de los ojos de nuestro stickman cerrándose de golpe con un aro temporizador rojo girando rápido (`3... 2... 1...`).
  - `23.80–25.04 s`: silencio total, pantalla en blanco crema inquietante con signos `...` flotando.
  - `25.04 s`: `NADA.` gigante en rojo sobre crema mientras hojas en blanco flotan alrededor de la cabeza vacía de nuestro stickman con mirada en blanco. En `27.3 s`, golpe rojo/negro: `¡LEER NO ES / APRENDER!`.

### Escena 5 (`29.83–39.86 s`) — AL EXAMEN NO LE IMPORTA TU ESCRITORIO BONITO
- **Voz:** `29.83–38.92`: *"Al examen le importa un carajo cuántas horas estuviste sentado. No le importa tu escritorio bonito, tu playlist, ni tus apuntes con cinco colores, genio. ¡SOLO TE PREGUNTA LO QUE SABES!"* (pausa `38.92–39.86`).
- **Visual:** Escritorio 3D estético iluminado en turquesa/neón con lámpara linda, playlist flotante y notas de 5 colores; en `33.0 s`, una gran hoja negra `[ EXAMEN ]` con un signo `?` gigante en rojo cae desde arriba y aplasta/barre todo el escritorio estético (colisión real Regla 9) dejando solo el papel de examen iluminado.

### Escena 6 (`39.86–49.91 s`) — CLÍMAX: TU CEREBRO FUNCIONA → ¡PONLO A TRABAJAR!
- **Voz:** `39.86–48.98`: *"Y NO eres tonto. Te sabes de memoria la letra de canciones que odias. Tu cerebro FUNCIONA, solo nunca lo obligas a trabajar. ¡ASÍ QUE PONLO A TRABAJAR DE UNA VEZ!"* (pausa `48.98–49.91`).
- **Visual:** **DROP SYNTH-PUNK EN `40.0 s`!** **Extreme Close-Up** estilizado de un cerebro con engranajes 3D encendiéndose en **Turquesa, Amarillo Neón y Oro Kintsugi** mientras notas musicales cruzan y luego los engranajes aceleran a máxima potencia. En `46.5 s`, **Poster Flip Rojo Señal `#EC1D16`** estilo `storyboard_liesyoutell2_ref2.jpg`: cerebro rugiendo con engranajes en llamas + `¡PONLO A / TRABAJAR!` con *camera-shake*.

### Escena 7 (`49.91–65.30 s`) — PROTOCOLO GUARDABLE `25:00` + CIERRE
- **Voz:** `49.91–60.40`: *"Celular en otro cuarto. Veinticinco minutos. Cierra el libro y escribe TODO lo que recuerdes. Lo que no recuerdes, ESO estudias. Guarda esto. Libro abierto. Celular afuera. ¡YA!"* (pausa `60.40–61.26`) · `61.26–64.11`: *"Sígueme... y ahora ponte a estudiar de verdad."* (`64.11–65.30` golpe final).
- **Visual:**
  - `49.91 s`: nuestro stickman (con aura Kintsugi encendida) camina **de perfil** y tira el celular fuera de la habitación cerrando la puerta 3D.
  - `51.8 s`: cronómetro limpio circular rojo/amarillo `25:00` sobre escritorio despejado; el stickman cierra el libro y escribe rápido en una hoja blanca donde una línea roja marca lo que faltó (`ESO ESTUDIAS`).
  - `58.0–65.30 s`: corte final póster sobre negro + rojo + amarillo neón con el libro abierto, temporizador `25:00` corriendo y nuestro stickman sentado firme estudiando (Regla 9 `pull` real, cero clipping) + texto limpio arriba:
    `LIBRO ABIERTO` (crema) / `CELULAR AFUERA · ¡YA!` (amarillo sobre barra roja).

---

## 4. LAS 12 REGLAS TÉCNICAS + REGLA 12B
Cumplir estrictamente las **12 reglas** + **12b** (safe-zone `left>=90, right>=150, top>=190, bottom>=300`, cero texto cortado en bordes `x: 130..950`, cero subtítulo sobre tarjetas centrales ni cabeza/piernas del stickman, tildes impecables `ÁÉÍÓÚÑ¿¡`, `depthTest` + rim-light, actuación 12 fps, 3D rico 30 fps, caminatas de perfil, cero clipping, 2+ Extreme Close-Ups, camera-shake).
- **Mezcla Audio Punk:** voz `voces_t5/s5_e06_voz.mp3` a `~-14.0 LUFS` (`true peak <= -0.8 dBFS`), beat `36 - Le Perv` en `-23` a `-25 dB` bajo voz, **Hard Cut Silence `-40 dB` en `23.80–25.00 s`**, drop en `40.0 s` (`voz >= +7.5 dB` siempre), SFX de tic-tac rápido (`21–23.8 s`), golpe seco en `LIBRO/CELULAR`, resaltador, caída de examen (`33 s`) y puerta cerrándose (`50.5 s`).
