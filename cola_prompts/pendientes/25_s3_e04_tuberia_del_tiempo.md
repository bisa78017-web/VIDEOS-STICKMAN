Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Continuamos la **TEMPORADA 3** (nuevas mecánicas industriales 3D + entornos ricos de estudio).
Vamos a producir **`output/s3_e04_tuberia_del_tiempo_es.mp4`** (**22 segundos exactos**, 1080x1920, H.264 + AAC) con nuestra identidad de marca (**Noir Ámbar + Kintsugi dorado + contraste Azul Frío + stickman 2D con trazo de tinta a 12 fps sobre entorno 3D a 30 fps**).

### 0. REGLAS TÉCNICAS OBLIGATORIAS (T2 + `cola_prompts/REGLAS_EXTRA.md` — CERO BUGS VISUALES)
Aplica las 6 reglas de T2 **más** las Reglas 7, 8 y 9 de `cola_prompts/REGLAS_EXTRA.md`:
1. **Clamp obligatorio de textos y etiquetas pill:** márgenes estrictos `left >= 90px`, `right >= 150px`, `top >= 190px`, `bottom >= 280px`.
2. **Contraste de texto:** degradado oscuro suave detrás de todo texto sobre luz brillante o amanecer.
3. **Oclusión 3D real y cero contraluz invertido:** `depthTest` limpio entre tuberías, válvulas, engranajes y stickman; **rim-light dorado** en bordes iluminados.
4. **Brillo mínimo en escenas frías (celular al 40%):** rim-light azul hielo definido en la maquinaria industrial para que todo se distinga perfecto en celular.
5. **Micro-actuación humana:** esfuerzo real jalando la palanca (espalda inclinada, rodillas flexionadas), gesto firme girando la válvula y calma erguida al final (cero pose palito tieso).
6. **Validación automática de audio (`qc.py`):** intro `<= -18 dB`, salto real `>= +10 dB` en el drop (`8.00s`) y post-drop sostenido entre `-10` y `-12.5 dB`.
7. **Entornos 3D ricos (Regla 7):** nave industrial 3D detallada con primer plano, plano medio y fondo (vigas metálicas, ventanales altos, tuberías con uniones y válvulas, manómetros, vapor, suelo reflectante y partículas).
8. **Caminatas estrictamente de perfil o 3/4 (45°–90°) (Regla 8):** NUNCA desde atrás alejándose con zancadas laterales.
9. **Cero clipping (Regla 9):** manos sujetando exactamente la palanca/válvula y pies apoyados en el piso metálico real; esferas de energía viajando estrictamente por dentro del tubo transparente; revisa recortes ampliados en momentos de contacto.

### 1. AUDIO EXACTO (NUEVO BEAT INDUSTRIAL + DROP EN 8.00s)
- **Track exacto (nuevo en `beats edit/`):** `beats edit/19 - Beat System Pipes (omnisong).mp3` cortado EXACTAMENTE desde **`0.0s` hasta `22.0s`** (22 segundos).
- **Diseño sonoro tipo EDIT:**
  - **0.0s – 7.4s (Intro muffled mecánico):** aplica `lowpass ~600 Hz` y atenúa para dejar el intro en `-20 dB` (`<= -18 dB`) + SFX metálicos rítmicos de palanca bombeando (`CLANK-HISS`), monedas cayendo lejos y vapor industrial.
  - **7.5s – 7.95s (Silencio mecánico):** corte seco (`-35 dB`) con un **giro metálico contundente de válvula / tubería encajando (`KRANK-CLACK!`) en `7.75s`**.
  - **8.00s – 22.0s (DROP EXACTO en `8.00s`):** abre el filtro al 100%, sube a `-11` / `-12 LUFS` (salto real `>= +10 dB`), con sonido cálido de motor propio encendiéndose y *beat-sync* en los pulsos de luz dorada corriendo por su nueva tubería.

### 2. HISTORIA 100% ORIGINAL ENTENDIBLE SIN LEER — MÁQUINA DE TUBERÍAS 3D (ESPAÑOL)
Concepto: **"LA TUBERÍA DEL TIEMPO" (De bombear el sistema ajeno a construir el tuyo)** — inspirado en la metáfora industrial de `@ninetymornings`, elevado a cine 3D Noir Ámbar sin caras caricaturescas. Usa fuente limpia con tildes perfectas (`Á, É, Í, Ó, Ú, Ñ`):

- **0.0s – 5.2s (El desgaste invisible — Tú bombeas, otro acumula):**
  - Gran nave industrial 3D en luz **azul-gris fría** con vigas y ventanales altos.
  - A la izquierda, nuestro stickman *Kintsugi* bombea agotado una gran palanca metálica (`TU TIEMPO`). Con cada bombeo, **esferas brillantes de energía dorada suben por una tubería de cristal superior**, atraviesan toda la sala y **caen en una bóveda gigante ajena** a la derecha (que crece en una montaña fría), mientras a nuestro stickman solo le cae una **pequeña gota/moneda diminuta** al suelo!
  - Texto superior limpio (`0–5.0s`): `SI NO CONSTRUYES TU PROPIO SISTEMA...`

- **5.2s – 7.95s (El momento de despertar — Girar la válvula):**
  - Agotado, se detiene un segundo y levanta la vista siguiendo el recorrido de la tubería transparente que se lleva toda su energía dorada lejos de él.
  - Mira un espacio vacío cercano donde hay un **pequeño motor/semilla mecánica propia apagada** (`TU SISTEMA`) con una válvula de desvío cerrada.
  - Sus **grietas doradas Kintsugi** se encienden en oro vivo; camina de perfil hacia la unión principal de la tubería y **en `7.75s` gira con fuerza la gran válvula de desvío (`KRANK-CLACK!`)**!

- **8.00s – 16.5s (EL DROP en `8.00s` — La energía cambia de dirección y enciende tu motor):**
  - **Exacto en `8.00s`:** flash dorado + shake → **las esferas de luz dorada se desvían al instante hacia la nueva tubería conectada a SU PROPIO MOTOR**!
  - Al ritmo del bombo (`8.5s–16.5s`), su máquina propia cobra vida: **engranajes dorados 3D comienzan a girar solos**, multiplicando la luz dorada en un circuito cerrado brillante que inunda toda la nave de **calor ámbar** — ahora la máquina sigue generando energía **incluso cuando él suelta la palanca y da un paso atrás libre**!

- **16.5s – 22.0s (Cierre épico con movimiento continuo — Sin congelar):**
  - Plano general 3D con *dolly-out* lento hasta `22.0s`: a la derecha, la tubería vieja quedó apagada y gris; a la izquierda/centro, **su sistema propio dorado gira imparable** iluminando los ventanales con amanecer ámbar mientras nuestro stickman camina libre de perfil observando su creación en paz.
  - Texto final en 2 golpes sincronizados al beat (con degradado oscuro suave detrás y márgenes seguros):
    `PASARÁS LA VIDA LLENANDO EL DE OTRO.`
    `CONSTRUYE TU PROPIA TUBERÍA.`

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, 22s, H.264 `yuv420p`, AAC 192 kbps) y `qc.py` confirmando intro `<= -18 dB`, golpe mecánico en `7.75s`, salto `>= +10 dB` en `8.00s` y post-drop `-10` a `-12.5 dB`.
2. Revisa recortes ampliados en manos/palanca/válvula y esferas dentro del tubo (Regla 9: cero clipping) y extrae hoja de contacto de **12 fotogramas** (`output/preview_s3_e04_es.jpg`) verificando:
   - Que el recorrido de la energía dorada por la tubería y su desvío hacia el motor propio se entienden **100% sin leer**.
   - Entorno industrial 3D rico (vigas, ventanas, válvulas, engranajes) y tildes perfectas (`PASARÁS`, `TUBERÍA`).
3. Guarda los scripts en `s3_e04/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
