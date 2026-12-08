Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Continuamos la **TEMPORADA 4 — FORMATO NARRADO CINEMATOGRÁFICO** (mismo nivel logrado en `s4_e01`–`s4_e05`, con `voz_palabras.json` para subtítulos palabra a palabra + nuestro estilo 2D en 3D Noir Ámbar + Kintsugi + entornos ricos + SFX especiales).
Vamos a producir **`output/s4_e07_actua_como_quieres_ser_es.mp4`** (**74.5 segundos exactos**, 1080x1920, H.264 + AAC).

### 0. REGLAS TÉCNICAS OBLIGATORIAS (T2 + `cola_prompts/REGLAS_EXTRA.md` — CERO BUGS VISUALES)
Aplica las 6 reglas de T2 **más** las Reglas 7, 8 y 9 de `cola_prompts/REGLAS_EXTRA.md`:
1. **Clamp obligatorio de subtítulos, relojes 3D y etiquetas:** márgenes estrictos `left >= 90px`, `right >= 150px`, `top >= 190px`, `bottom >= 300px`. Ningún reloj ni letrero 3D (`06:00`) puede quedar cortado por los bordes ni invertido en espejo. Usa formato 24h limpio (`06:00`).
2. **Subtítulos cinéticos editoriales:** frases cortas sincronizadas a la voz (3–6 palabras), tildes perfectas (`Á, É, Í, Ó, Ú, Ñ, ¿`), palabra clave en **oro ámbar**, siempre sobre degradado oscuro suave.
3. **Oclusión 3D real (`depthTest`) y cero contraluz invertido:** cama, escritorio, barra/pesas, puertas y personajes respetan profundidad real; **rim-light dorado limpio** en bordes iluminados.
4. **Brillo mínimo en escenas frías (celular al 40%):** rim-light azul hielo claro en el dormitorio de las `06:00` y escenas nocturnas.
5. **Micro-actuación humana:** levantarse de la cama, rechazar el celular, postura confiada al entrar por una puerta y serenidad al fallar (cero pose palito tieso).
6. **Entornos 3D ricos en capas (Regla 7):** dormitorio detallado con despertador digital `06:00` centrado dentro del cuadro, ventana con ciudad al alba, escritorio de estudio, sala elegante donde entra con seguridad y gran mirador al amanecer.
7. **Caminatas estrictamente de perfil o 3/4 (45°–90°) (Regla 8):** NUNCA plano desde atrás alejándose con zancadas laterales.
8. **Cero clipping (Regla 9):** personaje levantándose de la cama / sentado en escritorio con `pull` limpio sin cortar piernas; pies apoyados en el piso real; revisa recortes ampliados en momentos de contacto.

### 1. LOCUCIÓN, MÚSICA CON DUCKING Y SFX ESPECIALES (SINCRONÍA AL MILISEGUNDO)
- **Locución protagonista (YA EN EL REPO):** `voces_t4/s4_e07_voz.mp3` (**73.48s**). Duración total del video: **74.5s**.
- **Música de fondo (YA EN EL REPO):** `beats edit/28 - Resonance (Slowed Reverb) - HOME [T4 Narrado].mp3` (tramo limpio `0.0s → 74.5s` con fade-out suave en `73.2s–74.5s`).
- **Mezcla profesional de narración (`audio.py` + `qc.py`):**
  - **Voz cristalina al frente:** normalizada a `-14.5 LUFS` (compresión suave 3:1, `highpass 80 Hz`).
  - **Ducking automático:** synthwave hipnótico suave debajo de la voz (`-25` a `-27 dB`), subiendo en pausas y con calidez expansiva desde **`51.2s`** (*"Porque aquí está el secreto..."*) hasta el cierre (`-20 dB`, y `-16 dB` al final).
  - **SFX especiales sincronizados (`-18` a `-21 dB`):** alarma digital `06:00` apagándose de un toque (`18.1s`), celular bloqueándose en seco (`23.6s`), teclado/lápiz trabajando en silencio (`28.7s`), pasos firmes en suelo de mármol (`41.3s`), resonancia dorada al fusionarse con su holograma futuro (`65.8s`).

### 2. COREOGRAFÍA VISUAL SINCRONIZADA A LOS TIMESTAMPS REALES DE LA VOZ
- **`0.0s – 10.5s`** (*"Nadie se despierta una mañana sintiéndose listo... te das cuenta de que ya lo eres."*):
  - Habitación 3D azul fría: nuestro stickman (`TÚ HOY`) observa de pie frente a un **holograma dorado punteado y radiante** de una versión erguida y serena de sí mismo (`TÚ MAÑANA`).
- **`10.6s – 21.0s`** (*"Piénsalo bien... ¿A qué hora se levantaría mañana? A las seis. Sin negociar con la alarma."*):
  - Dormitorio 3D al alba: despertador digital bien encuadrado marca **`06:00`**. Suena un instante y el stickman se levanta de inmediato de la cama (`18.1s`, de perfil, cero clipping) mientras el holograma dorado se levanta sincronizado a su lado!
- **`21.3s – 33.0s`** (*"¿Cómo cuidaría su cuerpo?... ¿Cuántas horas trabajaría en silencio sin quejarse?"*):
  - 4 micro-escenas ágiles (2.5–3s cada una) imitando al holograma dorado:
    1. `21.3s`: hace una flexión/entrenamiento bajo foco cálido.
    2. `23.6s`: voltea boca abajo su celular azul apagándolo sobre la mesa.
    3. `26.1s`: camina de perfil junto a 1 persona cálida dejando atrás distracciones.
    4. `28.7s`: trabaja enfocado en su escritorio nocturno con lámpara ámbar mientras sus grietas *Kintsugi* empiezan a encenderse.
- **`33.7s – 40.8s`** (*"Pues empieza a hacer exactamente eso. Hoy. Aunque todavía no veas ni un solo resultado en tu cuenta."*):
  - Pantalla de teléfono minimalista muestra `$0` / progreso inicial, pero él sigue colocando un bloque dorado tras otro sin detenerse.
- **`41.3s – 50.5s`** (*"Siente cómo caminaría esa versión de ti... cómo respondería cuando algo sale mal."*):
  - Entra caminando **de perfil** con hombros erguidos por una gran puerta luminosa; un obstáculo/caja cae delante de él (`47.0s`), no entra en pánico: respira tranquilo y lo levanta con serenidad.
- **`51.2s – 61.5s`** (*"Porque aquí está el secreto... Necesitas empezar a actuar para ganarte tu propia confianza."*):
  - Plano cinematográfico: cada paso firme que da hace que el **holograma dorado de `TÚ MAÑANA` se acerque y se superponga poco a poco sobre su propio cuerpo**!
- **`62.2s – 74.5s`** (*"Practica hoy a la persona que quieres ser mañana... Sígueme si hoy empiezas a actuar como tu mejor versión."*):
  - Exacto en **`65.8s`** (*"deje de ser un ensayo y se vuelva tu realidad"*): el holograma punteado se solidifica por completo dentro de él en un **destello dorado Kintsugi**! Camina de perfil radiante por un gran mirador hacia el amanecer ámbar (*dolly* continuo hasta `74.5s`).

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, ~74.5s, H.264 `yuv420p`, AAC 192 kbps) y `qc.py` confirmando voz cristalina (`~-14.5 LUFS`).
2. Revisa recortes ampliados en momentos de contacto (cama, escritorio, puerta) y extrae hoja de contacto de **12 fotogramas** (`output/preview_s4_e07_es.jpg`) verificando reloj `06:00` sin recortes, subtítulos limpios, tildes perfectas y cero clipping.
3. Guarda los scripts en `s4_e07/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
