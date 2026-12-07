Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Iniciamos la **TEMPORADA 3** (nuevas mecánicas virales de telemetría/HUD en vivo + entornos 3D ricos de estudio).
Vamos a producir **`output/s3_e01_precio_de_dudar_es.mp4`** (**22 segundos exactos**, 1080x1920, H.264 + AAC) con nuestra identidad de marca (**Noir Ámbar + Kintsugi dorado + contraste Azul Frío + stickman 2D con trazo de tinta a 12 fps sobre entorno 3D a 30 fps**).

### 0. REGLAS TÉCNICAS OBLIGATORIAS (T2 + `cola_prompts/REGLAS_EXTRA.md` — CERO BUGS VISUALES)
Aplica las 6 reglas de T2 **más** las Reglas 7, 8 y 9 de `cola_prompts/REGLAS_EXTRA.md`:
1. **Clamp obligatorio de textos y etiquetas pill:** márgenes estrictos `left >= 90px`, `right >= 150px`, `top >= 190px`, `bottom >= 280px`.
2. **Contraste de texto:** degradado oscuro suave detrás de todo texto sobre luz brillante o amanecer.
3. **Oclusión 3D real y cero contraluz invertido:** `depthTest` limpio y **rim-light dorado** en bordes iluminados.
4. **Brillo mínimo en escenas frías (celular al 40%):** rim-light azul hielo definido en siluetas y mobiliario.
5. **Micro-actuación humana:** codos curvos, respiración, temblor al dudar y gestos naturales (cero pose palito tieso).
6. **Validación automática de audio (`qc.py`):** intro `<= -18 dB`, salto real `>= +10 dB` en el drop (`7.00s`) y post-drop sostenido entre `-10` y `-12.5 dB`.
7. **Entornos 3D ricos (Regla 7):** cero fondos vacíos. Incluye primer plano, plano medio y fondo lejano detallado (lámpara colgante, ventana con ciudad nocturna/amanecer, escritorio, taza humeante, cables, textura de pared y polvo 3D).
8. **Caminatas estrictamente de perfil o 3/4 (45°–90°) (Regla 8):** NUNCA plano desde atrás alejándose con zancadas laterales.
9. **Cero clipping (Regla 9):** personajes sentados con `pull` hacia cámara para que sillas/escritorios nunca corten piernas ni brazos; pies apoyados en el suelo real; verifica recortes ampliados en momentos de contacto antes del render final.

### 1. AUDIO EXACTO (NUEVO BEAT + DROP EN 7.00s)
- **Track exacto (nuevo en `beats edit/`):** `beats edit/16 - Beat Hang Time (syxxsec).mp3` cortado de **`0.0s` hasta `22.0s`**.
- **Diseño sonoro tipo EDIT (creando contraste fuerte):**
  - **0.0s – 6.5s (Intro muffled):** aplica `lowpass ~600 Hz` y atenúa para dejar el intro en `-20 dB` (`<= -18 dB`) + SFX táctiles de **pitido rápido de monitor ECG de ansiedad** arriba, respiración tensa y un solo paso/clic limpio abajo.
  - **6.55s – 6.95s (Respiro seco):** corta la música brevemente (`-35 dB`) con un solo **sonido limpio de línea ECG calmándose (`BEEP...`)** + puerta abriéndose abajo.
  - **7.00s – 22.0s (DROP EXACTO en `7.00s`):** abre el filtro al 100%, sube a `-11` / `-12 LUFS` (salto real `>= +10 dB`), con *beat-sync* sutil en el pulso de la gráfica ECG central y la luz ámbar.

### 2. HISTORIA 100% ORIGINAL ENTENDIBLE SIN LEER — SPLIT-SCREEN + GRÁFICA ECG EN VIVO (ESPAÑOL)
Concepto: **"EL PRECIO DE DUDAR" (`SOBREPENSAR` vs. `ACTUAR`)** — inspirado en la mecánica viral de gráfica ECG en vivo, elevado a estética Noir Ámbar + 3D rico. Usa fuente limpia con tildes perfectas (`Á, É, Í, Ó, Ú, Ñ`):

Divide el lienzo 1080x1920 en dos paneles horizontales (50/50) separados por una **FRANJA CENTRAL TELEMÉTRICA** con **DOS GRÁFICAS ECG EN VIVO (`ESTRÉS`)** corriendo en tiempo real de izquierda a derecha:
- Línea superior (azul-rojo neón): mide el estrés del panel de arriba (`SOBREPENSAR`).
- Línea inferior (oro ámbar): mide el estrés del panel de abajo (`ACTUAR`).

**Sincronía segundo a segundo:**
- **0.0s – 3.5s (La misma decisión difícil — Un botón/puerta frente a ambos):**
  - En ambos paneles (habitación 3D rica con escritorio, lámpara, ventana con ciudad al fondo y reloj digital corriendo `00:00 → 00:22`), ambos stickman están de perfil frente a una **gran puerta iluminada / botón de inicio (`EMPEZAR`)**.
  - **Arriba (`SOBREPENSAR`, azul frío):** estira la mano hacia el picaporte/botón y **la retira asustado** una y otra vez; su línea ECG superior empieza a dar **picos altos y nerviosos**.
  - **Abajo (`ACTUAR`, Kintsugi):** respira hondo, sus grietas doradas se encienden… y **en el segundo `2.5s` abre la puerta / presiona el botón de golpe** → su ECG da **UN SOLO PICO FUERTE** y enseguida empieza a estabilizarse!
  - Texto superior limpio (`0–4.5s`): `LA MISMA DECISIÓN.`

- **3.5s – 6.95s (El contraste inmediato en la gráfica ECG):**
  - **Arriba (`SOBREPENSAR`):** sigue paralizado frente a la puerta cerrada mirando su mano temblar, sudando gotitas frías, dando vueltas de perfil en el cuarto mientras el reloj corre (`00:08 → 00:14`) y **su línea ECG superior no deja de disparar picos frenéticos rojos/azules**!
  - **Abajo (`ACTUAR`):** cruza el umbral (de perfil, Regla 8!) hacia una terraza/estudio cálido bañado en luz ámbar; **su línea ECG inferior baja a una onda dorada suave, plana y tranquila**.

- **7.00s – 16.5s (EL DROP en `7.00s` — Paz ganada vs. Parálisis eterna):**
  - **Exacto en `7.00s`:** flash dorado en el panel inferior → **abajo** nuestro stickman *Kintsugi* ya está sentado tranquilo en su terraza al amanecer ámbar (piernas adelantadas con `pull`, cero clipping!) disfrutando de una **taza de café humeante** con ciudad iluminada al fondo mientras el sol sube. Su línea ECG inferior es **pura calma dorada plana**.
  - **Arriba**, mientras tanto (`7.0s–16.5s`), el reloj acelera (`01:00 → 03:00 → 06:00`), la habitación se vuelve más tensa y el personaje de `SOBREPENSAR` sigue **exactamente frente a la misma puerta cerrada sin haberla tocado**, con su línea ECG saturada de picos frenéticos de extremo a extremo!

- **16.5s – 22.0s (Cierre con movimiento continuo — Sin congelar):**
  - *Dolly* lento continuo en ambos paneles hasta `22.0s`: arriba sigue temblando con el ECG en alerta roja; abajo sonríe sereno mirando el horizonte dorado con su ECG en línea dorada serena.
  - Texto final en 2 golpes centrados sobre la franja divisoria (con degradado oscuro suave y márgenes seguros):
    `ACTUAR DUELE UN SEGUNDO.`
    `DUDAR TE CONSUME TODA LA VIDA.`

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, 22s, H.264 `yuv420p`, AAC 192 kbps) y `qc.py` confirmando intro `<= -18 dB`, salto `>= +10 dB` en `7.00s` y post-drop `-10` a `-12.5 dB`.
2. Revisa recortes ampliados en contacto de silla/taza/puerta (Regla 9: cero clipping) y extrae hoja de contacto de **12 fotogramas** (`output/preview_s3_e01_es.jpg`) verificando:
   - Gráficas ECG súper legibles en celular (picos frenéticos arriba vs. 1 pico + calma dorada abajo).
   - Entornos 3D detallados (ventanas, muebles, lámparas, ciudad) y caminatas estrictamente de perfil.
   - Tildes perfectas (`DECISIÓN`) y zonas seguras respetadas.
3. Guarda los scripts en `s3_e01/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
