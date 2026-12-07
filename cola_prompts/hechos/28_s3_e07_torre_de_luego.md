Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Continuamos la **TEMPORADA 3** (nuevas mecánicas virales + entornos 3D ricos de estudio).
Vamos a producir **`output/s3_e07_torre_de_luego_es.mp4`** (**22 segundos exactos**, 1080x1920, H.264 + AAC) con nuestra identidad de marca (**Noir Ámbar + Kintsugi dorado + contraste Azul Frío + stickman 2D con trazo de tinta a 12 fps sobre entorno 3D a 30 fps**).

### 0. REGLAS TÉCNICAS OBLIGATORIAS (T2 + `cola_prompts/REGLAS_EXTRA.md` — CERO BUGS VISUALES)
Aplica las 6 reglas de T2 **más** las Reglas 7, 8 y 9 de `cola_prompts/REGLAS_EXTRA.md`:
1. **Clamp obligatorio de textos, contadores y pills:** márgenes estrictos `left >= 90px`, `right >= 150px`, `top >= 190px`, `bottom >= 280px`.
2. **Contraste de texto:** degradado oscuro suave detrás de todo texto y HUD sobre luces brillantes o amaneceres.
3. **Oclusión 3D real (`depthTest`) y cero contraluz invertido:** platos, mesa, fregadero, teléfono y fragmentos rotos respetan profundidad real; aplica **rim-light dorado limpio** en bordes iluminados.
4. **Brillo mínimo en escenas frías (celular al 40%):** rim-light azul hielo claro en la cocina izquierda para que todo el desorden creciente sea nítido en celular.
5. **Micro-actuación humana:** gesto relajado mirando el celular tirando la tarea al montón izquierdo vs. postura ágil ordenando a diario a la derecha (cero pose palito tieso).
6. **Validación automática de audio (`qc.py`):** intro `<= -18 dB` (`0–7.2s`), caída natural en `7.00s` (`-22.3 dB`), salto masivo `>= +10 dB` en `7.75s–8.00s` (`+17 dB`) y post-drop sostenido entre `-10` y `-12.5 dB`.
7. **Entornos 3D ricos (Regla 7):** dos cocinas/estudios paralelos en split-screen vertical (izquierda vs. derecha) con alacenas, ventana con cielo pasando días (`DÍA 1 → DÍA 10`), fregadero/mesa 3D, lámpara cálida arriba y partículas.
8. **Caminatas estrictamente de perfil o 3/4 (45°–90°) (Regla 8):** NUNCA desde atrás alejándose con zancadas laterales.
9. **Cero clipping (Regla 9):** platos apilados físicamente con colisión/contacto real uno encima de otro sin atravesarse ni flotar en el aire; revisa recortes ampliados en momentos de contacto y derrumbe antes del render final.

### 1. AUDIO EXACTO (NUEVO TRAMO DE LOST ASTRONAUT + DROP `+17 dB` EN `7.75s–8.00s`)
- **Track exacto:** `beats edit/07 - LOST ASTRONAUT (Slowed) - PINKY SMASH.mp3` cortado EXACTAMENTE desde **`59.00s` hasta `81.00s`** (22 segundos — tramo nuevo distinto al de `100s–122s`).
- **Diseño sonoro tipo EDIT:**
  - **0.0s – 6.6s (Intro muffled):** aplica `lowpass ~650 Hz` y atenúa suavemente para dejar el intro en `-19` a `-21 dB` (`<= -18 dB`) + SFX rítmicos de platos/objetos apilándose con peso creciente y notificación fría cada vez que mira el celular.
  - **6.75s – 7.45s (Bajón natural `-22.3 dB` en `66.00s` del MP3):** la torre gigante empieza a tambalear con crujido tenso de porcelana.
  - **7.75s – 22.0s (DROP EXACTO en `66.75s–67.00s` del MP3 — salto +17.0 dB):** abre el filtro al 100%, pegada en `-11` / `-12 LUFS` clavando un **estallido brutal de porcelana rompiéndose (`CRASH!`) en `7.75s`** cuando la torre colapsa a la izquierda, con *beat-sync* en el resplandor cálido de la derecha!

### 2. HISTORIA 100% ORIGINAL ENTENDIBLE SIN LEER — SPLIT-SCREEN VERTICAL + CONTADOR `DÍA 1 → DÍA 10` (ESPAÑOL)
Concepto: **"LA TORRE DE LUEGO" (`DESPUÉS` vs. `AHORA`)** — inspirado en la mecánica viral de `1.1M` de `@smarterchoicevs`, elevado a estética Noir Ámbar + Kintsugi en 3D rico. Usa fuente limpia con tildes perfectas (`Á, É, Í, Ó, Ú, Ñ`):

Divide el lienzo 1080x1920 verticalmente (izquierda vs. derecha) con una fina línea luminosa vertical y un **HUD superior limpio de días corriendo: `DÍA 1` → `DÍA 10`**:
- **Izquierda (`DESPUÉS`, azul frío)**
- **Derecha (`AHORA`, nuestro stickman Kintsugi)**

**Sincronía segundo a segundo:**
- **0.0s – 6.6s (`DÍA 1 → DÍA 9` — Acumulación visual obvia):**
  - **`DÍA 1` (`0–1.8s`):** ambos terminan una tarea/comida. El de la derecha (`AHORA`) tarda 2 pasos en limpiar/guardar su único plato al instante (`2 MIN`); el de la izquierda (`DESPUÉS`) lo deja sobre la mesa y saca su **celular azul brillante**.
  - **`DÍA 3 → DÍA 6` (`1.8s–4.5s`):** el contador avanza rápido al ritmo de la escena mientras la ventana muestra pasar días/noches. A la derecha todo sigue **impecable y ordenado** con luz ámbar creciendo. A la izquierda, cada día suma platos/cajas sin lavar formando una **torre inestable cada vez más alta** junto al personaje distraído con el teléfono.
  - **`DÍA 8 → DÍA 9` (`4.5s–6.6s`):** la torre izquierda ya supera su propia cabeza y empieza a inclinarse peligrosamente!
  - Texto superior limpio (`0–4.5s`): `UN "LUEGO" NO PESA HOY.`

- **6.6s – 7.70s (`DÍA 10` — El último plato en el bajón del beat):**
  - El de la izquierda pone **un solo plato más** en la cima de la torre altísima… la pila oscila hacia los lados en cámara tensa (`6.8s–7.7s`).

- **7.75s – 15.5s (EL DROP `+17 dB` en `7.75s` — El derrumbe vs. La calma):**
  - **Exacto en `7.75s`:** ¡`CRASH!` shake de impacto → **toda la montaña de platos y cajas de la izquierda se desploma estrellándose y rompiéndose en pedazos sobre el suelo azul frío**, sepultando la mesa entera bajo el caos!
  - **Derecha (`8.5s–15.5s`, en *beat-sync*):** corte/foco hacia el lado derecho bañado en **amanecer ámbar cálido**: nuestro stickman *Kintsugi* tarda literalmente 2 segundos en dejar su último plato limpio (`LISTO`), respira tranquilo y se sienta en paz con su **taza cálida humeante** (piernas adelantadas con `pull`, cero clipping!) mirando la ventana dorada.

- **15.5s – 22.0s (Contraste final con movimiento continuo — Sin congelar):**
  - *Dolly-out* lento continuo en ambos paneles hasta `22.0s`: izquierda rodeada de montañas de fragmentos rotos y oscuridad fría con el personaje abrumado agarrándose la cabeza (`0 GANA`); derecha serena, limpia y radiante en oro ámbar.
  - Texto final en 2 golpes centrados (con degradado oscuro suave detrás y márgenes seguros):
    `DOS MINUTOS HOY`
    `EVITAN UNA MONTAÑA MAÑANA.`

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, 22s, H.264 `yuv420p`, AAC 192 kbps) y `qc.py` confirmando intro `<= -18 dB`, bajón en `7.00s`, drop `>= +10 dB` en `7.75s–8.00s` y post-drop `-10` a `-12.5 dB`.
2. Revisa recortes ampliados en contacto de platos apilados, silla y suelo (Regla 9: cero clipping) y extrae hoja de contacto de **12 fotogramas** (`output/preview_s3_e07_es.jpg`) verificando:
   - Progresión clarísima de la torre `DÍA 1 → DÍA 10` y derrumbe contundente en `7.75s`.
   - Etiquetas `DESPUÉS` / `AHORA` y contador `DÍA` 100% dentro de zona segura con tildes perfectas.
3. Guarda los scripts en `s3_e07/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
