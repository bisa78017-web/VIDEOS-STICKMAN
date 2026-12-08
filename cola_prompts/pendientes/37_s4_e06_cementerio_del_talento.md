Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Continuamos la **TEMPORADA 4 — FORMATO NARRADO CINEMATOGRÁFICO** (mismo nivel brutal logrado en `s4_e01`–`s4_e05`, con `voz_palabras.json` para sincronía de subtítulos palabra a palabra + nuestro estilo 2D en 3D Noir Ámbar + Kintsugi + entornos ricos + SFX especiales).
Vamos a producir **`output/s4_e06_cementerio_del_talento_es.mp4`** (**81.2 segundos exactos**, 1080x1920, H.264 + AAC).

### 0. REGLAS TÉCNICAS OBLIGATORIAS (T2 + `cola_prompts/REGLAS_EXTRA.md` — CERO BUGS VISUALES)
Aplica las 6 reglas de T2 **más** las Reglas 7, 8 y 9 de `cola_prompts/REGLAS_EXTRA.md`:
1. **Clamp obligatorio de subtítulos, etiquetas y relojes/letreros 3D:** márgenes estrictos `left >= 90px`, `right >= 150px`, `top >= 190px`, `bottom >= 300px`. Ningún letrero 3D ni texto de fondo puede quedar cortado por los bordes ni invertido en espejo.
2. **Subtítulos cinéticos editoriales:** frases cortas sincronizadas a la voz (3–6 palabras), tildes perfectas (`Á, É, Í, Ó, Ú, Ñ, ¿`), palabra clave resaltada en **oro ámbar**, siempre sobre degradado oscuro suave.
3. **Oclusión 3D real (`depthTest`) y cero contraluz invertido:** lápidas, muros, gradas y personajes respetan profundidad real; **rim-light dorado limpio** en bordes iluminados.
4. **Brillo mínimo en escenas frías (celular al 40%):** rim-light azul hielo definido en el cementerio nocturno y la tormenta.
5. **Micro-actuación humana:** expresiones limpias, postura firme al escalar/trabajar y calma intensa en la cima (cero pose palito tieso).
6. **Entornos 3D ricos en capas (Regla 7):** cementerio monumental 3D entre neblina azul fría con lápidas grabadas con estrellas apagadas; escenario de aplausos vacíos (`EGO`); gran muro de piedra (`ORGULLO`); taller nocturno lluvioso; y gran curva/montaña de Gauss luminosa dejando atrás el promedio.
7. **Caminatas estrictamente de perfil o 3/4 (45°–90°) (Regla 8):** NUNCA plano desde atrás alejándose con zancadas laterales.
8. **Cero clipping (Regla 9):** pies firmes en el suelo/pendiente, manos apoyadas limpiamente en muros/objetos; revisa recortes ampliados en momentos de contacto.

### 1. LOCUCIÓN, MÚSICA CON DUCKING Y SFX ESPECIALES (SINCRONÍA AL MILISEGUNDO)
- **Locución protagonista (YA EN EL REPO):** `voces_t4/s4_e06_voz.mp3` (**80.17s**). Duración total del video: **81.2s**.
- **Música de fondo (YA EN EL REPO):** `beats edit/26 - After Dark (Slowed Instrumental) - Mr Kitty [T4 Narrado].mp3` (tramo limpio `10.0s → 91.2s`, fade-out suave en `79.8s–81.2s`).
- **Mezcla profesional de narración (`audio.py` + `qc.py`):**
  - **Voz cristalina al frente:** normalizada a `-14.5 LUFS` (compresión suave 3:1, `highpass 80 Hz`).
  - **Ducking automático:** música synthwave atmosférica debajo de la voz (`-25` a `-27 dB` al hablar), subiendo con fuerza a `-20 dB` en las pausas clave y desde **`57.2s`** (*"Encuentra algo que te quite el sueño..."*) hasta el cierre (`-16 dB` en el último segundo).
  - **SFX especiales sincronizados (`-18` a `-21 dB`):** 3 golpes graves secos al tachar `TALENTO`, `EGO`, `ORGULLO` (`0.1–5.0s`), viento frío de cementerio (`12.6s`), aplausos huecos eco (`23.9s`), piedra pesada (`31.1s`), lluvia intensa + fuego encendiéndose en **`55.8s`** (*"Y siguen"* / *"ese fuego"*), y pulso sub-bass al elevarse sobre la curva (`72–80s`).

### 2. COREOGRAFÍA VISUAL SINCRONIZADA A LOS TIMESTAMPS REALES DE LA VOZ
- **`0.0s – 10.8s`** (*"Olvídate del talento... Necesitas obsesión."*):
  - Sala oscura 3D: 3 monolitos azules fríos (`TALENTO`, `EGO`, `ORGULLO`) se apagan uno a uno con cada frase; en `9.25s` (*"Necesitas obsesión"*) estalla una **chispa dorada Kintsugi** en el pecho de nuestro stickman!
- **`11.6s – 22.2s`** (*"¿Talento? El cementerio está lleno de gente brillante... exprime hasta la última gota."*):
  - Plano 3D atmosférico de un **cementerio minimalista azul frío entre neblina** lleno de lápidas con estrellas apagadas (`TALENTO DESPERDICIADO`). En `19.35s` (*"La obsesión exprime..."*), nuestro stickman *Kintsugi* camina **de perfil** encendiendo una estela de gotas doradas luminosas.
- **`22.8s – 29.5s`** (*"¿Ego? Tu ego necesita que todos te quieran... no le importa quién esté mirando."*):
  - Silueta azul en un pequeño podio mirando ansiosa a 4 siluetas esperando aplausos (`EGO`); corte a nuestro stickman *Kintsugi* trabajando concentrado en su mesa solitaria bajo un haz ámbar sin mirar atrás.
- **`29.9s – 39.8s`** (*"¿Orgullo? Tu orgullo prefiere fracasar solo... aprender y avanzar."*):
  - Frente a un muro alto 3D: `ORGULLO` (azul) cruza los brazos mirando el muro negándose a pedir ayuda; nuestro stickman *Kintsugi* agarra una cuerda/escalera de otro mentor iluminado y escala ágilmente el muro!
- **`40.3s – 56.5s`** (*"Los obsesionados no esperan sentirse motivados... Pierden fiestas, pierden horas de sueño, y siguen."*):
  - Montaje dinámico en perfil: camina decidido pasando de largo una ventana azul de fiesta (`52.6s`), trabajando de noche a las `03:00` bajo lluvia fría con grietas *Kintsugi* brillando cada vez más intensamente (`54.0s–56.5s`).
- **`57.2s – 67.2s`** (*"Porque detenerse les dolería... renuncian apenas se apaga la emoción del primer día."*):
  - Pendiente empinada 3D (`DIFÍCIL`): varias siluetas azules se detienen y retroceden apenas empieza la tormenta, mientras nuestro stickman enciende un **fuego ámbar** en su pecho y sigue subiendo solo!
- **`67.4s – 81.2s`** (*"Encuentra algo que te quite el sueño... Enfócate y obsesiónate. Sígueme..."*):
  - Gran vista monumental 3D de una **curva/campana luminosa llena de siluetas grises abajo (`PROMEDIO`)**: nuestro stickman *Kintsugi* brilla radiante en el pico dorado más alto frente a un amanecer ámbar gigante (*dolly-out* continuo hasta `81.2s`).

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, ~81.2s, H.264 `yuv420p`, AAC 192 kbps) y `qc.py` confirmando voz cristalina (`~-14.5 LUFS`) con música debajo sin distorsión.
2. Revisa recortes ampliados en momentos de contacto y extrae hoja de contacto de **12 fotogramas** (`output/preview_s4_e06_es.jpg`) verificando subtítulos limpios, tildes perfectas y cero clipping.
3. Guarda los scripts en `s4_e06/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
