Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Continuamos la **TEMPORADA 4 — FORMATO NARRADO CINEMATOGRÁFICO** (guion narrado + subtítulos editoriales limpios + **nuestro estilo 2D en 3D Noir Ámbar + Kintsugi + entornos ricos + SFX especiales**).
Vamos a producir **`output/s4_e04_torpe_te_pasa_encima_es.mp4`** (**78.5 segundos exactos**, 1080x1920, H.264 + AAC).

### 0. REGLAS TÉCNICAS OBLIGATORIAS (T2 + `cola_prompts/REGLAS_EXTRA.md` — CERO BUGS VISUALES)
Aplica las 6 reglas de T2 **más** las Reglas 7, 8 y 9 de `cola_prompts/REGLAS_EXTRA.md`:
1. **Clamp obligatorio de subtítulos, etiquetas y botones:** márgenes estrictos `left >= 90px`, `right >= 150px`, `top >= 190px`, `bottom >= 300px`. Todos los letreros 3D se leen de izquierda a derecha (nunca en espejo).
2. **Subtítulos cinéticos editoriales:** frases cortas sincronizadas con la voz (3–6 palabras), tildes perfectas (`Á, É, Í, Ó, Ú, Ñ, ¿`), palabra clave en **oro ámbar**, siempre sobre degradado oscuro suave.
3. **Oclusión 3D real (`depthTest`) y cero contraluz invertido:** escritorios, libros, bloques de taller, botón `EMPEZAR` y personajes respetan profundidad real; **rim-light dorado limpio** en bordes iluminados.
4. **Brillo mínimo en escenas frías (celular al 40%):** rim-light azul hielo claro en biblioteca/escritorio del perfeccionista.
5. **Micro-actuación humana:** risas burlonas al inicio, obsesión midiendo planos a la izquierda vs. energía torpe pero imparable a la derecha (cero pose palito tieso).
6. **Entornos 3D ricos en capas (Regla 7):** salón/estudio al inicio; luego split-screen vertical 3D (izquierda biblioteca perfecta con pila de 10 libros y botón `EMPEZAR` congelado; derecha taller dinámico con 10 intentos construyéndose hasta levantar un edificio/obra dorada al amanecer).
7. **Caminatas estrictamente de perfil o 3/4 (45°–90°) (Regla 8):** NUNCA plano desde atrás alejándose con zancadas laterales.
8. **Cero clipping (Regla 9):** libros apilados con contacto real, personajes sentados con `pull` limpio, bloques apoyados en el piso real; revisa recortes ampliados en momentos de contacto.

### 1. LOCUCIÓN, MÚSICA CON DUCKING Y SFX ESPECIALES (SINCRONÍA AL MILISEGUNDO)
- **Locución protagonista (YA EN EL REPO):** `voces_t4/s4_e04_voz.mp3` (**77.46s**). Duración total del video: **78.5s**.
- **Música de fondo (YA EN EL REPO):** `beats edit/22 - LarpMaxxing - anatary [T4 Narrado].mp3` (tramo limpio `0.0s → 78.5s` con fade-out suave en `77.2s–78.5s`).
- **Mezcla profesional de narración (`audio.py` + `qc.py`):**
  - **Voz cristalina al frente:** normalizada a `-14.5 LUFS` (compresión suave 3:1, `highpass 80 Hz`).
  - **Ducking automático:** música rítmica contenida a `-25` a `-27 dB` mientras habla, subiendo en energía a `-20 dB` en el salto temporal `+5 AÑOS` (`49.6s`) y en la ráfaga final (`58.4s–77.5s` *"Moverse paga, intentar paga..."*).
  - **SFX especiales sincronizados (`-18` a `-21 dB`):** murmullos de risa lejanos (`8.0s`), páginas pasando (`30.6s`), bloques cayendo y soldándose en oro (`33.6s`), swoosh de salto temporal `+5 AÑOS` (`49.6s`), y **3 golpes secos con tintineo dorado (`CHING!`) en `60.5s`, `62.1s` y `64.5s`** (*"Moverse paga / Intentar paga / Hacer el ridículo paga"*).

### 2. COREOGRAFÍA VISUAL SINCRONIZADA A LOS TIMESTAMPS REALES DE LA VOZ
- **`0.0s – 11.5s`** (*"La persona menos brillante... todos se reían por hablar tanto de su idea"*):
  - Salón 3D azul frío: al frente un estudiante impecable con escritorio ordenado; a un lado nuestro stickman *Kintsugi* gesticula emocionado mostrando un boceto sencillo mientras 3 siluetas alrededor se burlan.
- **`11.8s – 20.8s`** (*"Mientras tú analizabas cada detalle... Los valientes lo hacen"*):
  - Se abre **split-screen vertical 3D**:
    - Izquierda (`PERFECCIONISTA`, azul frío): saca planos holográficos y analiza sin moverse.
    - Derecha (`VALIENTE`, Kintsugi): agarra la primera pieza y da el paso sin dudar.
- **`21.0s – 38.5s`** (*"Tú necesitas un plan A... Tú leíste diez libros... Él se equivocó diez veces... Adivina quién aprendió de verdad"*):
  - Izquierda apila **`10 LIBROS`** impecables en orden perfecto, con un botón brillante **`EMPEZAR`** y un cursor congelado con círculo cargando sin hacer clic.
  - Derecha intenta construir **`10 PROYECTOS`**: los primeros 3 se quiebran (chispas y grietas *Kintsugi* doradas en su pecho), pero cada nuevo intento sale más firme y brillante (`#1 → #5 → #10`).
- **`38.8s – 49.2s`** (*"No sabe lo difícil que es... demasiado inteligente para dar el primer paso"*):
  - Derecha salta un hueco con energía pura aterrizando firme en oro; izquierda sigue en el borde midiendo el vacío con regla azul sin atreverse.
- **`49.5s – 58.0s` (SALTO TEMPORAL `+5 AÑOS` — *"En cinco años... tú seguirás investigando"*):**
  - Destello de reloj `+5 AÑOS`: a la derecha, una **estructura/taller dorado imperfecto pero gigante y vivo** bañado en amanecer ámbar con nuestro stickman erguido; a la izquierda, el perfeccionista sigue exactamente frente a los 10 libros y el botón `EMPEZAR` ahora **cubierto de telarañas**!
- **`58.4s – 78.5s`** (*"Saber mucho no paga nada. Moverse paga... Sígueme si hoy te atreves a empezar"*):
  - Cierre en pantalla completa ámbar con 3 sellos dorados entrando al ritmo exacto de la voz (`60.5s`: `MOVERSE ✓`, `62.1s`: `INTENTAR ✓`, `64.5s`: `ATREVERSE ✓`) con lluvia de chispas doradas *Kintsugi* mientras el protagonista camina decidido **de perfil** hacia el horizonte luminoso (*dolly* continuo hasta `78.5s`).

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, ~78.5s, H.264 `yuv420p`, AAC 192 kbps) y `qc.py` confirmando voz cristalina (`~-14.5 LUFS`) y 3 golpes SFX exactos en `60.5s`, `62.1s`, `64.5s`.
2. Revisa recortes ampliados en contacto de libros, botón, telarañas y bloques (Regla 9: cero clipping) y extrae hoja de contacto de **12 fotogramas** (`output/preview_s4_e04_es.jpg`) verificando subtítulos limpios, tildes perfectas y cero clipping.
3. Guarda los scripts en `s4_e04/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
