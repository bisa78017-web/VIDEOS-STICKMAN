Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Continuamos la **TEMPORADA 3** (nuevas mecánicas virales + entornos 3D ricos de estudio).
Vamos a producir **`output/s3_e02_monstruo_tres_am_es.mp4`** (**22 segundos exactos**, 1080x1920, H.264 + AAC) con nuestra identidad de marca (**Noir Ámbar + Kintsugi dorado + contraste Azul Frío + stickman 2D con trazo de tinta a 12 fps sobre entorno 3D a 30 fps**).

### 0. REGLAS TÉCNICAS OBLIGATORIAS (T2 + `cola_prompts/REGLAS_EXTRA.md` — CERO BUGS VISUALES)
Aplica las 6 reglas de T2 **más** las Reglas 7, 8 y 9 de `cola_prompts/REGLAS_EXTRA.md`:
1. **Clamp obligatorio de textos y etiquetas pill:** márgenes estrictos `left >= 90px`, `right >= 150px`, `top >= 190px`, `bottom >= 280px`.
2. **Contraste de texto:** degradado oscuro suave detrás de todo texto sobre luz brillante o amanecer.
3. **Oclusión 3D real y cero contraluz invertido:** `depthTest` limpio y **rim-light dorado** en bordes iluminados.
4. **Brillo mínimo en escenas frías (celular al 40%):** rim-light azul hielo definido en cama, mesita, reloj y personaje para que la habitación nocturna se lea perfecta sin subir brillo.
5. **Micro-actuación humana:** temblor bajo la sábana, giro de cabeza, brazos naturales al resolver la sombra y sueño sereno abajo (cero pose palito tieso).
6. **Validación automática de audio (`qc.py`):** intro `<= -18 dB`, salto real `>= +10 dB` en el drop (`8.00s`) y post-drop sostenido entre `-10` y `-12.5 dB`.
7. **Entornos 3D ricos (Regla 7):** dormitorio 3D con capas reales (cama con cabecera y sábana, mesita de noche con reloj digital luminoso, lámpara cálida, ventana con luna y silueta de ciudad al fondo, cuadro en la pared, textura de piso y polvo).
8. **Caminatas estrictamente de perfil o 3/4 (45°–90°) (Regla 8):** NUNCA desde atrás alejándose con zancadas laterales.
9. **Cero clipping (Regla 9):** personaje acostado/levantándose de la cama con `pull` limpio sin atravesar colchón ni mesita; revisa recortes ampliados en momentos de contacto antes del render final.

### 1. AUDIO EXACTO (NUEVO BEAT VIRAL DE 4M + DROP EN 8.00s)
- **Track exacto (nuevo en `beats edit/`):** `beats edit/15 - Beat Mina Oculta (Mondivasional).mp3` cortado de **`15.0s` hasta `37.0s`** (22 segundos).
- **Diseño sonoro tipo EDIT:**
  - **0.0s – 7.5s (Intro muffled tenso):** aplica `lowpass ~600 Hz` y ajusta ganancia para que el intro quede en `-20 dB` (`<= -18 dB`) + SFX de tictac nocturno de reloj digital, respiración inquieta y un golpe grave que crece cada hora arriba.
  - **7.55s – 7.95s (Silencio tenso):** corta brevemente (`-35 dB`) con un **CLIC seco de lámpara encendiéndose** en el panel inferior / estallido grave de monstruo arriba en `7.8s`.
  - **8.00s – 22.0s (DROP EXACTO en `8.00s`):** abre el filtro al 100%, sube ganancia limpia a `-11` / `-12 LUFS` (salto real `>= +10 dB`), con *beat-sync* en cada salto de hora del reloj (`01:00`, `02:00`, `03:00`, `04:00`) y en la luz ámbar de paz abajo.

### 2. HISTORIA 100% ORIGINAL ENTENDIBLE SIN LEER — SPLIT-SCREEN + RELOJ DIGITAL EN VIVO (`23:00 → 04:00`)
Concepto: **"EL MONSTRUO DE LAS 3 AM" (`POSPONER` vs. `RESOLVER`)** — inspirado en la mecánica viral de 1.8M del problema diminuto que se vuelve gigante de madrugada, elevado a cine 3D Noir Ámbar. Usa fuente limpia con tildes perfectas (`Á, É, Í, Ó, Ú, Ñ`):

Pantalla dividida horizontal (50/50) con un **RELOJ DIGITAL LUMINOSO EN VIVO** sincronizado en ambos dormitorios (`23:00 → 04:00`):
- **Panel superior (`POSPONER`, azul frío)**
- **Panel inferior (`RESOLVER`, nuestro stickman Kintsugi)**

**Sincronía segundo a segundo:**
- **0.0s – 3.5s (`23:00` — El mismo problema diminuto):**
  - En ambos dormitorios 3D nocturnos aparece exactamente la **misma pequeña sombra oscura del tamaño de una pelota** (un bulto oscuro con dos ojitos fríos diminutos) en la esquina de la habitación.
  - **Arriba (`POSPONER`):** la mira con fastidio, **apaga la lámpara y se tapa hasta la cabeza con la sábana** fingiendo que no existe.
  - **Abajo (`RESOLVER`, Kintsugi):** enciende su **lámpara ámbar**, se levanta de la cama (de perfil, pies apoyados en el piso sin clipping) y camina decidido hacia la sombra diminuta.
  - Texto superior limpio (`0–4.5s`): `EL MISMO PROBLEMA A LAS 11 PM.`

- **3.5s – 7.95s (`23:05 → 00:30` — Resolución inmediata vs. El monstruo empieza a crecer):**
  - **Abajo (`RESOLVER`):** en `4.5s` toca/enfrenta la sombra diminuta con sus manos *Kintsugi* doradas → **en 2 segundos la sombra se deshace en una chispa dorada y desaparece por completo**! A las `23:10` apaga la luz en paz y se acuesta tranquilo con un resplandor cálido en la habitación.
  - **Arriba (`POSPONER`):** el reloj salta a `23:30` → `00:30`. En la oscuridad azul fría, **la sombra diminuta que ignoró crece al triple de su tamaño**, acercándose a la cama con ojos brillantes amenazantes!

- **8.00s – 16.5s (EL DROP en `8.00s` — `01:00 → 04:00`: Pesadilla colosal vs. Sueño en paz):**
  - **Exacto en `8.00s`:** impacto + shake en el panel superior → con cada golpe del beat el reloj salta (`01:00` → `02:00` → `03:00` → `04:00`) y **la sombra ignorada arriba se transforma en un MONSTRUO COLOSAL DE SOMBRA con múltiples brazos y ojos brillantes que llena toda la habitación y envuelve la cama** mientras el personaje tiembla despierto bajo la sábana!
  - **Abajo (`RESOLVER`):** contraste brutal y delicioso: mientras el reloj corre de `01:00` a `04:00` y entra una suave luz de madrugada ámbar por la ventana, **duerme profundamente en paz absoluta** con respiración lenta y polvo dorado flotando en el cuarto.

- **16.5s – 22.0s (Cierre con movimiento continuo — Sin congelar):**
  - Reloj en `04:00`: *dolly* lento continuo hasta `22.0s` comparando arriba (el monstruo gigante ocupando todo el techo sobre el insomnio azul) vs. abajo (cuarto sereno bañándose en los primeros rayos cálidos del amanecer).
  - Texto final en 2 golpes centrados sobre la línea divisoria (con degradado oscuro suave detrás y márgenes seguros):
    `LO QUE IGNORAS DE DÍA`
    `SE VUELVE UN MONSTRUO A LAS 3 AM.`

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, 22s, H.264 `yuv420p`, AAC 192 kbps) y `qc.py` confirmando intro `<= -18 dB`, salto `>= +10 dB` en `8.00s` y post-drop `-10` a `-12.5 dB`.
2. Revisa recortes ampliados en contacto de cama/sábana/piso (Regla 9: cero clipping) y extrae hoja de contacto de **12 fotogramas** (`output/preview_s3_e02_es.jpg`) verificando:
   - Que el reloj digital (`23:00 → 04:00`) se lee clarísimo en celular y la progresión de tamaño del monstruo arriba es espectacular.
   - Tildes perfectas (`DÍA`), entornos 3D detallados y zonas seguras respetadas.
3. Guarda los scripts en `s3_e02/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
