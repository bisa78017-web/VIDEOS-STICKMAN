Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Continuamos la **TEMPORADA 2** (conceptos 100% originales, calidad de estudio).
Vamos a producir **`output/s2_e03_espejo_que_deforma_es.mp4`** (**22 segundos exactos**, 1080x1920, H.264 + AAC) con nuestra identidad de marca (**Noir Ámbar + Kintsugi dorado + contraste Azul Frío + stickman 2D con trazo de tinta a 12 fps sobre entorno 3D a 30 fps**).

### 0. REGLAS TÉCNICAS OBLIGATORIAS DE LA TEMPORADA 2 (CERO BUGS DE T1)
1. **Clamp obligatorio de textos y etiquetas:** ninguna etiqueta flotante ni título puede cortarse ni tocar bordes. Márgenes mínimos estrictos: `left >= 90px`, `right >= 150px` (zona de botones TikTok), `top >= 190px`, `bottom >= 280px`.
2. **Contraste de texto sobre cielos brillantes:** detrás de todo texto blanco/dorado sobre luz intensa o amanecer, coloca un **degradado oscuro suave** para lectura 100% nítida en celular.
3. **Oclusión 3D real (`depthTest`) y cero contraluz invertido:** el personaje nunca flota encima de objetos ni se vuelve marrón oscuro frente a luces brillantes; aplica siempre un **rim-light dorado limpio** en bordes cuando entra a la luz.
4. **Brillo mínimo en escenas frías (prueba celular al 40%):** usa un **rim-light azul hielo nítido** en bordes del stickman y del marco del espejo para que todo se vea clarísimo sin subir brillo.
5. **Micro-actuación humana (prohibida la pose "palito tieso"):** usa codos flexionados, respiración en hombros, temblor sutil al dudar y giro natural de cabeza.
6. **Validación automática de audio:** confirma por código que el intro (`0–7.2s`) quede íntimo/contenido (`<= -18 dB`), que el drop en `7.5s–8.0s` tenga un salto real `>= +10 dB` y el post-drop se sostenga entre `-10` y `-12.5 dB`.

### 1. AUDIO EXACTO (DINÁMICA EMOCIONAL DE +22 dB + MICRO-RESPIRO EN 13.5s)
- **Track exacto:** `beats edit/01 - Mockingbird (Slowed Edit) [Ref 1].mp3` cortado EXACTAMENTE desde **`0.0s` hasta `22.0s`** (22 segundos).
- **Diseño sonoro tipo EDIT (respetando la curva natural sin aplastarla):**
  - **0.0s – 7.2s (Intro íntimo):** ganancia uniforme suave (+3 dB al track entero para que el drop quede en `-11` / `-12 LUFS` sin aplastar el contraste de `+22 dB`) + SFX suaves de latido calmo y cristal vibrando.
  - **7.5s (GOLPE DE IMPACTO):** **sonido nítido y visceral de espejo gigante estallando en mil cristales** clavado justo cuando entra la explosión emocional del track (`7.5s–8.0s`).
  - **13.5s (Micro-respiro natural `-20.6 dB` → vuelve fuerte en `14.0s`):** corte exacto a la revelación de la sombra gigante en la sala luminosa.

### 2. HISTORIA 100% ORIGINAL ENTENDIBLE EN 1 SEGUNDO SIN LEER (ESPAÑOL)
Concepto: **"EL ESPEJO QUE MIENTE"** (Síndrome del impostor / Autocrítica — el video más guardable en favoritos de la Temporada 2). Usa fuente limpia con tildes perfectas (`Á, É, Í, Ó, Ú, Ñ`):

- **0.0s – 5.2s (El reflejo mentiroso):**
  - Sala oscura 3D bañada en **azul-gris frío**. Nuestro stickman *Kintsugi* está de pie frente a un **espejo monolítico gigante** que ocupa todo el fondo frente a él.
  - **El detalle visual brutal que se entiende sin texto:** aunque nuestro stickman tiene tamaño normal, **su reflejo dentro del espejo se ve DIMINUTO (la mitad de su tamaño), encorvado, agrietado y gris/roto**!
  - El stickman estira la mano hacia el cristal dudando; el reflejo diminuto se encoge todavía más con miedo.
  - Texto superior limpio (`0–5.0s`): `LA MENTE SIEMPRE TE HACE VER MÁS PEQUEÑO.`

- **5.2s – 7.45s (La decisión — Encendido Kintsugi):**
  - Plano más cercano de perfil: el protagonista baja la mirada un segundo, luego observa sus propias manos reales… sus **grietas doradas Kintsugi** se encienden en oro vivo desde el pecho hasta el puño.
  - Cierra el puño derecho y toma impulso hacia el espejo mentiroso (`6.8s–7.45s`).

- **7.5s – 13.5s (EL DROP EMOCIONAL en `7.5s–8.0s` — Estallido del espejo y revelación):**
  - **Exacto en `7.5s`:** flash dorado + impacto → **golpea el espejo gigante y TODO el cristal estalla en cientos de fragmentos 3D cayendo en cámara lenta** reflejando chispas doradas!
  - **El giro visual que nadie espera (`9.0s–13.5s`):** detrás del espejo roto **NO había una pared oscura** — el espejo era solo un falso muro que bloqueaba una **catedral/horizonte abierto gigante bañado en luz ámbar cálida** con rayos volumétricos de sol entrando de frente!
  - Nuestro stickman da un paso firme **cruzando el marco vacío** sobre los cristales rotos que ahora brillan en el suelo.

- **13.5s – 22.0s (Micro-respiro en `13.5s` → La sombra verdadera — Movimiento continuo):**
  - **Exacto en `13.5s–14.0s`:** la cámara 3D gira por detrás de él en plano cinematográfico ascendente mientras avanza hacia la luz ámbar.
  - Al recibir la luz de frente, **se proyecta detrás de él sobre el suelo una SOMBRA GIGANTE, IMPONENTE Y DORADA** (el opuesto total del reflejo diminuto del espejo del segundo 0!).
  - Mantiene movimiento continuo caminando sereno hacia el horizonte (codos relajados, respiración natural, *dolly* constante hasta `22.0s`).
  - Texto final en 2 golpes sincronizados al beat (`14.5s` y `17.5s`, con degradado oscuro suave detrás y márgenes seguros):
    `NO ERAS PEQUEÑO.`
    `SOLO MIRABAS EN EL ESPEJO EQUIVOCADO.`

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, 22s, H.264 `yuv420p`, AAC 192 kbps) e imprime la curva RMS confirmando el salto de `+22 dB` en `7.5s–8.0s` y el micro-respiro en `13.5s`.
2. Extrae una hoja de contacto de **12 fotogramas** (`output/preview_s2_e03_es.jpg`) e inspecciónala visualmente confirmando **cero bugs de T1**:
   - Contraste inmediato entre stickman real vs. reflejo diminuto dentro del espejo en `0–5s`.
   - Fragmentos del espejo cayendo en 3D + paso a sala ámbar en `7.5–13.5s` y sombra gigante clara en `14–22s`.
   - Tildes perfectas (`MÁS`, `PEQUEÑO`) y cero textos cortados o sin contraste.
3. Guarda los scripts en `s2_e03/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
