Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Cerramos este bloque de la **TEMPORADA 4 — FORMATO NARRADO CINEMATOGRÁFICO** con el episodio más emocional y guardable en favoritos (**`S4E05`** — piano cinematográfico + montaña en zigzag 3D + versión futura).
Vamos a producir **`output/s4_e05_historias_no_son_rectas_es.mp4`** (**81.3 segundos exactos**, 1080x1920, H.264 + AAC).

### 0. REGLAS TÉCNICAS OBLIGATORIAS (T2 + `cola_prompts/REGLAS_EXTRA.md` — CERO BUGS VISUALES)
Aplica las 6 reglas de T2 **más** las Reglas 7, 8 y 9 de `cola_prompts/REGLAS_EXTRA.md`:
1. **Clamp obligatorio de subtítulos, páginas y etiquetas:** márgenes estrictos `left >= 90px`, `right >= 150px`, `top >= 190px`, `bottom >= 300px`. Todos los letreros 3D se leen de izquierda a derecha (nunca en espejo).
2. **Subtítulos cinéticos editoriales:** frases cortas sincronizadas con la voz (3–6 palabras), tildes perfectas (`Á, É, Í, Ó, Ú, Ñ, ¿`), palabra clave en **oro ámbar**, siempre sobre degradado oscuro suave.
3. **Oclusión 3D real (`depthTest`) y cero contraluz invertido:** sendero de montaña, libro 3D, reflejo en suelo mojado y personajes respetan profundidad real; **rim-light dorado limpio** en bordes iluminados.
4. **Brillo mínimo en escenas frías (celular al 40%):** rim-light azul hielo claro en lluvia nocturna y rocas de la montaña.
5. **Micro-actuación humana:** caminar bajo lluvia, caer de rodillas, sacudirse el polvo, respirar profundo en la cima mirando el horizonte (cero pose palito tieso).
6. **Entornos 3D ricos en capas (Regla 7):** valle nocturno lluvioso con gradas vacías (`0 APLAUSOS`); libro monumental 3D abierto flotando con partículas; ladera 3D de montaña con sendero luminoso en zigzag ascendente; calle al alba `06:00` con charco reflectante; y cima panorámica al amanecer ámbar.
7. **Caminatas estrictamente de perfil o 3/4 (45°–90°) (Regla 8):** NUNCA plano desde atrás alejándose con zancadas laterales.
8. **Cero clipping (Regla 9):** pies apoyados exactamente en cada pendiente del zigzag y en el suelo mojado; revisa recortes ampliados en momentos de contacto.

### 1. LOCUCIÓN, MÚSICA CON DUCKING Y SFX ESPECIALES (SINCRONÍA AL MILISEGUNDO)
- **Locución protagonista (YA EN EL REPO):** `voces_t4/s4_e05_voz.mp3` (**80.32s**). Duración total del video: **81.3s**.
- **Música de fondo (YA EN EL REPO):** `beats edit/23 - Emotional Piano 3AM - leviplayspiano [T4 Narrado].mp3` (tramo limpio `0.0s → 81.3s` con fade-out suave en `79.8s–81.3s`).
- **Mezcla profesional de narración (`audio.py` + `qc.py`):**
  - **Voz cristalina al frente:** normalizada a `-14.5 LUFS` (compresión suave 3:1, `highpass 80 Hz`).
  - **Ducking automático:** piano íntimo y cálido a `-24` a `-26 dB` debajo de la voz, subiendo suavemente a `-19 dB` en las pausas emotivas (`7.5s`, `25.2s`, `36.5s`, `51.0s`, `65.5s`) y al cierre en la cima (`76–81s`).
  - **SFX especiales sincronizados (`-18` a `-22 dB`):** lluvia fina nocturna (`0–16s`), sonido táctil de **página gruesa pasándose en `27.7s`**, golpe suave de caída y polvo sacudiéndose (`44.1s` y `45.4s`), pasos tranquilos sobre agua al alba (`56.6s`) y brisa cálida en la cumbre (`69–81s`).

### 2. COREOGRAFÍA VISUAL SINCRONIZADA A LOS TIMESTAMPS REALES DE LA VOZ
- **`0.0s – 17.0s`** (*"Hay algo que tienes que creer... sin que nadie note tu esfuerzo"*):
  - Noche lluviosa azul fría en un camino oscuro frente a gradas vacías (`0 APLAUSOS`). Nuestro stickman *Kintsugi* avanza solo **de perfil** bajo un haz tenue, protegiendo una pequeña chispa dorada en su pecho.
- **`17.4s – 37.2s`** (*"Pero hazte una pregunta... los capítulos que casi te hacen rendirte"*):
  - Aparece un **gran libro 3D iluminado** en el espacio oscuro:
    - En `26.4s` (*"Ninguna"*): la página izquierda está gris, plana y vacía diciendo solo `FÁCIL — FIN`.
    - En **`27.7s`** (*"Nadie recuerda..."*): la página pasa con sonido táctil revelando páginas iluminadas en **oro ámbar** con dibujos de tormenta, cicatrices y ascenso.
- **`37.8s – 51.8s` (EL ZIGZAG 3D — *"El camino real nunca es una línea recta... Subes. Caes. Te sacudes el polvo. Y vuelves a subir..."*):**
  - Gran vista lateral 3D de una montaña oscura atravesada por un **sendero luminoso en ZIGZAG ascendente** sincronizado palabra por palabra:
    - `42.8s` (*"Subes"*): sube un tramo iluminado.
    - `44.1s` (*"Caes"*): resbala a un pequeño valle (grieta *Kintsugi* brilla más fuerte).
    - `45.4s` (*"Te sacudes el polvo"*): se levanta soltando polvo dorado.
    - `47.2s–51.5s` (*"Y vuelves a subir, cada vez un poco más alto que antes"*): sube a un pico claramente más alto que el anterior mientras el sendero entero se enciende en oro!
- **`52.0s – 66.2s`** (*"No esperes sentirte seguro... ya te convertiste en ella"*):
  - Calle tranquila al alba (`06:00`, formato 24h limpio) con suelo mojado reflectante: nuestro stickman camina solo **de perfil** en silencio, y **en el reflejo del agua aparece su versión futura radiante en oro Kintsugi** caminando a su mismo ritmo; en `62.0s` el brillo dorado sube del reflejo y envuelve por completo su cuerpo real!
- **`66.8s – 81.3s`** (*"Puede tardar. Puede doler... Guarda este video si hoy necesitabas recordarlo"*):
  - Alcanza la **cima panorámica de la montaña bañada en un amanecer ámbar colosal** con nubes doradas y polvo flotando en 3D. Respira tranquilo de perfil mirando el horizonte (*dolly-out* lento y continuo hasta `81.3s`). Cierre editorial cálido: *"GUARDA ESTE VIDEO."*

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, ~81.3s, H.264 `yuv420p`, AAC 192 kbps) y `qc.py` confirmando voz cristalina (`~-14.5 LUFS`) con piano íntimo debajo sin distorsión.
2. Revisa recortes ampliados en momentos de contacto (zigzag, suelo mojado, cima) y extrae hoja de contacto de **12 fotogramas** (`output/preview_s4_e05_es.jpg`) verificando subtítulos limpios, tildes perfectas y cero clipping.
3. Guarda los scripts en `s4_e05/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
