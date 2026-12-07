Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Continuamos la **TEMPORADA 2** (conceptos 100% originales, calidad de estudio — mismo nivel logrado en `s2_e01` a `s2_e05`).
Vamos a producir **`output/s2_e08_mascara_que_pesa_es.mp4`** (**22 segundos exactos**, 1080x1920, H.264 + AAC) con nuestra identidad de marca (**Noir Ámbar + Kintsugi dorado + contraste Azul Frío + stickman 2D con trazo de tinta a 12 fps sobre entorno 3D a 30 fps**).

### 0. REGLAS TÉCNICAS OBLIGATORIAS DE LA TEMPORADA 2
1. **Clamp obligatorio de textos y etiquetas pill:** ninguna etiqueta ni título puede cortarse ni tocar bordes. Márgenes mínimos estrictos: `left >= 90px`, `right >= 150px` (zona de botones TikTok), `top >= 190px`, `bottom >= 280px`.
2. **Contraste de texto sobre cielos brillantes:** detrás de todo texto blanco/dorado sobre amaneceres o luz intensa, coloca una **banda/degradado oscuro suave** para lectura 100% nítida en celular.
3. **Oclusión 3D real (`depthTest`) y cero clipping:** las máscaras 3D y fragmentos deben respetar profundidad real delante de los personajes sin artefactos ni contraluces marrones; usa **rim-light dorado limpio** en bordes iluminados.
4. **Brillo mínimo en escenas frías (prueba celular al 40%):** usa **rim-light azul hielo nítido** en la galería oscura para que las posturas dobladas bajo el peso se lean perfecto en celular.
5. **Micro-actuación humana (prohibida la pose "palito tieso"):** transmite el peso real en las rodillas dobladas/hombros tensos al inicio, y luego un suspiro de alivio real enderezando la columna con brazos relajados al soltar la máscara.
6. **Validación automática de audio (`qc.py`):** confirma por código que el intro (`0–6.8s`) quede contenido (`<= -18 dB`), que el drop en `7.25s` salte `>= +10 dB` y el post-drop se sostenga entre `-10` y `-12.5 dB`.

### 1. AUDIO EXACTO (CORTE DE 22s + DROP EN 7.25s)
- **Track exacto:** `beats edit/11 - UNDERJUMP (Slowed) - NILXRO.mp3` cortado EXACTAMENTE desde **`58.0s` hasta `80.0s`** (22 segundos).
- **Diseño sonoro tipo EDIT:**
  - **0.0s – 5.2s (Intro contenido):** aplica `lowpass ~650 Hz` y reducción de ganancia para mantener el intro `<= -18 dB` + SFX graves de piedra/porcelana pesada crujiendo y pasos lentos y pesados.
  - **5.2s – 7.15s (Bajón natural `-20.8 dB` en `5.75s`):** respiración agitada, sonido de manos soltando peso y **estallido seco de porcelana/piedra rompiéndose contra el suelo justo en `7.25s`**.
  - **7.25s – 22.0s (DROP EXACTO en `65.25s` del MP3):** abre el filtro al 100%, pegada firme en `-11` / `-12 LUFS`, con *beat-sync* en los pasos ligeros y polvo dorado elevándose.

### 2. HISTORIA 100% ORIGINAL ENTENDIBLE EN 1 SEGUNDO SIN LEER (ESPAÑOL)
Concepto: **"LA MÁSCARA QUE PESA" (`APARENTAR` vs. `SER REAL`)**. Usa fuente limpia con tildes perfectas (`Á, É, Í, Ó, Ú, Ñ`):

- **0.0s – 5.2s (El engaño de frente → La verdad de perfil):**
  - **0.0s – 2.2s (Plano frontal en azul frío):** en un pasillo elegante oscuro, una fila de siluetas sostiene delante de su rostro **enormes máscaras blancas lisas con una sonrisa perfecta y falsa**. De frente todo parece impecable.
  - **2.2s – 5.2s (Giro de cámara 3D a perfil lateral — Revelación física):** al girar la cámara 90°, se ve la verdad sin leer una palabra: **las máscaras son gigantescas losas de piedra/porcelana que pesan toneladas** y tienen a todos los personajes **doblados por la mitad, temblando de dolor** mientras caminan fingiendo estar bien!
  - Nuestro stickman *Kintsugi* también intenta cargar una de esas máscaras sonrientes pesadas; sus piernas tiemblan al límite.
  - Texto superior limpio (`0–5.0s`): `FINGIR QUE ESTÁS BIEN PESA MÁS QUE CAER.`

- **5.2s – 7.20s (El límite — Decisión):**
  - Plano cercano de perfil: el protagonista casi toca el suelo bajo el peso de la máscara blanca sonriente; mira la falsa sonrisa fría de la losa, sus **grietas doradas Kintsugi** se encienden en su pecho… y abre ambas manos dejándola caer!

- **7.25s – 15.0s (EL DROP en `7.25s` — Se rompe la máscara y nace la ligereza):**
  - **Exacto en `7.25s`:** flash dorado + shake → **la máscara falsa golpea el suelo 3D y estalla en decenas de pedazos blancos**!
  - **7.8s – 15.0s (*beat-sync*):** sin ese peso encima, nuestro stickman **endereza por completo la espalda, respira profundo y da un paso ágil hacia adelante**. Sus grietas doradas *Kintsugi* quedan expuestas al aire libre — y lejos de verse "roto", **brillan en oro ámbar iluminando todo el pasillo oscuro**!

- **15.0s – 22.0s (Contraste brutal + Movimiento continuo):**
  - La cámara 3D retrocede suavemente mientras él camina ligero, erguido y sereno hacia una **salida bañada en amanecer ámbar** (brazos relajados, paso natural continuo hasta `22.0s`), dejando atrás a la fila de siluetas azules que siguen dobladas sufriendo bajo sus máscaras perfectas. *(Uno de ellos se detiene al verlo pasar y empieza a mirar su propia máscara dudando).*
  - Texto final en 2 golpes sincronizados al beat (con degradado oscuro suave detrás y márgenes seguros):
    `SUELTA LA MÁSCARA.`
    `TUS CICATRICES NO TE HACEN DÉBIL.`

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, 22s, H.264 `yuv420p`, AAC 192 kbps) y `qc.py` confirmando intro `<= -18 dB`, caída en `5.75s`, drop `>= +10 dB` en `7.25s` y post-drop `-10` a `-12.5 dB`.
2. Extrae hoja de contacto de **12 fotogramas** (`output/preview_s2_e08_es.jpg`) e inspecciónala visualmente confirmando:
   - Que el giro de cámara de frente (sonrisas perfectas) a perfil (losas pesadísimas doblándolos) se entiende al instante sin leer.
   - Estallido limpio de la máscara en `7.25s`, tildes perfectas (`ESTÁS`, `MÁS`, `MÁSCARA`, `DÉBIL`) y cero textos cortados.
3. Guarda los scripts en `s2_e08/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
