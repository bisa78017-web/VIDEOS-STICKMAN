Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Cerramos la **TEMPORADA 3** con nuestro gran **EPISODIO FINAL (`S3E10`)** — pieza cinematográfica emocional de estación nocturna y amanecer.
Vamos a producir **`output/s3_e10_ultimo_vagon_es.mp4`** (**22 segundos exactos**, 1080x1920, H.264 + AAC) con nuestra identidad de marca (**Noir Ámbar + Kintsugi dorado + contraste Azul Frío + stickman 2D con trazo de tinta a 12 fps sobre entorno 3D a 30 fps**).

### 0. REGLAS TÉCNICAS OBLIGATORIAS (T2 + `cola_prompts/REGLAS_EXTRA.md` — CERO BUGS VISUALES)
Aplica las 6 reglas de T2 **más** las Reglas 7, 8 y 9 de `cola_prompts/REGLAS_EXTRA.md`:
1. **Clamp obligatorio de textos, letreros y reloj:** márgenes estrictos `left >= 90px`, `right >= 150px`, `top >= 190px`, `bottom >= 280px`. El reloj de la estación usa formato 24h limpio (`23:55`) o `11:55 PM`, nunca mezclado (`23:55 PM`), y los letreros deben leerse de izquierda a derecha sin reflejo invertido.
2. **Contraste de texto:** degradado oscuro suave detrás de todo texto sobre el amanecer del viaducto.
3. **Oclusión 3D real (`depthTest`) y cero contraluz invertido:** el personaje al subir al vagón y sentarse junto a la ventana debe verse limpio detrás del marco/cristal (`pull` o capa interior bien ordenada, sin ser cortado ni oscurecido a marrón).
4. **Brillo mínimo en escenas frías (celular al 40%):** rim-light azul hielo claro en el andén nocturno, bancos, columnas de hierro y baúles pesados.
5. **Micro-actuación humana:** indecisión mirando los baúles pesados, impulso atlético de perfil corriendo al tren y calma mirando por la ventanilla apoyado con naturalidad (cero pose palito tieso).
6. **Validación automática de audio (`qc.py`):** intro contenido (`<= -18 dB` hasta `7.5s`), caída natural en `7.75s` (`-22.5 dB`), salto emocional `>= +10 dB` en `8.00s` (`-8.3 dB`) y post-drop sostenido entre `-10` y `-12.5 dB`.
7. **Entornos 3D ricos (Regla 7):** estación de tren vintage 3D (andén de piedra húmeda reflectante, columnas metálicas con farolas, reloj grande de estación, banco de madera, tren cálido con ventanillas iluminadas en oro, y en la segunda mitad un viaducto elevado sobre valle y montañas al amanecer).
8. **Caminatas y carreras estrictamente de perfil o 3/4 (45°–90°) (Regla 8):** la carrera hacia el vagón y la despedida se ven en plano lateral limpio de perfil.
9. **Cero clipping (Regla 9):** manos en el asa de la maleta/baúles, pies firmes en el andén y en el piso del vagón; revisa recortes ampliados en momentos de contacto.

### 1. AUDIO EXACTO (TRAMO EMOCIONAL DE MOCKINGBIRD + DROP EN `8.00s`)
- **Track exacto:** `beats edit/01 - Mockingbird (Slowed Edit) [Ref 1].mp3` cortado EXACTAMENTE desde **`141.50s` hasta `163.50s`** (22 segundos — tramo distinto al de `0s–22s`).
- **Diseño sonoro tipo EDIT:**
  - **0.0s – 7.4s (Intro nostálgico contenido):** aplica `lowpass ~750 Hz` suave y atenúa ligeramente el intro (`0–7.4s`) para que quede `<= -18 dB` y cree contraste real + SFX ambientales de estación nocturna, tictac de reloj, chiflido/silbato lejano de tren y aviso mecánico de puertas cerrándose.
  - **7.50s – 7.95s (Bajón natural `-22.5 dB` en `149.25s` del MP3):** sonido seco de **cadena/maletas pesadas soltándose al suelo (`THUD!`) en `7.65s`** justo antes de correr.
  - **8.00s – 22.0s (DROP EMOCIONAL EXACTO en `149.50s` del MP3 — de `-22.5 dB` a `-8.3 dB`):** abre el filtro al 100%, mezcla cálida en `-11` / `-12 LUFS`, con rítmica suave de rieles de tren avanzando hacia el amanecer!

### 2. HISTORIA FINAL DE TEMPORADA 100% ORIGINAL ENTENDIBLE SIN LEER (ESPAÑOL)
Concepto: **"EL ÚLTIMO VAGÓN"** (Soltar el miedo para no perder tu momento). Usa fuente limpia con tildes perfectas (`Á, É, Í, Ó, Ú, Ñ`):

- **0.0s – 5.4s (El tren esperando — Anclado por el equipaje del miedo):**
  - Andén nocturno 3D en luz **azul-gris fría** con columnas de hierro, reloj de estación (`23:55`) y suelo húmedo. Junto al andén espera un **tren elegante iluminado desde dentro con luz ámbar cálida** (`PRÓXIMA PARADA: TU FUTURO` o vagón cálido abierto).
  - Nuestro stickman *Kintsugi* quiere subir, pero está atado/sujetando con ambas manos **3 baúles enormes y pesadísimos** sobre el andén (`MIEDO`, `QUÉ DIRÁN`, `PASADO`) más una pequeña maleta personal limpia. Intenta arrastrar los 3 baúles hacia la puerta abierta del tren, pero **apenas se mueven un centímetro**!
  - Texto superior limpio (`0–5.0s`): `NO PUEDES SUBIR CON TODO EL PASADO ENCIMA.`

- **5.4s – 7.95s (Último aviso — Las puertas empiezan a cerrarse):**
  - El reloj marca `23:59`, las luces de la puerta del tren parpadean y **las puertas corredizas empiezan a cerrarse lentamente** (`5.5s–7.4s`).
  - Primer plano dramático (`6.5s–7.9s`): mira la puerta cerrándose, mira los 3 baúles gigantes que lo anclan al suelo frío… sus **grietas doradas Kintsugi** se encienden en oro intenso, **abre las manos soltando los 3 baúles pesados** (`THUD!` en `7.65s`) y toma únicamente su pequeña maleta ligera!

- **8.00s – 14.5s (EL DROP EMOCIONAL en `8.00s` — Salto al tren en marcha):**
  - **Exacto en `8.00s`:** flash cálido + impulso → corre decidido **en plano lateral de perfil** (Regla 8!) dejando atrás los 3 baúles en el andén frío y **sube limpiamente al vagón dorado justo antes de que cierre la puerta**!
  - El tren arranca suavemente dejando atrás la estación azul oscura y los 3 baúles abandonados bajo las farolas frías (`10.5s–14.5s`).

- **14.5s – 22.0s (Cierre épico de Temporada 3 — Viaducto al amanecer con movimiento continuo):**
  - La cámara acompaña por fuera en travelling paralelo de perfil al vagón cálido cruzando un **gran viaducto sobre un valle y montañas bañadas en un amanecer ámbar gigante** con polvo dorado flotando en 3D.
  - A través de la **ventanilla luminosa** se ve a nuestro stickman *Kintsugi* sentado tranquilo y erguido mirando el horizonte dorado en paz (con `pull` limpio, cero clipping), mientras la cámara hace un *dolly-out* cinematográfico continuo hasta `22.0s`.
  - Texto final en 2 golpes sincronizados al beat (con degradado oscuro suave detrás y márgenes seguros):
    `EL TREN NO ESPERA A QUE DEJES DE TENER MIEDO.`
    `SUELTA EL EQUIPAJE. AÚN LLEGAS A TIEMPO.`

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, 22s, H.264 `yuv420p`, AAC 192 kbps) y `qc.py` confirmando intro `<= -18 dB`, bajón en `7.75s`, drop `>= +10 dB` en `8.00s` y post-drop `-10` a `-12.5 dB`.
2. Revisa recortes ampliados en contacto manos/baúles, pies/andén y ventanilla del vagón (Regla 9: cero clipping) y extrae hoja de contacto de **12 fotogramas** (`output/preview_s3_e10_es.jpg`) verificando:
   - Que el andén azul frío, los 3 baúles pesados soltados, la carrera de perfil y el viaducto al amanecer se entienden **100% sin leer**.
   - Tildes perfectas (`ÚLTIMO`, `QUÉ`, `AÚN`) y cero textos cortados o invertidos.
3. Guarda los scripts en `s3_e10/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
