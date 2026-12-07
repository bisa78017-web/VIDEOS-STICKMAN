Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Cerramos el bloque inicial de la **TEMPORADA 2** (conceptos 100% originales, calidad de estudio).
Vamos a producir **`output/s2_e05_primer_domino_es.mp4`** (**22 segundos exactos**, 1080x1920, H.264 + AAC) con nuestra identidad de marca (**Noir Ámbar + Kintsugi dorado + contraste Azul Frío + stickman 2D con trazo de tinta a 12 fps sobre entorno 3D a 30 fps**).

### 0. REGLAS TÉCNICAS OBLIGATORIAS DE LA TEMPORADA 2 (CERO BUGS DE T1)
1. **Clamp obligatorio de textos y etiquetas:** ninguna etiqueta flotante ni título puede cortarse ni tocar bordes. Márgenes mínimos estrictos: `left >= 90px`, `right >= 150px` (zona de botones TikTok), `top >= 190px`, `bottom >= 280px`.
2. **Contraste de texto sobre cielos brillantes:** detrás de todo texto blanco/dorado sobre luz intensa o amanecer, coloca un **degradado oscuro suave** para lectura 100% nítida en celular.
3. **Oclusión 3D real (`depthTest`) y cero contraluz invertido:** personajes y piezas de dominó 3D deben respetar profundidad real sin superposiciones raras ni siluetas marrones en contraluz; aplica **rim-light dorado limpio** en bordes.
4. **Brillo mínimo en escenas frías (prueba celular al 40%):** usa **rim-light azul hielo definido** en el cuarto a las 6:00 AM y en el primer dominó para que se distinga perfecto en celular.
5. **Micro-actuación humana (prohibida la pose "palito tieso"):** usa codos flexionados, movimiento natural del dedo empujando la primera ficha y postura serena respirando al final.
6. **Validación automática de audio:** confirma por código que el intro (`0–5.5s`) quede contenido (`<= -18 dB`), que se respete el silencio nativo en `5.75s–6.00s` y que el drop nuclear en `6.25s` supere `+10 dB` reales sosteniendo `-10` a `-12.5 dB`.

### 1. AUDIO EXACTO (SILENCIO NATIVO `-44.3 dB` EN `5.75s` → DROP NUCLEAR DE +41 dB EN `6.25s`)
- **Track exacto:** `beats edit/05 - BEHEMOTH (Slowed & Reverbed) - CHIEF DORO.mp3` cortado EXACTAMENTE desde **`13.0s` hasta `35.0s`** (22 segundos).
- **Diseño sonoro tipo EDIT:**
  - **0.0s – 5.5s (Intro contenido):** aplica `lowpass ~700 Hz` y reducción de ganancia suave para que el intro quede `<= -18 dB` + SFX tenue de alarma suave de las `06:00` apagándose y pasos calmos.
  - **5.75s – 6.20s (SILENCIO NATIVO DE `-44.3 dB` en `18.75s–19.00s` del MP3):** respeta ese silencio absoluto y clava un **`CLIC` seco y cristalino de un dedo empujando un dominó diminuto en `6.05s`**.
  - **6.25s – 22.0s (DROP NUCLEAR en `19.25s` del MP3 — salto de +41 dB!):** abre el filtro al 100%, pegada demoledora en `-11` / `-12 LUFS`, con SFX progresivos cada vez más graves de dominós gigantes cayendo en cascada (`tic → clac → THUM → BOOM!`) clavados en los bombos (`6.25s`, `7.00s`, `8.00s`, `8.75s`, etc.) hasta el derrumbe colosal del muro en `14.5s`.

### 2. HISTORIA 100% ORIGINAL ENTENDIBLE EN 1 SEGUNDO SIN LEER (ESPAÑOL)
Concepto: **"EL PRIMER DOMINÓ"** (Efecto compuesto / El poder de un hábito de 5 minutos — física real: cada ficha derriba una 1.5× más grande hasta tumbar un muro colosal). Usa fuente limpia con tildes perfectas (`Á, É, Í, Ó, Ú, Ñ`):

- **0.0s – 4.5s (La escala imposible — El muro colosal vs. la ficha diminuta):**
  - Escenario 3D monumental en penumbra azul fría. Muy a lo lejos se levanta un **MURO COLOSAL oscuro de 20 metros** que bloquea toda la luz del amanecer.
  - Delante de nuestro stickman *Kintsugi* hay una **fila ascendente de fichas de dominó 3D**: la primera a sus pies es **diminuta (tamaño de su mano, marcada `DÍA 1`)**, la siguiente un poco más grande, luego del tamaño de su torso, luego más alta que una casa… hasta llegar al muro gigante del fondo.
  - Un espectador gris atrás señala la ficha diminuta y se burla negando con la cabeza ("¿eso va a tumbar ese muro?").
  - Texto superior limpio (`0–4.3s`): `UN PASO PEQUEÑO PARECE INÚTIL.`

- **4.5s – 6.20s (Primer plano + El `CLIC` en el silencio absoluto de `5.75s–6.05s`):**
  - Zoom-in cinematográfico a la **ficha diminuta `DÍA 1`** iluminada con rim-light azul hielo.
  - Nuestro stickman *Kintsugi* se agacha tranquilo, sus grietas doradas se encienden suavemente hasta la punta del dedo…
  - **Exacto en `6.05s`** (en el silencio `-44.3 dB` del beat): **empuja con un solo dedo la ficha diminuta (`CLIC!`)**.

- **6.25s – 15.0s (EL DROP NUCLEAR en `6.25s` — Reacción en cadena 3D en beat-sync):**
  - **Exacto en `6.25s`:** flash dorado → la ficha diminuta golpea a la 2.ª, y al caer **las vetas Kintsugi doradas recorren cada dominó** encendiendo la fila entera en oro ámbar!
  - La cámara 3D hace un **travelling acelerado épico acompañando la ola de dominós cada vez más gigantescos** cayendo al ritmo exacto del bombo:
    - `7.0s` (`DÍA 7`): ficha altura de rodilla cae con chispas doradas.
    - `8.75s` (`DÍA 30`): ficha del tamaño de una persona cae con temblor de cámara.
    - `11.0s` (`DÍA 100`): monolito de 6 metros cae iluminando todo el piso en oro.
    - `13.0s` (`AÑO 1`): coloso de 15 metros inclinándose hacia el muro gigante…
  - **Exacto en `14.5s`:** **¡IMPACTO COLOSAL!** El último dominó dorado golpea el muro oscuro de 20 metros y **lo derrumba en pedazos luminosos**, dejando entrar un **amanecer ámbar cegador y polvo dorado 3D** por toda la pantalla!

- **15.0s – 22.0s (Cierre épico con movimiento continuo — Sin congelar):**
  - La cámara vuelve en plano amplio cinematográfico sobre el corredor de dominós dorados caídos que ahora forman una **alfombra/camino iluminado hacia el horizonte abierto**.
  - Nuestro stickman *Kintsugi* avanza sereno sobre el camino abierto hacia el sol (respiración natural, paso continuo y *dolly* lento hasta `22.0s`).
  - Texto final en 2 golpes sincronizados al beat (con degradado oscuro suave detrás y márgenes seguros):
    `NO SUBESTIMES EL PRIMER DOMINÓ.`
    `UN DÍA DERROTA AL MURO ENTERO.`

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, 22s, H.264 `yuv420p`, AAC 192 kbps) e imprime la curva RMS confirmando intro `<= -18 dB`, silencio exacto en `5.75s–6.00s` y drop masivo en `6.25s`.
2. Extrae una hoja de contacto de **12 fotogramas** (`output/preview_s2_e05_es.jpg`) e inspecciónala visualmente confirmando **cero bugs de T1**:
   - Escala progresiva obvia entre la ficha diminuta (`DÍA 1`), las fichas gigantes y el muro colosal.
   - Oclusión 3D limpia en todas las fichas cayendo y texto 100% legible sobre el amanecer final.
   - Tildes perfectas (`PEQUEÑO`, `INÚTIL`, `DÍA`, `DOMINÓ`).
3. Guarda los scripts en `s2_e05/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
