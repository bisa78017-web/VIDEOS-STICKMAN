Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Continuamos la **TEMPORADA 3** (concepto psicológico original de límites + medidor de peso en vivo + entorno 3D rico).
Vamos a producir **`output/s3_e09_mochila_ajena_es.mp4`** (**22 segundos exactos**, 1080x1920, H.264 + AAC) con nuestra identidad de marca (**Noir Ámbar + Kintsugi dorado + contraste Azul Frío + stickman 2D con trazo de tinta a 12 fps sobre entorno 3D a 30 fps**).

### 0. REGLAS TÉCNICAS OBLIGATORIAS (T2 + `cola_prompts/REGLAS_EXTRA.md` — CERO BUGS VISUALES)
Aplica las 6 reglas de T2 **más** las Reglas 7, 8 y 9 de `cola_prompts/REGLAS_EXTRA.md`:
1. **Clamp obligatorio de textos, medidor y etiquetas:** márgenes estrictos `left >= 90px`, `right >= 150px`, `top >= 190px`, `bottom >= 280px`.
2. **Contraste de texto:** degradado oscuro suave detrás de todo texto y del medidor `CARGA` sobre luces o amaneceres.
3. **Oclusión 3D real (`depthTest`) y cero contraluz invertido:** mochila, piedras azules, barandilla del puente y personaje respetan profundidad real; aplica **rim-light dorado limpio** en bordes iluminados.
4. **Brillo mínimo en escenas frías (celular al 40%):** rim-light azul hielo definido en el puente de piedra, neblina del cañón y bloques de carga.
5. **Micro-actuación humana:** columna erguida al inicio (`10 KG`) → espalda curvándose gradualmente (`40 KG → 80 KG → 120 KG`) hasta temblar de rodillas → alivio físico inmediato al soltar las cargas.
6. **Validación automática de audio (`qc.py`):** intro `<= -18 dB` (`0–6.2s`), caída natural en `6.25s` (`-20.3 dB`), salto `>= +10 dB` en `7.25s–8.25s` y post-drop sostenido entre `-10` y `-12.5 dB`.
7. **Entornos 3D ricos (Regla 7):** puente antiguo de piedra sobre un cañón/abismo con neblina en capas, faroles de puente, montañas al fondo, barandillas de piedra, piedras sueltas y polvo flotante.
8. **Caminatas estrictamente de perfil o 3/4 (45°–90°) (Regla 8):** todo el recorrido por el puente se ve de perfil lateral; prohibido alejarse de espaldas.
9. **Cero clipping (Regla 9):** piedras entrando limpiamente a la mochila y luego cayendo por fuera hacia el abismo sin atravesar piernas ni suelo del puente; revisa recortes ampliados en momentos de contacto.

### 1. AUDIO EXACTO (TRAMO INICIO DE UNDERJUMP + DROP EN `7.25s–8.25s`)
- **Track exacto:** `beats edit/11 - UNDERJUMP (Slowed) - NILXRO.mp3` cortado EXACTAMENTE desde **`0.00s` hasta `22.00s`** (22 segundos — tramo distinto al de `58s–80s`).
- **Diseño sonoro tipo EDIT:**
  - **0.0s – 6.0s (Intro muffled):** aplica `lowpass ~650 Hz` y atenúa suavemente para dejar el intro en `-19` a `-21 dB` (`<= -18 dB`) + SFX graves de **tres golpes pesados (`THUD!`)** cada vez que alguien le mete una piedra en la mochila (`1.8s`, `3.5s`, `5.0s`) y crujido de rodillas.
  - **6.00s – 7.15s (Bajón natural `-20.3 dB` en `6.25s`):** respiración agotada y **clic metálico seco de hebillas soltándose (`SNAP!`) en `7.0s`**.
  - **7.25s – 22.0s (DROP en `7.25s` subiendo a `-5.8 dB` en `8.25s`):** abre el filtro al 100%, mezcla en `-11` / `-12 LUFS`, con *beat-sync* cuando suelta las piedras ajenas al abismo y el puente entero se ilumina en oro ámbar!

### 2. HISTORIA 100% ORIGINAL ENTENDIBLE SIN LEER — MEDIDOR DE PESO EN VIVO (`10 KG → 120 KG → 10 KG`)
Concepto: **"LA MOCHILA AJENA" (`COMPLACER` vs. `LÍMITES`)**. Usa fuente limpia con tildes perfectas (`Á, É, Í, Ó, Ú, Ñ`):

**HUD superior limpio (dentro de zona segura): barra y número `CARGA: 10 KG`** que sube en rojo/azul según recibe peso ajeno, y cae limpio a oro `10 KG` al poner límites!

**Sincronía segundo a segundo:**
- **0.0s – 5.8s (Cargando lo que no es tuyo — `10 KG → 120 KG`):**
  - Vista de perfil en un largo puente de piedra 3D entre neblina azul fría. Nuestro stickman *Kintsugi* empieza caminando ágil cargando su propia mochila pequeña (`CARGA: 10 KG`).
  - En el camino se cruza con 3 siluetas azul frío que caminan ligeras y con una falsa sonrisa le meten **pesados bloques azul frío** en su mochila y siguen felices sin peso:
    - `1.8s`: bloque **`SUS PROBLEMAS`** → espalda se inclina (`CARGA: 45 KG`).
    - `3.5s`: bloque **`SU CULPA`** → paso lento y rodillas dobladas (`CARGA: 85 KG`).
    - `5.0s`: bloque **`SUS EXCUSAS`** → casi aplastado contra la piedra (`CARGA: 120 KG`)!
  - Texto superior limpio (`0–4.8s`): `DECIR "SÍ" A TODOS TIENE UN PRECIO.`

- **5.8s – 7.20s (Al borde del quiebre — `120 KG` en el bajón de `6.25s`):**
  - Plano cercano de perfil a mitad del puente: tiembla apoyando una mano en la rodilla mientras los otros se alejan riendo ligeros adelante.
  - Mira hacia atrás su mochila reventando; sus **grietas doradas Kintsugi** se encienden en pecho y manos… y **suelta las correas laterales (`SNAP!` en `7.0s`)**.

- **7.25s – 15.0s (EL DROP en `7.25s–8.25s` — Soltar el peso ajeno):**
  - **Exacto en `7.25s–8.25s`:** flash dorado + shake → saca y **deja caer por el borde del puente los 3 bloques azules (`SUS PROBLEMAS`, `SU CULPA`, `SUS EXCUSAS`)**, que se hunden en la neblina del cañón mientras el HUD cae en destello dorado: **`120 KG → 10 KG`**!
  - Se queda únicamente con su mochila pequeña original. Endereza la espalda por completo con sus vetas *Kintsugi* ardiendo en oro y la neblina azul se abre en un **amanecer ámbar cálido** bañando el puente!

- **15.0s – 22.0s (Cierre ligero con movimiento continuo — Sin congelar):**
  - Camina de perfil ágil, erguido y sereno hacia el final del puente iluminado en oro (codos relajados, paso vivo, *dolly* continuo hasta `22.0s`) mientras detrás queda el aire limpio y libre.
  - Texto final en 2 golpes sincronizados al beat (con degradado oscuro suave detrás y márgenes seguros):
    `NO TE ROMPAS LA ESPALDA`
    `CARGANDO MOCHILAS QUE NO SON TUYAS.`

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, 22s, H.264 `yuv420p`, AAC 192 kbps) y `qc.py` confirmando intro `<= -18 dB`, bajón en `6.25s`, salto `>= +10 dB` en `7.25s–8.25s` y post-drop `-10` a `-12.5 dB`.
2. Revisa recortes ampliados en contacto de mochila, bloques y puente (Regla 9: cero clipping) y extrae hoja de contacto de **12 fotogramas** (`output/preview_s3_e09_es.jpg`) verificando:
   - Que la progresión física de la postura (`erguido → doblado al suelo → erguido`) y el HUD `10 KG → 120 KG → 10 KG` se entienden **100% sin leer**.
   - Tildes perfectas (`SÍ`).
3. Guarda los scripts en `s3_e09/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
