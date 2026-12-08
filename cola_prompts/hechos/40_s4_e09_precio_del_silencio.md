Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Continuamos la **TEMPORADA 4 — FORMATO NARRADO CINEMATOGRÁFICO** (mismo nivel logrado en `s4_e01`–`s4_e05`, con `voz_palabras.json` para subtítulos palabra a palabra + nuestro estilo 2D en 3D Noir Ámbar + Kintsugi + entornos ricos + SFX especiales).
Vamos a producir **`output/s4_e09_precio_del_silencio_es.mp4`** (**79.6 segundos exactos**, 1080x1920, H.264 + AAC).

### 0. REGLAS TÉCNICAS OBLIGATORIAS (T2 + `cola_prompts/REGLAS_EXTRA.md` — CERO BUGS VISUALES)
Aplica las 6 reglas de T2 **más** las Reglas 7, 8 y 9 de `cola_prompts/REGLAS_EXTRA.md`:
1. **Clamp obligatorio de subtítulos, medidor `FUEGO` y etiquetas:** márgenes estrictos `left >= 90px`, `right >= 150px`, `top >= 190px`, `bottom >= 300px`. Ningún letrero ni medidor puede cortarse por los bordes ni aparecer invertido.
2. **Subtítulos cinéticos editoriales:** frases cortas sincronizadas a la voz (3–6 palabras), tildes perfectas (`Á, É, Í, Ó, Ú, Ñ, ¿`), palabra clave en **oro ámbar**, siempre sobre degradado oscuro suave.
3. **Oclusión 3D real (`depthTest`) y cero contraluz invertido:** mesa, sillas, cortina/taller, obra dorada y personajes respetan profundidad real; **rim-light dorado limpio** en bordes iluminados.
4. **Brillo mínimo en escenas frías (celular al 40%):** rim-light azul hielo definido en la mesa social y escritorio nocturno apagado.
5. **Micro-actuación humana:** entusiasmo hablando en la mesa → cansancio vacío al llegar al escritorio → concentración serena trabajando en silencio durante 6 meses (cero pose palito tieso).
6. **Entornos 3D ricos en capas (Regla 7):** mesa social en salón 3D con 4 siluetas; dormitorio/escritorio nocturno con ventana y calendario de 6 meses (`MES 1 → MES 6`); y gran taller/galería iluminada donde revela su obra dorada terminada.
7. **Caminatas estrictamente de perfil o 3/4 (45°–90°) (Regla 8):** NUNCA plano desde atrás alejándose con zancadas laterales.
8. **Cero clipping (Regla 9):** personajes sentados con `pull` limpio sin que sillas/mesas corten piernas ni brazos; revisa recortes ampliados en momentos de contacto.

### 1. LOCUCIÓN, MÚSICA CON DUCKING Y SFX ESPECIALES (SINCRONÍA AL MILISEGUNDO)
- **Locución protagonista (YA EN EL REPO):** `voces_t4/s4_e09_voz.mp3` (**78.63s**). Duración total del video: **79.6s**.
- **Música de fondo (YA EN EL REPO):** `beats edit/29 - Idea 10 (Slowed Piano) - Gibran Alcocer [T4 Narrado].mp3` (tramo limpio `0.0s → 79.6s` con fade-out suave en `78.2s–79.6s`).
- **Mezcla profesional de narración (`audio.py` + `qc.py`):**
  - **Voz cristalina al frente:** normalizada a `-14.5 LUFS` (compresión suave 3:1, `highpass 80 Hz`).
  - **Ducking automático:** piano cinematográfico oscuro debajo de la voz (`-24` a `-26 dB`), subiendo con tensión y elegancia a `-19 dB` en las pausas clave y desde **`58.9s`** (*"Guarda toda esa energía dentro del pecho..."*) hasta el cierre (`-16 dB`).
  - **SFX especiales sincronizados (`-18` a `-21 dB`):** burbujas/aplausos breves huecos que se apagan rápido (`10–22s`), sonido de combustible vaciándose (`28.1s`), **cierre seco de puerta / silencio de taller en `47.6s`** (*"Cierra la boca por seis meses"*), paso rápido de páginas de calendario (`58–66s`), y resonancia cálida majestuosa al revelar la obra terminada (`66.7s`).

### 2. COREOGRAFÍA VISUAL SINCRONIZADA A LOS TIMESTAMPS REALES DE LA VOZ
- **`0.0s – 9.8s`** (*"Cada vez que cuentas un plan... Es psicología pura."*):
  - Mesa social 3D en tono azul-gris frío. Nuestro stickman tiene un **medidor HUD limpio arriba: `FUEGO: 100%`** y una llama dorada intensa dentro de su pecho. Empieza a gesticular contando su gran plan a 4 siluetas sentadas en la mesa (`pull`, cero clipping).
- **`10.0s – 23.5s`** (*"Cuando le dices a todo el mundo... sin haber hecho el trabajo."*):
  - **Metáfora visual brutal 100% entendible sin texto:** con cada frase que cuenta, **chispas doradas salen literalmente de su pecho hacia la mesa**, se convierten en pequeños aplausos/estrellas azules que se apagan en 1 segundo, mientras su medidor cae rápido: **`FUEGO: 80% → 45% → 15%`**!
- **`23.8s – 32.8s`** (*"Y esa misma noche, cuando toca sentarse a hacerlo de verdad... quemaste tu combustible hablando."*):
  - Corte a su escritorio nocturno solitario: se sienta frente a una hoja en blanco con su medidor parpadeando en **`FUEGO: 5%`** (pecho casi apagado), apoya la cabeza cansado sobre la mesa sin fuerza para empezar.
- **`33.4s – 44.0s`** (*"Además, recuerda algo... celebran en silencio cuando abandonas."*):
  - Plano revelador a 2 siluetas de la mesa: de frente sonríen con máscaras amables, pero cuando nuestro personaje da la vuelta, sus sombras detrás se ríen en tono azul frío.
- **`44.6s – 58.2s` (EL QUIEBRE — *"Haz la prueba una sola vez... Cierra la boca por seis meses... por qué desapareciste un tiempo."*):**
  - En **`47.6s`** (*"Cierra la boca por seis meses"*): se levanta de la mesa, **cierra la puerta de su taller en silencio** (`CLACK!`), voltea su celular boca abajo apagando las redes y guarda toda la luz dentro de su pecho!
- **`58.9s – 66.2s`** (*"Guarda toda esa energía dentro del pecho... sobre la mesa todos los días."*):
  - Time-lapse hipnótico en el taller en **luz ámbar creciente**: su medidor vuelve a llenarse en oro **`FUEGO: 100%`**; en la pared pasa un calendario (`MES 1 → MES 3 → MES 6`) mientras sus grietas *Kintsugi* arden y va esculpiendo en silencio una **gran estructura/escultura dorada luminosa**!
- **`66.7s – 79.6s`** (*"Cuando por fin vuelvan a verte... Tus resultados van a hablar mucho más fuerte... Guarda este video"*):
  - Exacto en **`66.7s`**: abre de par en par las puertas/cortina del taller inundando la sala en **luz ámbar monumental**. Los de la mesa azul quedan en silencio absoluto mirando la imponente obra dorada terminada, mientras nuestro stickman permanece sereno de perfil sin decir una palabra (*dolly-out* continuo hasta `79.6s`).

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, ~79.6s, H.264 `yuv420p`, AAC 192 kbps) y `qc.py` confirmando voz cristalina (`~-14.5 LUFS`) con piano oscuro debajo sin tapar nunca la narración.
2. Revisa recortes ampliados en momentos de contacto (mesa social, escritorio, puerta) y extrae hoja de contacto de **12 fotogramas** (`output/preview_s4_e09_es.jpg`) verificando medidor `FUEGO`, subtítulos limpios, tildes perfectas y cero clipping.
3. Guarda los scripts en `s4_e09/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
