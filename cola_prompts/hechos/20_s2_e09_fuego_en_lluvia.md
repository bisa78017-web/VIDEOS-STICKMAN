Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Continuamos la **TEMPORADA 2** (conceptos 100% originales, calidad de estudio — mismo nivel logrado en `s2_e01` a `s2_e05`).
Vamos a producir **`output/s2_e09_fuego_en_lluvia_es.mp4`** (**22 segundos exactos**, 1080x1920, H.264 + AAC) con nuestra identidad de marca (**Noir Ámbar + Kintsugi dorado + contraste Azul Frío + stickman 2D con trazo de tinta a 12 fps sobre entorno 3D a 30 fps**).

### 0. REGLAS TÉCNICAS OBLIGATORIAS DE LA TEMPORADA 2
1. **Clamp obligatorio de textos y etiquetas pill:** ninguna etiqueta ni título puede cortarse ni tocar bordes. Márgenes mínimos estrictos: `left >= 90px`, `right >= 150px` (zona de botones TikTok), `top >= 190px`, `bottom >= 280px`.
2. **Contraste de texto sobre cielos brillantes:** detrás de todo texto blanco/dorado sobre el fuego o amanecer intenso, coloca una **banda/degradado oscuro suave** para lectura 100% nítida en celular.
3. **Oclusión 3D real (`depthTest`) y cero clipping:** personajes, hogueras y suelo mojado deben respetar profundidad real sin volverse marrones en contraluz; aplica **rim-light dorado cálido** en bordes iluminados por el fuego.
4. **Brillo mínimo en escenas frías (prueba celular al 40%):** usa **rim-light azul hielo definido** en los personajes y lluvia diagonal visible para que la tormenta nunca sea un fondo negro ilegible.
5. **Micro-actuación humana (prohibida la pose "palito tieso"):** usa postura encorvada protegiendo la brasa con las dos manos en copa, luego levantándose despacio con hombros firmes y codos relajados frente al faro de fuego.
6. **Validación automática de audio (`qc.py`):** confirma por código que el intro (`0–8.0s`) quede contenido (`<= -18 dB`), que el drop en `8.25s` tenga un salto real `>= +10 dB` y el post-drop se sostenga entre `-10` y `-12.5 dB`.

### 1. AUDIO EXACTO (CORTE DE 22s + DROP EN 8.25s)
- **Track exacto:** `beats edit/12 - discipline - HELLBLADE.mp3` cortado EXACTAMENTE desde **`41.0s` hasta `63.0s`** (22 segundos).
- **Diseño sonoro tipo EDIT:**
  - **0.0s – 7.9s (Intro contenido):** aplica `lowpass ~650 Hz` y reducción de ganancia para mantener el intro `<= -18 dB` + SFX realistas de lluvia fuerte, vapor siseante (`PSSSSSH!`) cuando se apagan las hogueras ajenas y crepitar diminuto de una sola brasa.
  - **8.00s – 8.20s (Respiro natural `-17.5 dB` en `49.00s` del MP3):** breve silencio tenso + **soplo/ignición seca de fuego prendiendo (`WHOOSH!`)**.
  - **8.25s – 22.0s (DROP EXACTO en `49.25s` del MP3 — salto +14.3 dB):** abre el filtro al 100%, pegada demoledora en `-11` / `-12 LUFS`, con *beat-sync* en las llamas doradas y chispas ascendentes.

### 2. HISTORIA 100% ORIGINAL ENTENDIBLE EN 1 SEGUNDO SIN LEER (ESPAÑOL)
Concepto: **"EL FUEGO EN LA LLUVIA" (`EUFORIA` vs. `CONSTANCIA`)** — 3 hogueras bajo una tormenta implacable (formato comparativo que engancha desde el segundo 0). Usa fuente limpia con tildes perfectas (`Á, É, Í, Ó, Ú, Ñ`):

- **0.0s – 5.2s (3 fogatas bajo el aguacero):**
  - Valle oscuro 3D con suelo reflectante mojado bajo lluvia intensa **azul fría**. Tres siluetas en paralelo tienen cada una un fuego:
    - **Izquierda (`IMPULSO`, pill azul frío):** avienta un montón de madera de golpe creando una **llamarada gigante y escandalosa** que sube alto (`0–2.5s`)… y en `3.5s` la lluvia la apaga de golpe dejando solo humo gris (`PSSSSSH!`). Se rinde y se sienta tiritando.
    - **Derecha (`EUFORIA`, pill azul frío):** hace otra explosión de chispas llamativas… y en `4.5s` la tormenta la apaga igual, dejándolo a oscuras.
    - **Centro (`CONSTANCIA`, nuestro stickman Kintsugi):** no hace espectáculo; está arrodillado protegiendo con su propio cuerpo y sus manos en copa una **brasa diminuta de oro ámbar** para que la lluvia no la apague.
  - Texto superior limpio (`0–5.0s`): `CUALQUIERA ARDE UN DÍA.`

- **5.2s – 8.20s (El momento crítico — Casi se apaga):**
  - Zoom-in al centro: el aguacero azul frío golpea fuerte su espalda; la pequeña brasa parpadea diminuta casi por morir (`6.5s–7.8s`).
  - Él no se mueve: acerca sus manos con sus **grietas doradas Kintsugi** latiendo suave, respira hondo y sopla suavemente sobre la brasa justo en el respiro de `8.00s`…

- **8.25s – 16.0s (EL DROP en `8.25s` — El faro de fuego Ámbar):**
  - **Exacto en `8.25s`:** ¡`WHOOSH!` flash dorado + impacto → la brasa cuidada sin rendirse **estalla en un PILAR / HOGUERA DE FUEGO ÁMBAR IMPONENTE** que asciende con espirales de chispas doradas en 3D!
  - Al ritmo del bombo (`9.0s–16.0s`), el calor **evapora la lluvia a su alrededor**, seca el suelo en un círculo dorado expansivo e ilumina todo el valle oscuro en tonos ámbar cinematográficos!

- **16.0s – 22.0s (Resolución poderosa — Movimiento continuo sin congelar):**
  - Plano general 3D con *dolly-out* lento hasta `22.0s`: nuestro stickman *Kintsugi* se pone de pie sereno junto a su gran hoguera cálida bajo un cielo que empieza a despejarse en oro; desde la penumbra izquierda y derecha, los otros dos (cuyos fuegos se apagaron) **se acercan en silencio atraídos por el calor y la luz que él sí supo cuidar**.
  - Texto final en 2 golpes sincronizados al beat (con degradado oscuro suave detrás y márgenes seguros):
    `LO DIFÍCIL ES NO APAGARSE EN LA LLUVIA.`
    `PROTEGE TU LLAMA.`

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, 22s, H.264 `yuv420p`, AAC 192 kbps) y `qc.py` confirmando intro `<= -18 dB`, respiro en `8.00s`, drop `>= +10 dB` en `8.25s` y post-drop `-10` a `-12.5 dB`.
2. Extrae hoja de contacto de **12 fotogramas** (`output/preview_s2_e09_es.jpg`) e inspecciónala visualmente confirmando:
   - Contraste clarísimo entre las 2 hogueras apagadas con humo gris y la brasa diminuta que se vuelve faro dorado en `8.25s`.
   - Etiquetas pill (`IMPULSO`, `CONSTANCIA`, `EUFORIA`) dentro de márgenes seguros y tildes perfectas (`DÍA`, `DIFÍCIL`).
3. Guarda los scripts en `s2_e09/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
