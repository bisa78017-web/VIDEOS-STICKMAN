Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Continuamos la **TEMPORADA 3** (nuevas mecánicas virales + cronómetro de resistencia + entornos 3D ricos de estudio).
Vamos a producir **`output/s3_e08_quien_suelta_primero_es.mp4`** (**22 segundos exactos**, 1080x1920, H.264 + AAC) con nuestra identidad de marca (**Noir Ámbar + Kintsugi dorado + contraste Azul Frío + stickman 2D con trazo de tinta a 12 fps sobre entorno 3D a 30 fps**).

### 0. REGLAS TÉCNICAS OBLIGATORIAS (T2 + `cola_prompts/REGLAS_EXTRA.md` — CERO BUGS VISUALES)
Aplica las 6 reglas de T2 **más** las Reglas 7, 8 y 9 de `cola_prompts/REGLAS_EXTRA.md`:
1. **Clamp obligatorio de textos, cronómetro y pills:** márgenes estrictos `left >= 90px`, `right >= 150px`, `top >= 190px`, `bottom >= 280px`. Ninguna etiqueta de los 4 competidores puede chocarse ni salirse por los lados!
2. **Contraste de texto:** degradado oscuro suave detrás de todo texto y del cronómetro cuando llegue el amanecer.
3. **Oclusión 3D real (`depthTest`) y cero contraluz invertido:** las manos deben agarrar realmente la barra metálica por delante/encima sin atravesarla; usa **rim-light dorado limpio** cuando entra el sol.
4. **Brillo mínimo en escenas frías (celular al 40%):** rim-light azul hielo claro en las 4 siluetas, pilares y cables de la arena para que la escena inicial se distinga perfecto en celular.
5. **Micro-actuación humana:** piernas encogidas, temblor en brazos cuando se cansan, respiración controlada del protagonista *Kintsugi* y tirón limpio al subirse encima de la barra (cero pose palito tieso).
6. **Validación automática de audio (`qc.py`):** intro `<= -18 dB` (`0–7.2s`), caída natural en `7.00s` (`-20.3 dB`), salto `>= +10 dB` en el drop (`8.00s–8.25s`) y post-drop sostenido entre `-10` y `-12.5 dB`.
7. **Entornos 3D ricos (Regla 7):** arena vertical monumental sobre un abismo brumoso con 2 torres metálicas laterales, barra horizontal pesada con remaches, focos volumétricos desde arriba, lluvia/viento frío que luego se abre a amanecer ámbar con montañas lejanas y suelo abajo donde caen los que sueltan.
8. **Caminatas y giros estrictamente de perfil o 3/4 (45°–90°) (Regla 8):** sin poses de espaldas alejándose.
9. **Cero clipping (Regla 9):** manos sujetando la barra y pies aterrizando exactamente sobre el piso inferior (al soltar) o sobre la barra/plataforma superior (al subir); revisa recortes ampliados en momentos de contacto.

### 1. AUDIO EXACTO (NUEVO TRAMO DE MESMERIZED + DROP EN `8.00s`)
- **Track exacto:** `beats edit/04 - MESMERIZED (Mega Slowed) - AKINATA.mp3` cortado EXACTAMENTE desde **`111.00s` hasta `133.00s`** (22 segundos — tramo distinto al de T2).
- **Diseño sonoro tipo EDIT:**
  - **0.0s – 6.7s (Intro muffled):** aplica `lowpass ~650 Hz` y atenúa suavemente para mantener el intro en `-19` a `-21 dB` (`<= -18 dB`) + SFX de metal crujiendo, viento frío y golpe sordo cada vez que alguien cae abajo.
  - **6.75s – 7.95s (Bajón natural `-20.3 dB` en `118.00s` del MP3):** respiración intensa mientras `ORGULLO` tiembla al límite y se suelta en `7.2s`.
  - **8.00s – 22.0s (DROP EXACTO en `119.00s` del MP3 — salto +12.4 dB):** abre el filtro al 100%, pegada en `-11` / `-12 LUFS`, con impacto potente cuando el último en pie hace la dominada final y se sube encima de la barra en oro ámbar!

### 2. HISTORIA 100% ORIGINAL ENTENDIBLE SIN LEER — RETO DE BARRA + CRONÓMETRO EN VIVO (`00:00 → 03:00`)
Concepto: **"QUIÉN SUELTA PRIMERO"** — inspirado en el reto viral de barra de `2.7M` (`@animpact.en`) + `17.7M` (`@trapzd.true`), pero con etiquetas nuevas humanas que conectan con cualquiera (sin el cliché gastado `MOTIVATION/EGO`):

**HUD superior limpio (dentro de zona segura): `RESISTENCIA  00:00 → 03:00`**

4 personajes colgados lado a lado en **vista 3/4 limpia** de una gran barra metálica sobre la plataforma inferior (todos dentro del ancho seguro `x: 160px..920px` sin apretarse):
1. `EXCUSAS` (azul frío)
2. `ÁNIMO` (azul frío)
3. `ORGULLO` (azul-gris tenso)
4. `CONSTANCIA` (nuestro stickman **Kintsugi**, el único con vetas doradas tenues)

**Sincronía segundo a segundo:**
- **0.0s – 4.8s (`00:00 → 00:55` — Caen los primeros dos):**
  - En `2.0s` (`00:22`), **`EXCUSAS`** suelta una mano, mira sus palmas y **se deja caer primero** al suelo inferior, donde se sienta cómodo mirando un celular azul.
  - En `3.8s` (`00:48`), entra una ráfaga de lluvia fría → **`ÁNIMO`** tiembla, suelta la barra y **cae también** al piso inferior! Quedan solo 2 arriba.
  - Texto superior limpio (`0–4.5s`): `AL PRINCIPIO TODOS SE SUBEN.`

- **4.8s – 7.95s (`01:00 → 01:45` — El duelo final: `ORGULLO` vs. `CONSTANCIA`):**
  - Zoom medio hacia los 2 que quedan colgando. `ORGULLO` aprieta los dientes con sacudidas violentas y gastando toda su fuerza a tirones desordenados; `CONSTANCIA` (Kintsugi) respira sereno, grietas doradas latiendo constante.
  - En **`7.0s–7.3s`** (en el bajón `-20.3 dB` del beat): a `ORGULLO` se le abren los dedos de agotamiento y **cae al piso inferior junto a los demás**! Solo queda **`CONSTANCIA`**.

- **8.00s – 16.5s (EL DROP en `8.00s` — `02:00 → 03:00` — Dominada hacia la luz Ámbar):**
  - **Exacto en `8.00s`:** flash dorado + shake → sus grietas *Kintsugi* arden en oro vivo y nuestro protagonista **NO se queda solo colgado: hace una dominada poderosa y se sube ENCIMA de la barra** poniéndose de pie sobre ella (`02:15 → 03:00`)!
  - Las nubes azules se abren en un **amanecer ámbar cálido espectacular** con montañas y polvo dorado iluminándolo en lo alto.

- **16.5s – 22.0s (Cierre con perspectiva aérea continua — Sin congelar):**
  - *Dolly-out* lento y continuo hasta `22.0s` mostrando la escala completa: arriba en la barra dorada iluminada por el sol está `CONSTANCIA` de pie (postura relajada, respiración viva); abajo en la sombra azul fría, los 3 que soltaron (`EXCUSAS`, `ÁNIMO`, `ORGULLO`) miran hacia arriba en silencio.
  - Texto final en 2 golpes sincronizados al beat (con degradado oscuro suave detrás y márgenes seguros):
    `CUANDO TODOS SE SUELTAN, EMPIEZA LO REAL.`
    `NO GANA EL MÁS FUERTE. GANA EL QUE NO SE BAJA.`

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, 22s, H.264 `yuv420p`, AAC 192 kbps) y `qc.py` confirmando intro `<= -18 dB`, bajón en `7.00s`, drop `>= +10 dB` en `8.00s–8.25s` y post-drop `-10` a `-12.5 dB`.
2. Revisa recortes ampliados en manos/barra y pies/suelo (Regla 9: cero clipping) y extrae hoja de contacto de **12 fotogramas** (`output/preview_s3_e08_es.jpg`) verificando:
   - Que las 4 etiquetas (`EXCUSAS`, `ÁNIMO`, `ORGULLO`, `CONSTANCIA`) nunca se montan unas encima de otras ni salen de la zona segura.
   - Tildes perfectas (`ÁNIMO`, `MÁS`) y cronómetro nítido.
3. Guarda los scripts en `s3_e08/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
