Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Iniciamos la **TEMPORADA 4 — FORMATO NARRADO CINEMATOGRÁFICO** (combinando la fuerza de guion narrado + subtítulos editoriales limpios + **nuestro estilo 2D en 3D Noir Ámbar + Kintsugi + entornos ricos + SFX especiales**).
Vamos a producir **`output/s4_e01_espejo_no_miente_es.mp4`** (**65.8 segundos exactos**, 1080x1920, H.264 + AAC).

### 0. REGLAS TÉCNICAS OBLIGATORIAS (T2 + `cola_prompts/REGLAS_EXTRA.md` — CERO BUGS VISUALES)
Aplica las 6 reglas de T2 **más** las Reglas 7, 8 y 9 de `cola_prompts/REGLAS_EXTRA.md`:
1. **Clamp obligatorio de subtítulos, etiquetas y letreros:** márgenes estrictos `left >= 90px`, `right >= 150px` (zona botones TikTok), `top >= 190px`, `bottom >= 300px`. Todos los letreros 3D deben leerse de izquierda a derecha (nunca en espejo).
2. **Subtítulos cinéticos editoriales (limpios y legibles):** muestra frases cortas sincronizadas con la voz (3 a 6 palabras por bloque), tipografía sans-serif moderna con tildes perfectas (`Á, É, Í, Ó, Ú, Ñ, ¿`), palabra clave resaltada en **oro ámbar**, siempre sobre un degradado oscuro suave para 100% lectura en celular.
3. **Oclusión 3D real (`depthTest`) y cero contraluz invertido:** el stickman nunca atraviesa muebles/espejo ni se oscurece a marrón frente a luces brillantes; usa **rim-light dorado limpio** en bordes iluminados.
4. **Brillo mínimo en escenas frías (celular al 40%):** rim-light azul hielo nítido en siluetas, espejo, cama y muebles.
5. **Micro-actuación humana:** respiración, duda, puño cerrándose, paso decidido y postura erguida al final (cero pose palito tieso).
6. **Entornos 3D ricos en capas (Regla 7):** dormitorio nocturno con ventana a ciudad lluviosa, cama, reloj de pared, espejo monolítico de pie con marco 3D, bifurcación exterior con sofá vs. cuesta rocosa, y pasillo final hacia amanecer ámbar.
7. **Caminatas estrictamente de perfil o 3/4 (45°–90°) (Regla 8):** NUNCA plano desde atrás alejándose con zancadas laterales.
8. **Cero clipping (Regla 9):** personajes sentados con `pull` limpio sin cortar piernas; pies apoyados en el suelo real; revisa recortes ampliados en momentos de contacto antes del render final.

### 1. LOCUCIÓN, MÚSICA CON DUCKING Y SFX ESPECIALES (SINCRONÍA AL MILISEGUNDO)
- **Locución protagonista (YA EN EL REPO):** `voces_t4/s4_e01_voz.mp3` (**64.87s**). Duración total del video: **65.8s** (`+0.9s` de respiro final).
- **Música de fondo (YA EN EL REPO):** `beats edit/24 - Memory Reboot (Slowed) - VOJ Narvent [T4 Narrado].mp3` (tramo limpio `0.0s → 65.8s` con fade-out suave en `64.5s–65.8s`).
- **Mezcla profesional de narración (`audio.py` + `qc.py`):**
  - **Voz cristalina al frente:** normalizada a `-14.5 LUFS` (compresión suave 3:1, `highpass 80 Hz`, sin distorsión).
  - **Ducking automático de música:** mientras la voz habla, la música se mantiene suave y atmosférica a **`-25 dB` a `-27 dB`** (que se sienta el synthwave pero la voz se entienda 100% cristalina). En las pausas largas y **a partir del giro en `40.5s`**, sube suavemente a `-21 dB` (y `-16 dB` en el último segundo sin voz).
  - **SFX especiales sincronizados (calibrados a `-18` a `-21 dB` para no tapar la voz):** tictac nocturno suave (`0–11s`), zumbido frío del espejo (`15s`), clic de celular/sofá (`24s`), sub-bass grave en *"eliges rendirte"* (`29.2s`), **golpe seco + estallido de espejo cristalino en `42.0s`** (*"Todo eso se puede romper hoy mismo"*), golpe sólido de bloque de piedra/oro (`50.5s`) y brisa cálida al amanecer (`57–65s`).

### 2. COREOGRAFÍA VISUAL SINCRONIZADA A LOS TIMESTAMPS REALES DE LA VOZ
- **`0.0s – 11.5s`** (*"Dime la verdad... que el lunes empiezas en serio"*):
  - Dormitorio 3D azul frío (ventana con lluvia, reloj de pared, cama). Stickman sentado en el borde de la cama (`pull`, cero clipping) mientras flotan a su alrededor etiquetas translúcidas frías de sus excusas: `CANSADO`, `NO ES EL MOMENTO`, `EL LUNES`.
- **`11.5s – 19.7s`** (*"Le mientes a tus amigos... al que ves cada noche en el espejo"*):
  - Se levanta y camina **de perfil** hacia un gran espejo monolítico 3D. Siluetas breves de amigos/familia se desvanecen a los lados y queda cara a cara con su reflejo frío rodeado de etiquetas de excusas.
- **`19.7s – 30.5s`** (*"Cada vez que algo se pone difícil... eliges rendirte"*):
  - Transición visual dentro del reflejo: bifurcación 3D en penumbra azul — arriba una cuesta empinada luminosa; abajo un sofá cómodo con luz azul de celular. Su reflejo duda y en `29.1s` (*"eliges rendirte"*) se deja caer en el sofá con golpe sub-bass.
- **`30.5s – 40.3s`** (*"Y sabes perfectamente lo que duele eso... dejaste de confiar en tu propia palabra"*):
  - Regreso en primer plano frente al espejo 3D: grietas oscuras recorren el vidrio y el pecho del stickman mientras baja la mirada en silencio tenso (`39.5s–40.4s`).
- **`40.5s – 44.5s` (EL QUIEBRE — *"Escúchame bien. Todo eso se puede romper hoy mismo."*):**
  - En `40.5s` levanta la cabeza y sus **grietas doradas Kintsugi** se encienden en oro vivo; exacto en **`42.0s`** da un golpe firme al espejo → **estallido en 3D de fragmentos de vidrio + flash dorado**, disolviendo todas las etiquetas de excusas y abriendo luz ámbar cálida!
- **`44.5s – 53.5s`** (*"No necesitas un año nuevo... cumplir una sola promesa, aunque sea pequeña"*):
  - Un calendario viejo azul se desintegra en polvo dorado; nuestro stickman *Kintsugi* toma un primer bloque sólido de piedra con vetas de oro marcado **`DÍA 1`** y lo coloca firme sobre el suelo iluminado (`50.5s`).
- **`53.5s – 65.8s`** (*"Levántate. Cierra las excusas... Sígueme, si hoy empieza tu día uno."*):
  - En `53.8s` (*"Levántate"*) se incorpora erguido con postura natural y codos relajados; camina **de perfil** hacia un gran umbral abierto al **amanecer ámbar gigante** con partículas doradas 3D (*dolly* continuo hasta `65.8s`). Cierre editorial limpio sobre la escena: `DÍA 1` + subtítulo final *"HOY EMPIEZA TU DÍA UNO."*

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, ~65.8s, H.264 `yuv420p`, AAC 192 kbps) y `qc.py` confirmando voz inteligible (~`-14.5 LUFS`) con música suavemente debajo sin tapar nunca la narración.
2. Revisa recortes ampliados en momentos de contacto (cama, espejo, bloque `DÍA 1`) y extrae hoja de contacto de **12 fotogramas** (`output/preview_s4_e01_es.jpg`) verificando subtítulos limpios, tildes perfectas y cero clipping.
3. Guarda los scripts en `s4_e01/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
