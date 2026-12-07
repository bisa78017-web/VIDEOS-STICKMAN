Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Continuamos la **TEMPORADA 2** (conceptos 100% originales, calidad de estudio).
Vamos a producir **`output/s2_e04_puerta_del_aburrimiento_es.mp4`** (**22 segundos exactos**, 1080x1920, H.264 + AAC) con nuestra identidad de marca (**Noir Ámbar + Kintsugi dorado + contraste Azul Frío + stickman 2D con trazo de tinta a 12 fps sobre entorno 3D a 30 fps**).

### 0. REGLAS TÉCNICAS OBLIGATORIAS DE LA TEMPORADA 2 (CERO BUGS DE T1)
1. **Clamp obligatorio de textos y etiquetas:** ninguna etiqueta flotante ni título puede cortarse ni tocar bordes. Márgenes mínimos estrictos: `left >= 90px`, `right >= 150px` (zona de botones TikTok), `top >= 190px`, `bottom >= 280px`.
2. **Contraste de texto sobre cielos brillantes:** detrás de todo texto blanco/dorado sobre luz intensa, coloca un **degradado oscuro suave** para lectura 100% nítida en celular.
3. **Oclusión 3D real (`depthTest`) y cero contraluz invertido:** personajes y puertas deben respetar oclusión 3D real sin flotar sobre muros ni oscurecerse a marrón frente a focos brillantes; usa **rim-light dorado** en bordes.
4. **Brillo mínimo en escenas frías (prueba celular al 40%):** usa **rim-light azul hielo definido** en puertas, siluetas y paredes para que el cuarto oscuro nunca se vea "negro plano".
5. **Micro-actuación humana (prohibida la pose "palito tieso"):** usa codos flexionados, giro de cabeza observando el espacio y respiración sutil en hombros.
6. **Validación automática de audio:** confirma por código que el intro (`0–7.5s`) quede contenido (`<= -18 dB`), que el drop en `8.0s` salte `>= +10 dB` y el post-drop se sostenga entre `-10` y `-12.5 dB`.

### 1. AUDIO EXACTO (CORTE DE 22s + DROP DE +20 dB EN 8.0s)
- **Track exacto:** `beats edit/07 - LOST ASTRONAUT (Slowed) - PINKY SMASH.mp3` cortado EXACTAMENTE desde **`100.0s` hasta `122.0s`** (22 segundos).
- **Diseño sonoro tipo EDIT:**
  - **0.0s – 6.0s (Intro muffled):** aplica `lowpass ~650 Hz` suave y ganancia contenida (`<= -18 dB`) + SFX de murmullo electrónico/neón en la puerta izquierda y silencio profundo al cruzar la puerta derecha.
  - **6.0s – 7.95s (Silencio real del aburrimiento):** aprovecha la caída natural del track (`106.0s–107.9s`) dejando casi solo un **tictac lento de reloj (3 tics secos)** mientras el protagonista aguanta sentado en silencio sin celular.
  - **8.00s – 22.0s (DROP DE +20 dB en `108.0s` del MP3):** abre el filtro al 100%, pegada limpia en `-11` / `-12 LUFS`, con *beat-sync* en las estructuras doradas que brotan de la mente del protagonista.

### 2. HISTORIA 100% ORIGINAL ENTENDIBLE EN 1 SEGUNDO SIN LEER (ESPAÑOL)
Concepto: **"LA PUERTA DEL ABURRIMIENTO" (`DOPAMINA` vs. `SILENCIO`)** — ataca directo el mayor problema de 2026 (adicción al estímulo rápido). Usa fuente limpia con tildes perfectas (`Á, É, Í, Ó, Ú, Ñ`):

- **0.0s – 4.5s (Las dos puertas — Contraste inmediato):**
  - Gran pasillo 3D frente a **DOS PUERTAS** lado a lado:
    - **Izquierda (`DOPAMINA`):** puerta gigante llamativa con luces **neón azul eléctrico**, destellos, íconos de notificaciones/videos flotando. Cientos de siluetas entran corriendo atropelladamente por ella.
    - **Derecha (`ABURRIMIENTO`):** puerta sencilla gris-carbón sin luces, sin fila, completamente vacía.
  - Nuestro stickman *Kintsugi* observa un segundo la puerta azul llena de gente, niega suavemente con la cabeza y **cruza solo la puerta gris de `ABURRIMIENTO`**.
  - Texto superior limpio (`0–4.3s`): `TODOS HUYEN DEL SILENCIO.`

- **4.5s – 7.95s (La prueba del vacío — 3 segundos aguantando sin estímulos):**
  - Dentro de la puerta derecha: un **cuarto gris minimalista completamente vacío** con una silla y nada más (rim-light frío suave para que se distinga perfecto).
  - El stickman se sienta inquieto (`4.5s–6.5s`), mueve el pie con impaciencia buscando estímulo… **pero NO huye ni saca un celular**.
  - Justo en `6.5s–7.95s` (durante los 3 tics de reloj en el bajón del beat): cierra la postura en calma, apoya las manos en las rodillas y **una primera chispa dorada Kintsugi nace en su mente/pecho**.

- **8.00s – 16.0s (EL DROP DE +20 dB en `8.0s` — Explosión creativa en 3D):**
  - **Exacto en `8.00s`:** flash dorado + shake → **las paredes grises del cuarto aburrido se abren hacia afuera y se disuelven en un UNIVERSO DORADO 3D DE CREATIVIDAD**!
  - Al ritmo del bombo (`8.5s–16.0s`), **líneas geométricas de luz ámbar, engranajes, planos arquitectónicos luminosos y constelaciones doradas brotan alrededor de él** mientras camina maravillado creando estructuras en el aire con sus manos *Kintsugi*!

- **16.0s – 22.0s (Corte revelador a la puerta izquierda + Cierre con movimiento continuo):**
  - Breve corte comparativo (`16.0s–18.5s`) a lo que pasó detrás de la puerta azul de `DOPAMINA`: el pasillo neón **se fue estrechando hasta convertirse en un cubículo diminuto y claustrofóbico** donde todos están encorvados mirando pantallas en bucle.
  - Regreso (`18.5s–22.0s`): nuestro stickman *Kintsugi* caminando libre en medio de su universo ámbar dorado expansivo (*dolly* fluido continuo hasta `22.0s`).
  - Texto final en 2 golpes sincronizados al beat (con degradado oscuro suave detrás y márgenes seguros):
    `DETRÁS DEL ABURRIMIENTO`
    `VIVE TU MEJOR IDEA.`

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, 22s, H.264 `yuv420p`, AAC 192 kbps) e imprime la curva RMS confirmando intro `<= -18 dB`, bajón en `6.5–7.9s` y drop `>= +10 dB` exacto en `8.00s`.
2. Extrae una hoja de contacto de **12 fotogramas** (`output/preview_s2_e04_es.jpg`) e inspecciónala visualmente confirmando **cero bugs de T1**:
   - Etiquetas `DOPAMINA` y `ABURRIMIENTO` nítidas y 100% dentro de márgenes seguros.
   - Contraste claro en el cuarto vacío (`4.5–7.9s`) y explosión espectacular de geometría dorada en `8.0–16s`.
   - Contraste claro del cubículo claustrofóbico azul en `16–18.5s` y tildes perfectas (`DETRÁS`).
3. Guarda los scripts en `s2_e04/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
