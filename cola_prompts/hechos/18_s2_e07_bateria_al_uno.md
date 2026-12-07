Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Continuamos la **TEMPORADA 2** (conceptos 100% originales, calidad de estudio — mismo nivel logrado en `s2_e01` a `s2_e05`).
Vamos a producir **`output/s2_e07_bateria_al_uno_es.mp4`** (**23 segundos exactos**, 1080x1920, H.264 + AAC) con nuestra identidad de marca (**Noir Ámbar + Kintsugi dorado + contraste Azul Frío + stickman 2D con trazo de tinta a 12 fps sobre entorno 3D a 30 fps**).

### 0. REGLAS TÉCNICAS OBLIGATORIAS DE LA TEMPORADA 2
1. **Clamp obligatorio de textos y etiquetas pill:** ninguna etiqueta ni título puede cortarse ni tocar bordes. Márgenes mínimos estrictos: `left >= 90px`, `right >= 150px` (zona de botones TikTok), `top >= 190px`, `bottom >= 280px`.
2. **Contraste de texto sobre cielos brillantes:** detrás de todo texto blanco/dorado sobre amaneceres o luz intensa, coloca una **banda/degradado oscuro suave** para lectura 100% nítida en celular.
3. **Oclusión 3D real (`depthTest`) y cero clipping:** personajes, cables de energía y mobiliario deben respetar profundidad real sin flotar ni volverse marrones en contraluz; aplica **rim-light dorado limpio** en bordes iluminados.
4. **Brillo mínimo en escenas frías (prueba celular al 40%):** usa **rim-light azul hielo definido** en siluetas y cables para que la escena oscura se lea perfecto en celular.
5. **Micro-actuación humana (prohibida la pose "palito tieso"):** usa codos flexionados, postura agotada encorvándose cuando baja la energía y postura serena respirando al recargarse.
6. **Validación automática de audio (`qc.py`):** confirma por código que el intro (`0–8.5s`) quede contenido (`<= -18 dB`), que el drop en `9.00s` tenga un salto real `>= +10 dB` y el post-drop se sostenga entre `-10` y `-12.5 dB`.

### 1. AUDIO EXACTO (CORTE DE 23s + DROP EN 9.00s)
- **Track exacto:** `beats edit/09 - ECLIPSER (Super Slowed) - PINKY SMASH.mp3` cortado EXACTAMENTE desde **`12.0s` hasta `35.0s`** (23 segundos).
- **Diseño sonoro tipo EDIT:**
  - **0.0s – 8.5s (Intro contenido):** aplica `lowpass ~650 Hz` y reducción de ganancia para mantener el intro `<= -18 dB` + SFX electrónicos suaves de drenaje de batería y pitido débil de batería baja al `1%`.
  - **8.50s – 8.95s (Respiro natural `-17.7 dB` en `20.75s` del MP3):** **sonido seco y limpio de desconexión/corte de cables (`SNAP-CLACK!`) justo en `8.75s`**.
  - **9.00s – 23.0s (DROP EXACTO en `21.00s` del MP3 — salto +13.5 dB):** abre el filtro al 100%, mezcla potente en `-11` / `-12 LUFS`, con sonido cálido de recarga energética y *beat-sync* en los pulsos dorados de la batería subiendo al `100%`.

### 2. HISTORIA 100% ORIGINAL ENTENDIBLE EN 1 SEGUNDO SIN LEER (ESPAÑOL)
Concepto: **"LA BATERÍA AL 1%" (`ENTORNO QUE VACÍA` vs. `ENERGÍA PROPIA`)** — metáfora visual ultra-contemporánea y altamente compartible. Usa fuente limpia con tildes perfectas (`Á, É, Í, Ó, Ú, Ñ`):

- **0.0s – 6.0s (El drenaje invisible):**
  - Escenario 3D oscuro en luz **azul-gris fría**. Nuestro stickman *Kintsugi* está en el centro de un grupo de 4 siluetas azules; sobre su espalda/pecho flota un **ícono minimalista luminoso de BATERÍA** (empieza dorada llena al `90%`).
  - **El detalle visual inmediato sin leer:** desde las 4 siluetas del entorno salen **cables/hilos luminosos azul frío conectados a su espalda**, succionando pulsos de energía dorada hacia ellos!
  - Mientras los demás se iluminan en azul brillante, **la batería de nuestro stickman cae rápido (`80% → 45% → 15% → 3%`)** y él se encorva cada vez más cansado y apagado.
  - Texto superior limpio (`0–5.8s`): `NO ESTÁS CANSADO DE VIVIR.`

- **6.0s – 8.95s (Al 1% — El momento de desconectar):**
  - Plano más cercano: su batería parpadea crítica en **`1%`** (rojo-ámbar muy débil), casi cae de rodillas mientras los cables azules siguen jalando de él.
  - Mira hacia atrás los cables conectados a las siluetas indiferentes (`7.2s–8.5s`), sus grietas *Kintsugi* lanzan un último destello dorado… y **exacto en `8.75s`** (respiro del beat) **agarra todos los cables azules y los DESCONECTA / CORTA DE UN TIRÓN (`SNAP!`)**.

- **9.00s – 16.5s (EL DROP en `9.00s` — Silencio propio y recarga al 100%):**
  - **Exacto en `9.00s`:** flash dorado + shake → los cables azules caen apagados al suelo y las siluetas quedan atrás en la penumbra fría.
  - Nuestro stickman camina hacia un espacio abierto bañado en **luz ámbar de amanecer** (`10.0s–16.5s`). Al caminar solo en paz, **sin ningún cable conectado**, su batería empieza a **recargarse sola desde adentro al ritmo del bombo (`15% → 45% → 78% → 100%`)**, encendiendo todas sus grietas *Kintsugi* en oro radiante!

- **16.5s – 23.0s (El detalle humano final — Sin cables, brillo compartido):**
  - Ya al **`100%`** en oro cálido, camina sereno por el horizonte ámbar; otra silueta luminosa cálida se acerca y camina a su lado **SIN ningún cable entre ellos** — ambas baterías brillan al `100%` en paz (*dolly* fluido continuo hasta `23.0s`).
  - Texto final en 2 golpes sincronizados al beat (con degradado oscuro suave detrás y márgenes seguros):
    `ESTÁS CONECTADO A QUIEN TE VACÍA.`
    `CUIDA TU ENTORNO, CUIDA TU ENERGÍA.`

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, 23s, H.264 `yuv420p`, AAC 192 kbps) y `qc.py` confirmando intro `<= -18 dB`, caída en `8.75s`, drop `>= +10 dB` en `9.00s` y post-drop `-10` a `-12.5 dB`.
2. Extrae hoja de contacto de **12 fotogramas** (`output/preview_s2_e07_es.jpg`) e inspecciónala visualmente confirmando:
   - Que el ícono de batería bajando (`90% → 1%`) con cables azules absorbiendo luz y luego recargándose al `100%` en oro se entiende **100% sin leer**.
   - Tildes perfectas (`ESTÁS`, `VACÍA`, `ENERGÍA`) y cero textos cortados o sin contraste.
3. Guarda los scripts en `s2_e07/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
