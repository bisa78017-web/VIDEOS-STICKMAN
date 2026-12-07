Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Continuamos la **TEMPORADA 2** (conceptos 100% originales, calidad de estudio — mismo nivel brutal logrado en `s2_e01` a `s2_e05`).
Vamos a producir **`output/s2_e06_ascensor_roto_es.mp4`** (**22 segundos exactos**, 1080x1920, H.264 + AAC) con nuestra identidad de marca (**Noir Ámbar + Kintsugi dorado + contraste Azul Frío + stickman 2D con trazo de tinta a 12 fps sobre entorno 3D a 30 fps**).

### 0. REGLAS TÉCNICAS OBLIGATORIAS DE LA TEMPORADA 2
1. **Clamp obligatorio de textos y etiquetas pill:** ninguna etiqueta ni título puede cortarse ni tocar bordes. Márgenes mínimos estrictos: `left >= 90px`, `right >= 150px` (zona de botones TikTok), `top >= 190px`, `bottom >= 280px`.
2. **Contraste de texto sobre cielos brillantes:** detrás de todo texto blanco/dorado sobre amaneceres o luz intensa, coloca una **banda/degradado oscuro suave** para lectura 100% nítida en celular.
3. **Oclusión 3D real (`depthTest`) y cero clipping:** personajes deben respetar paredes de cristal, escalones y estructuras 3D sin atravesar objetos ni volverse marrones en contraluz; aplica **rim-light dorado limpio** en bordes iluminados.
4. **Brillo mínimo en escenas frías (prueba celular al 40%):** usa **rim-light azul hielo definido** en siluetas, escalera y ascensor para que todo se distinga perfecto en celular.
5. **Micro-actuación humana (prohibida la pose "palito tieso"):** usa codos flexionados, zancadas reales al subir escalones, respiración en hombros y giro natural de cabeza.
6. **Validación automática de audio (`qc.py`):** confirma por código que el intro (`0–7.5s`) quede contenido (`<= -18 dB`), que el drop en `8.00s` tenga un salto real `>= +10 dB` y el post-drop se sostenga entre `-10` y `-12.5 dB`.

### 1. AUDIO EXACTO (CORTE DE 22s + DROP EN 8.00s)
- **Track exacto:** `beats edit/03 - DOOMTEKK (Slowed) - Vincce.mp3` cortado EXACTAMENTE desde **`2.25s` hasta `24.25s`** (22 segundos).
- **Diseño sonoro tipo EDIT:**
  - **0.0s – 7.5s (Intro contenido):** aplica `lowpass ~650 Hz` y reducción de ganancia para mantener el intro `<= -18 dB` + SFX de zumbido suave de ascensor subiendo rápido, pasos constantes en escaleras de piedra y chirrido metálico de freno en `7.0s`.
  - **7.50s – 7.95s (Respiro seco `-17.2 dB` en `10.00s` del MP3):** **golpe seco mecánico + apagón eléctrico (`CLANK-BZZT!`) en `7.75s`** cuando el ascensor se traba y apaga.
  - **8.00s – 22.0s (DROP EXACTO en `10.25s` del MP3 — salto +14.4 dB):** abre el filtro al 100%, mezcla en `-11` / `-12 LUFS`, con *beat-sync* en cada escalón dorado que se enciende al pisar (bombos en `8.00s`, `8.75s`, `9.25s`, `10.00s`, etc.).

### 2. HISTORIA 100% ORIGINAL ENTENDIBLE EN 1 SEGUNDO SIN LEER (ESPAÑOL)
Concepto: **"EL ASCENSOR ROTO" (`ATAJO` vs. `PROCESO`)**. Usa fuente limpia con tildes perfectas (`Á, É, Í, Ó, Ú, Ñ`):

- **0.0s – 5.2s (El atajo deslumbrante vs. la escalera oscura):**
  - Corte arquitectónico vertical 3D de una torre/rascacielos oscuro:
    - **Izquierda (`ATAJO`, neón azul frío):** un **ascensor de cristal moderno con luces azul neón** repleto de siluetas apretadas sube a toda velocidad hacia arriba (`PISO 1 → PISO 10 → PISO 25`), dejando atrás fácilmente al otro carril.
    - **Derecha (`PROCESO`, nuestro stickman Kintsugi):** sube solo, peldaño a peldaño, por una **escalera lateral de piedra oscura** cargando el esfuerzo real (cada escalón que pisa deja un tenue brillo dorado *Kintsugi*).
  - Texto superior limpio (`0–5.0s`): `EL ATAJO SIEMPRE PARECE MÁS RÁPIDO.`

- **5.2s – 7.95s (La falla mecánica — El apagón en `7.75s`):**
  - A mitad de la torre (`PISO 30`), el ascensor azul lleno de gente **tiembla violentamente, suelta chispas eléctricas y frena en seco**.
  - **Exacto en `7.75s`** (respiro del track): **¡`CLANK!` Se apagan las luces del ascensor**, quedando colgado a oscuras con una pequeña luz roja/azul de emergencia parpadeando y las siluetas golpeando el vidrio atrapadas adentro.

- **8.00s – 16.0s (EL DROP en `8.00s` — Paso firme por fuera del cristal):**
  - **Exacto en `8.00s`:** flash dorado + shake → la cámara acompaña a nuestro stickman *Kintsugi* subiendo firme por la escalera justo **a la altura del ascensor varado**.
  - Pasa caminando por fuera del vidrio iluminando toda la escalera en **oro ámbar** al ritmo del bombo (`8.75s`, `9.25s`, `10.0s`): gira brevemente la cabeza hacia el ascensor apagado sin burlarse, y sigue subiendo escalón tras escalón mientras las luces cálidas de sus pisadas ascienden como un faro vertical por la torre!

- **16.0s – 22.0s (Azotea al amanecer — Movimiento continuo sin congelar):**
  - Sale por la puerta de la **azotea más alta** bañada en un **amanecer ámbar inmenso** con polvo dorado en el viento.
  - Plano general 3D con *dolly-out* continuo hasta `22.0s`: se ve arriba al protagonista erguido respirando en libertad sobre la azotea iluminada, y muy abajo en la fachada oscura el pequeño cubo del ascensor azul todavía detenido a mitad del edificio.
  - Texto final en 2 golpes sincronizados al beat (con degradado oscuro suave detrás y márgenes seguros):
    `HASTA QUE SE DETIENE A MITAD DE CAMINO.`
    `TUS PIERNAS NUNCA SE QUEDAN SIN LUZ.`

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, 22s, H.264 `yuv420p`, AAC 192 kbps) y `qc.py` confirmando intro `<= -18 dB`, caída en `7.75s`, drop `>= +10 dB` en `8.00s` y post-drop `-10` a `-12.5 dB`.
2. Extrae hoja de contacto de **12 fotogramas** (`output/preview_s2_e06_es.jpg`) e inspecciónala visualmente confirmando:
   - Contraste nítido entre el ascensor azul colgado a mitad del edificio y la escalera iluminada en oro subiendo a la azotea.
   - Etiquetas pill (`ATAJO`, `PROCESO`) y textos 100% dentro de zona segura con tildes perfectas (`MÁS`).
3. Guarda los scripts en `s2_e06/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
