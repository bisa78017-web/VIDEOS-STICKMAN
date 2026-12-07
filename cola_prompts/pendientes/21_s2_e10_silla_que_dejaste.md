Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Cerramos la **TEMPORADA 2** con nuestro gran **EPISODIO FINAL (`S2E10`)** — el más emotivo y guardable en favoritos de toda la temporada (mismo nivel cinematográfico logrado en `s2_e01` a `s2_e05`).
Vamos a producir **`output/s2_e10_silla_que_dejaste_es.mp4`** (**23 segundos exactos**, 1080x1920, H.264 + AAC) con nuestra identidad de marca (**Noir Ámbar + Kintsugi dorado + contraste Azul Frío + stickman 2D con trazo de tinta a 12 fps sobre entorno 3D a 30 fps**).

### 0. REGLAS TÉCNICAS OBLIGATORIAS DE LA TEMPORADA 2
1. **Clamp obligatorio de textos y etiquetas pill:** ninguna etiqueta ni título puede cortarse ni tocar bordes. Márgenes mínimos estrictos: `left >= 90px`, `right >= 150px` (zona de botones TikTok), `top >= 190px`, `bottom >= 280px`.
2. **Contraste de texto sobre cielos brillantes:** detrás de todo texto blanco/dorado sobre amaneceres o puertas luminosas, coloca una **banda/degradado oscuro suave** para lectura 100% nítida en celular.
3. **Oclusión 3D real (`depthTest`) y postura sentada correcta:** asegúrate de que el personaje sentado en la silla tenga **piernas dobladas claramente hacia adelante sobre el borde del asiento** (sin atravesar ni perderse dentro de la silla) y que al cruzar la puerta luminosa nunca se vuelva marrón en contraluz (usa **rim-light dorado limpio**).
4. **Brillo mínimo en escenas frías (prueba celular al 40%):** usa **rim-light azul hielo suave** en la habitación vieja y en la silla para que todos los gestos se vean nítidos en celular.
5. **Micro-actuación humana (prohibida la pose "palito tieso"):** emoción real en el lenguaje corporal (duda al mirar atrás, agacharse a la altura del otro, mano cariñosa en el hombro, paso sereno al cruzar la puerta).
6. **Validación automática de audio (`qc.py`):** confirma por código que el intro (`0–9.2s`) tenga dinámica íntima contenida (`<= -18 dB` antes del drop), que el drop emocional en `9.50s` salte `>= +10 dB` y el post-drop se sostenga entre `-10` y `-12.5 dB`.

### 1. AUDIO EXACTO (CORTE DE 23s + DROP EMOCIONAL EN 9.50s)
- **Track exacto:** `beats edit/08 - Apathetic - Lxzt.mp3` cortado EXACTAMENTE desde **`0.0s` hasta `23.0s`** (23 segundos).
- **Diseño sonoro tipo EDIT:**
  - **0.0s – 7.5s (Intro nostálgico):** aplica `lowpass ~900 Hz` suave y ganancia contenida (`<= -18 dB`) para intimidad emocional + SFX muy tenues de habitación silenciosa y madera de silla crujiendo.
  - **7.75s – 9.35s (Bajón emocional natural `-17.6 dB`):** silencio íntimo donde nuestro protagonista se agacha y apoya la mano en el hombro de su versión antigua (latido calmo y cálido).
  - **9.50s – 23.0s (DROP EMOCIONAL EXACTO en `9.50s` del MP3):** abre el filtro al 100%, mezcla cálida y envolvente en `-11` / `-12 LUFS`, con *beat-sync* suave en las partículas doradas elevándose.

### 2. HISTORIA FINAL DE TEMPORADA 100% ORIGINAL ENTENDIBLE SIN LEER (ESPAÑOL)
Concepto: **"LA SILLA QUE DEJASTE ATRÁS"** (Despedirte con gratitud de quien eras para poder crecer). Usa fuente limpia con tildes perfectas (`Á, É, Í, Ó, Ú, Ñ`):

- **0.0s – 5.2s (El cuarto pequeño y la culpa de avanzar):**
  - Habitación 3D pequeña y nostálgica bañada en **azul-gris frío**. En una esquina hay una **silla vieja** donde está sentada una versión más encorvada, cansada y gris de nuestro propio personaje (etiqueta pill discreta: `TU YO DE ANTES` — piernas dobladas claramente hacia adelante sobre la silla).
  - Al otro extremo del cuarto hay una **gran puerta entreabierta de la que entra luz cálida ámbar**.
  - Nuestro stickman *Kintsugi* (`HOY`) intenta caminar hacia la puerta luminosa, pero **su versión antigua le sostiene suavemente de la manga/mano con miedo a quedarse sola**, haciendo que se detenga mirando atrás con culpa.
  - Texto superior limpio (`0–5.0s`): `CRECER TAMBIÉN ES DESPEDIRTE DE QUIEN ERAS.`

- **5.2s – 9.45s (Gratitud, no rechazo — El momento del respiro en `8.0–9.3s`):**
  - En vez de soltarse bruscamente o empujarlo, nuestro stickman *Kintsugi* da un paso de regreso hacia la silla (`5.5s–7.5s`).
  - Plano medio cercano muy emotivo (`7.5s–9.45s`, justo en el bajón `-17.6 dB` del track): **se agacha hasta quedar a su altura, apoya suavemente su mano dorada sobre el hombro de `TU YO DE ANTES` e inclina la cabeza en un gesto claro de gratitud y abrazo calmo** (como diciendo "gracias por haber resistido hasta aquí").

- **9.50s – 16.5s (EL DROP EMOCIONAL en `9.50s` — Paz y transformación Kintsugi):**
  - **Exacto en `9.50s`:** flash cálido suave → `TU YO DE ANTES` levanta la cabeza sereno, suelta la manga en paz y **se transforma suavemente en una brisa de partículas doradas luminosas que fluyen hacia el pecho del protagonista**, completando e iluminando todas sus **grietas doradas Kintsugi**!
  - La silla vieja queda vacía bañada en una luz suave y respetuosa (ya no oscura ni triste, sino en paz).

- **16.5s – 23.0s (Cierre de Temporada 2 — Cruzar la puerta con movimiento continuo):**
  - Nuestro stickman *Kintsugi* se incorpora erguido (con rim-light dorado limpio, sin oscurecerse), mira una última vez la silla vacía con serenidad y **cruza la puerta abierta hacia un amanecer ámbar inmenso con cielo abierto y polvo dorado en 3D** (*dolly* suave continuo acompañándolo hasta `23.0s`).
  - Texto final en 2 golpes emocionales sincronizados al beat (con degradado oscuro suave detrás y márgenes seguros):
    `GRACIAS POR TRAERME HASTA AQUÍ.`
    `AHORA SIGO YO.`

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, 23s, H.264 `yuv420p`, AAC 192 kbps) y `qc.py` confirmando intro `<= -18 dB`, bajón en `8.0–9.25s`, drop `>= +10 dB` en `9.50s` y post-drop `-10` a `-12.5 dB`.
2. Extrae hoja de contacto de **12 fotogramas** (`output/preview_s2_e10_es.jpg`) e inspecciónala visualmente confirmando:
   - Piernas del personaje sentado en la silla perfectamente dibujadas sin clipping.
   - Que el gesto de agacharse, apoyar la mano en el hombro, la disolución en luz dorada y cruzar la puerta se entienden **100% sin leer**.
   - Tildes perfectas (`TAMBIÉN`, `AQUÍ`) y cero textos cortados.
3. Guarda los scripts en `s2_e10/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
