Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Continuamos la **TEMPORADA 2** (conceptos 100% originales, calidad de estudio).
Vamos a producir **`output/s2_e02_jaula_de_oro_es.mp4`** (**22 segundos exactos**, 1080x1920, H.264 + AAC) con nuestra identidad de marca (**Noir Ámbar + Kintsugi dorado + contraste Azul Frío + stickman 2D con trazo de tinta a 12 fps sobre entorno 3D a 30 fps**).

### 0. REGLAS TÉCNICAS OBLIGATORIAS DE LA TEMPORADA 2 (CERO BUGS DE T1)
1. **Clamp obligatorio de textos y etiquetas:** ninguna etiqueta flotante ni título puede cortarse ni tocar bordes. Márgenes mínimos estrictos: `left >= 90px`, `right >= 150px` (zona de botones TikTok), `top >= 190px`, `bottom >= 280px`.
2. **Contraste de texto sobre cielos brillantes:** detrás de todo texto blanco/dorado sobre amaneceres o luz intensa, coloca un **degradado oscuro suave** para lectura 100% nítida en celular.
3. **Oclusión 3D real (`depthTest`) y cero contraluz invertido:** los personajes deben respetar la profundidad de los barrotes, puertas y pisos 3D sin "flotar encima" ni volverse marrón oscuro frente a luces brillantes; usa siempre un **rim-light dorado limpio** en bordes.
4. **Brillo mínimo en escenas frías (prueba celular al 40%):** usa un **rim-light azul hielo nítido** en bordes de siluetas y objetos para que nada se pierda en la oscuridad.
5. **Micro-actuación humana (prohibida la pose "palito tieso"):** usa codos flexionados, respiración sutil en hombros y giro natural de cabeza.
6. **Validación automática de audio:** confirma por código que el intro (`0–6.8s`) quede contenido (`<= -18 dB`), que el drop tenga un salto real `>= +10 dB` y el post-drop se sostenga entre `-10` y `-12.5 dB`.

### 1. AUDIO EXACTO (CORTE DE 22s + DROP EN 7.0s)
- **Track exacto:** `beats edit/04 - MESMERIZED (Mega Slowed) - AKINATA.mp3` cortado EXACTAMENTE desde **`80.0s` hasta `102.0s`** (22 segundos).
- **Diseño sonoro tipo EDIT:**
  - **0.0s – 6.7s (Intro tenso):** aprovecha el breakdown natural (`83s–86.8s`) con `lowpass ~700 Hz` suave y ganancia contenida (`<= -18 dB`) + SFX de pasos acelerados corriendo y sonido metálico brillante de un trofeo.
  - **6.7s – 6.95s (Respiro seco):** silencio de tensión + **golpe metálico pesado de barrotes cerrándose de golpe (`CLANG!`) justo en `7.0s`**.
  - **7.0s – 22.0s (DROP REAL en `87.0s` del MP3 — salto +17.3 dB):** abre el filtro al 100%, mezcla potente en `-11` / `-12 LUFS`, con *beat-sync* en el zoom-out 3D y el brillo del amanecer abierto.

### 2. HISTORIA 100% ORIGINAL ENTENDIBLE EN 1 SEGUNDO SIN LEER (ESPAÑOL)
Concepto: **"LA JAULA DE ORO" (`ESTATUS` vs. `LIBERTAD`)** — diseñado para generar debate masivo en comentarios. Usa tipografía limpia con tildes perfectas (`Á, É, Í, Ó, Ú, Ñ`):

- **0.0s – 5.2s (La carrera por el brillo falso):**
  - Escenario 3D monumental en penumbra azul fría. Dos personajes avanzan en paralelo hacia el fondo:
  - **Izquierda (`ESTATUS`, tono azul-metálico brillante):** corre desesperado persiguiendo un **trofeo/corona gigantesco flotante** dentro de un pedestal lujoso en lo alto de unos escalones fríos.
  - **Derecha (`LIBERTAD`, nuestro stickman Kintsugi):** camina a paso sereno por un pasillo sencillo lateral, sin corona ni trofeos, cargando una pequeña llave/chispa dorada en la mano mientras sus grietas *Kintsugi* brillan suavemente.
  - Texto superior limpio (`0–5.0s`): `NO TODO LO QUE BRILLA ES VICTORIA.`

- **5.2s – 6.95s (El momento de alcanzar el trofeo):**
  - Plano cercano al personaje de `ESTATUS`: llega jadeante al pedestal, **salta y abraza el trofeo brillante** con una sonrisa triunfal (`6.0s–6.8s`).
  - Justo al tocarlo, una sombra metálica cae desde arriba rodeando todo el pedestal…

- **7.0s – 14.5s (EL DROP en `7.0s` — ¡`CLANG!` La trampa de la jaula de oro):**
  - **Exacto en `7.0s`:** impacto metálico + shake de cámara → **gruesos barrotes dorados pero fríos caen desde el techo y lo encierran por completo dentro de una JAULA DE ORO perfecta** alrededor del trofeo!
  - Intenta sacudir los barrotes (`8.5s–11.5s`): tiene el trofeo en la mano, pero **no puede salir**; la cámara se aleja mostrando su prisión brillante rodeada de oscuridad fría.
  - **Corte al carril derecho (`11.5s–14.5s`, en *beat-sync*):** nuestro stickman *Kintsugi* llega a una **puerta sencilla de madera/piedra oscura**, gira su mano luminosa y **la puerta se abre de par en par revelando un cielo abierto gigante bañado en amanecer ámbar cálido** con polvo dorado flotando en 3D.

- **14.5s – 22.0s (Contraste brutal con movimiento continuo — Sin congelar):**
  - Plano general 3D que compara ambos destinos a la vez: a la izquierda, `ESTATUS` sentado solo y encerrado dentro de su **jaula dorada brillante** abrazando un trofeo frío; a la derecha, nuestro stickman *Kintsugi* **caminando libre fuera del marco hacia el horizonte ámbar infinito** (codos relajados, paso vivo, *dolly* lento continuo hasta el segundo `22.0`).
  - Texto final en 2 golpes sincronizados al beat (con degradado oscuro suave detrás y márgenes seguros):
    `ALGUNOS PERSIGUEN EL TROFEO.`
    `Y TERMINAN EN UNA JAULA DE ORO.`

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, 22s, H.264 `yuv420p`, AAC 192 kbps) e imprime la curva RMS confirmando: intro `<= -18 dB`, golpe `CLANG!` + salto `>= +10 dB` en `7.0s` y post-drop sostenido entre `-10` y `-12.5 dB`.
2. Extrae una hoja de contacto de **12 fotogramas** (`output/preview_s2_e02_es.jpg`) e inspecciónala visualmente confirmando **cero bugs de T1**:
   - Barrotes de la jaula respetando oclusión 3D real (`depthTest`) delante y detrás del personaje.
   - Etiquetas (`ESTATUS`, `LIBERTAD`) y textos 100% dentro de zona segura con contraste perfecto.
   - Historia 100% entendible sin leer una sola palabra.
3. Guarda los scripts en `s2_e02/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
