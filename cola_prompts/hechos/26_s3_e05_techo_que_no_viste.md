Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Cerramos este bloque de la **TEMPORADA 3** con nuestro episodio más cinematográfico y conmovedor (**`S3E05`** — corte arquitectónico en 2 niveles inspirado en la mecánica viral de 4M en español).
Vamos a producir **`output/s3_e05_techo_que_no_viste_es.mp4`** (**23.9 segundos exactos**, 1080x1920, H.264 + AAC) con nuestra identidad de marca (**Noir Ámbar + Kintsugi dorado + contraste Azul Frío + stickman 2D con trazo de tinta a 12 fps sobre entorno 3D a 30 fps**).

### 0. REGLAS TÉCNICAS OBLIGATORIAS (T2 + `cola_prompts/REGLAS_EXTRA.md` — CERO BUGS VISUALES)
Aplica las 6 reglas de T2 **más** las Reglas 7, 8 y 9 de `cola_prompts/REGLAS_EXTRA.md`:
1. **Clamp obligatorio de textos y etiquetas pill:** márgenes estrictos `left >= 90px`, `right >= 150px`, `top >= 190px`, `bottom >= 280px`.
2. **Contraste de texto:** degradado oscuro suave detrás de todo texto sobre amaneceres o luz intensa.
3. **Oclusión 3D real y cero contraluz invertido:** `depthTest` limpio en vigas, escaleras, rocas y personajes; **rim-light dorado** en bordes iluminados.
4. **Brillo mínimo en escenas frías (celular al 40%):** rim-light azul hielo claro en el nivel superior tormentoso para que las rocas y el esfuerzo silencioso se vean nítidos en celular.
5. **Micro-actuación humana:** esfuerzo tenso sosteniendo la viga arriba, paso decidido subiendo la escalera y abrazo/apoyo hombro con hombro genuino al final (cero pose palito tieso).
6. **Validación automática de audio (`qc.py`):** respeta intacto el contraste natural de `+18 dB` del beat (intro `<= -18 dB`, caída a silencio en `8.5–9.8s`, drop explosivo en `10.0s` sosteniendo `-11` a `-12.5 dB` y micro-respiro en `17.0s`).
7. **Entornos 3D ricos (Regla 7):** corte transversal 3D de 2 niveles con texturas de roca/tierra, escalera metálica vertical con peldaños reales, escritorio cálido con lámpara abajo, cielo tormentoso con nubes y rocas pesadas arriba.
8. **Caminatas estrictamente de perfil o 3/4 (45°–90°) (Regla 8):** NUNCA desde atrás alejándose con zancadas laterales.
9. **Cero clipping (Regla 9):** manos apoyadas exactamente en la viga/peldaños, rocas apoyadas unas contra otras sin atravesarse, pies firmes sobre la superficie; verifica recortes ampliados en momentos de contacto antes del render final.

### 1. AUDIO EXACTO (EL BEAT VIRAL FAVORITO DE `02 - 5.0M` YA EN `beats edit/`)
- **Track exacto (nuevo en `beats edit/`):** `beats edit/13 - Beat Be Different (drleonkessel 5.0M).mp3` completo de **`0.0s` hasta `23.9s`** (23.9 segundos).
- **Respetar su dinámica natural (NO aplastar con compresor):**
  - **0.0s – 8.0s:** intro melancólico/tenso (`-30 dB` nativo; aplica ganancia uniforme `+4.5 dB` a todo el track para que el drop quede en `-12 LUFS` sin perder el salto de `+18 dB`) + SFX suaves de rocas retumbando arriba y lluvia fría.
  - **8.0s – 9.9s (Silencio tenso nativo):** sonido seco de **peldaños metálicos subiendo** y respiración sorprendida cuando el de abajo asoma la cabeza arriba.
  - **10.0s (DROP NATURAL DE +18 dB):** explosión emocional en oro ámbar al poner su hombro junto al protector para levantar juntos la carga!
  - **17.0s (Micro-respiro natural `-20.6 dB` → vuelve fuerte en `17.5s`):** corte exacto al amanecer limpio sobre el techo ya despejado.

### 2. HISTORIA 100% ORIGINAL ENTENDIBLE SIN LEER — CORTE TRANSVERSAL EN 2 NIVELES (ESPAÑOL)
Concepto: **"EL TECHO QUE NO VISTE"** (Gratitud hacia quien te sostuvo en silencio — universal: padres, familia, mentores o pareja, sin clichés). Usa fuente limpia con tildes perfectas (`Á, É, Í, Ó, Ú, Ñ`):

- **0.0s – 6.0s (El secreto en 2 niveles simultáneos):**
  - Corte arquitectónico 3D vertical en **2 niveles unidos por una escalera lateral**:
    - **Nivel inferior (refugio tibio y tranquilo):** un stickman joven trabaja y construye tranquilo en su escritorio iluminado con una lámpara cálida, sin notar ningún peligro.
    - **Nivel superior (azotea/techo bajo tormenta azul fría):** **OTRA SILUETA** (algo más desgastada, con **grietas Kintsugi profundas**) sostiene con ambos brazos y una gran viga un **montón de rocas gigantes oscuras** (con pequeñas marcas sutiles de peso: grietas en la losa) impidiendo que caigan y aplasten el techo del de abajo!
  - Texto superior limpio (`0–5.8s`): `NUNCA VISTE LO QUE DETUVIERON POR TI.`

- **6.0s – 9.95s (El límite arriba + El descubrimiento en el silencio de `8.5–9.8s`):**
  - Arriba, cae una roca más y el protector tiembla casi doblando las rodillas; un hilo de polvo dorado cae por una grieta del techo sobre el escritorio del de abajo (`6.5s`).
  - El de abajo levanta la vista extrañado, sube rápido por la escalera lateral (`7.5s–9.2s`) y justo en el silencio de **`9.0s–9.9s`** asoma al nivel superior y **por fin VE con sus propios ojos al protector agotado sosteniendo el techo por él**!

- **10.0s – 17.0s (EL DROP DE +18 dB en `10.0s` — Hombro con hombro):**
  - **Exacto en `10.0s`:** flash dorado + impacto → el joven corre de perfil hacia el protector, **coloca sus dos manos y su hombro junto a él bajo la viga** — al tocarse, las grietas *Kintsugi* de ambos se encienden al unísono en **oro ámbar radiante**!
  - Juntos, en *beat-sync* (`11.5s–16.5s`), empujan hacia arriba con toda su fuerza y **quiebran y despejan las rocas oscuras en una lluvia de partículas doradas**, abriendo el cielo tormentoso!

- **17.0s – 23.9s (Micro-respiro en `17.0s` → Gratitud al amanecer con movimiento continuo):**
  - **Exacto en `17.0s`:** el cielo se despeja por completo en un **amanecer ámbar cálido gigante** sobre la terraza ahora libre y limpia.
  - El joven gira hacia el protector, **le apoya ambas manos en los hombros / se funden en un abrazo cálido y sereno**, y luego ambos miran juntos el horizonte de perfil (respiración natural, *dolly-out* continuo hasta `23.9s`).
  - Texto final en 2 golpes sincronizados al beat (`17.5s` y `20.2s`, con degradado oscuro suave y márgenes seguros):
    `CUANDO LLEGUES ARRIBA,`
    `NO OLVIDES QUIÉN SOSTUVO EL TECHO.`

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, ~23.9s, H.264 `yuv420p`, AAC 192 kbps) y `qc.py` confirmando que se conservó íntegro el salto de `+18 dB` en `10.0s` y el micro-respiro en `17.0s`.
2. Revisa recortes ampliados en contacto de viga/rocas/escalera/manos (Regla 9: cero clipping) y extrae hoja de contacto de **12 fotogramas** (`output/preview_s3_e05_es.jpg`) verificando:
   - Que el corte en 2 niveles (calma abajo vs. esfuerzo oculto arriba) se entiende en **1 segundo sin leer**.
   - Tildes perfectas (`QUIÉN`) y zonas seguras respetadas.
3. Guarda los scripts en `s3_e05/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
