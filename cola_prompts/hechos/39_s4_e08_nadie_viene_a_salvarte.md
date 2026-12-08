Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Continuamos la **TEMPORADA 4 — FORMATO NARRADO CINEMATOGRÁFICO** (mismo nivel logrado en `s4_e01`–`s4_e05`, con `voz_palabras.json` para subtítulos palabra a palabra + nuestro estilo 2D en 3D Noir Ámbar + Kintsugi + entornos ricos + SFX especiales).
Vamos a producir **`output/s4_e08_nadie_viene_a_salvarte_es.mp4`** (**78.8 segundos exactos**, 1080x1920, H.264 + AAC).

### 0. REGLAS TÉCNICAS OBLIGATORIAS (T2 + `cola_prompts/REGLAS_EXTRA.md` — CERO BUGS VISUALES)
Aplica las 6 reglas de T2 **más** las Reglas 7, 8 y 9 de `cola_prompts/REGLAS_EXTRA.md`:
1. **Clamp obligatorio de subtítulos, relojes 3D y etiquetas:** márgenes estrictos `left >= 90px`, `right >= 150px`, `top >= 190px`, `bottom >= 300px`. Ningún letrero ni reloj 3D puede quedar cortado por los bordes ni invertido en espejo.
2. **Subtítulos cinéticos editoriales:** frases cortas sincronizadas a la voz (3–6 palabras), tildes perfectas (`Á, É, Í, Ó, Ú, Ñ, ¿`), palabra clave en **oro ámbar**, siempre sobre degradado oscuro suave.
3. **Oclusión 3D real (`depthTest`) y cero contraluz invertido:** banco de estación, paraguas/techo, puerta, farol/linterna y personajes respetan profundidad real; **rim-light dorado limpio** en bordes iluminados.
4. **Brillo mínimo en escenas frías (celular al 40%):** rim-light azul hielo claro en la estación lluviosa nocturna para que todo se lea nítido en celular.
5. **Micro-actuación humana:** espera cabizbaja bajo lluvia, mirada fija al reloj, sorpresa al mirarse las manos, y determinación firme al encender su propia linterna (cero pose palito tieso).
6. **Entornos 3D ricos en capas (Regla 7):** parada/estación nocturna solitaria bajo lluvia intensa (techo metálico, banco de madera, charcos reflectantes, gran reloj de estación bien encuadrado, carretera vacía al fondo) → sendero rocoso abriéndose hacia amanecer ámbar.
7. **Caminatas estrictamente de perfil o 3/4 (45°–90°) (Regla 8):** NUNCA plano desde atrás alejándose con zancadas laterales.
8. **Cero clipping (Regla 9):** personaje sentado en el banco con `pull` limpio sin cortar piernas; mano sujetando con precisión la linterna; pies apoyados en el piso real; revisa recortes ampliados en momentos de contacto.

### 1. LOCUCIÓN, MÚSICA CON DUCKING Y SFX ESPECIALES (SINCRONÍA AL MILISEGUNDO)
- **Locución protagonista (YA EN EL REPO):** `voces_t4/s4_e08_voz.mp3` (**77.78s**). Duración total del video: **78.8s**.
- **Música de fondo (YA EN EL REPO):** `beats edit/30 - Solitude (Felsmann Tiley) - M83 [T4 Narrado].mp3` (tramo limpio `25.0s → 103.8s`, fade-out suave en `77.5s–78.8s`).
- **Mezcla profesional de narración (`audio.py` + `qc.py`):**
  - **Voz cristalina al frente:** normalizada a `-14.5 LUFS` (compresión suave 3:1, `highpass 80 Hz`).
  - **Ducking automático:** electrónica orquestal atmosférica suave debajo de la voz (`-25` a `-27 dB`), **subida cinematográfica progresiva desde `47.3s`** (*"Pero escucha bien el otro lado de esa misma moneda"*) hasta llegar a `-19 dB` en la encendida de linterna (`70.3s`) y `-16 dB` al cierre.
  - **SFX especiales sincronizados (`-18` a `-21 dB`):** lluvia constante nocturna (`0–46s`), golpe sub-bass seco en **`5.3s`** (*"Nadie viene a salvarte"*), tictac acelerado de reloj girando horas (`27.7s–39.7s`), latido calmo al mirarse las manos (`58.1s–66.0s`), y **clic cálido + ignición luminosa (`CLICK-WHOOSH!`) en `70.3s`** (*"Enciende tu propia luz"*).

### 2. COREOGRAFÍA VISUAL SINCRONIZADA A LOS TIMESTAMPS REALES DE LA VOZ
- **`0.0s – 7.0s`** (*"Tengo que decirte algo... Nadie viene a salvarte."*):
  - Parada solitaria 3D bajo lluvia azul fría. Nuestro stickman sentado en el banco (`pull`, cero clipping) mirando una carretera completamente vacía en la oscuridad. En `5.3s` (*"Nadie viene a salvarte"*), el foco superior parpadea con golpe sub-bass.
- **`7.6s – 21.0s`** (*"No va a llegar un golpe de suerte... donde todo se sienta fácil."*):
  - 3 espejismos tenues azules aparecen en la carretera vacía y se disuelven como humo al instante: un dado/billete flotante (`8.5s`), una silueta borrosa tendiendo una mano que se evapora (`12.5s`) y un cartel `LUNES PERFECTO` que se apaga (`17.5s`).
- **`21.9s – 40.5s`** (*"Puedes sentarte bajo la lluvia... Y el reloj va a seguir girando, sin piedad y sin esperarte."*):
  - Plano cinematográfico: sigue sentado encogido en el banco mientras detrás el **gran reloj de la estación gira a toda velocidad** (`27.7s–39.7s`), pasando días y lluvias sin que nadie aparezca en la carretera vacía!
- **`41.0s – 47.0s`** (*"Al principio esa verdad asusta. Pesa. Te deja sin excusas."*):
  - Primer plano dramático: baja la cabeza bajo el peso de la lluvia azul fría, completamente solo.
- **`47.3s – 57.5s` (EL GIRO — *"Pero escucha bien el otro lado de esa misma moneda... no dependes del permiso de nadie para levantarte hoy."*):**
  - En `47.3s` la lluvia empieza a aflojar y un primer destello **ámbar dorado** nace en las grietas *Kintsugi* de su pecho; en `53.1s` **se levanta por fin del banco** sacudiéndose el agua fría!
- **`58.1s – 66.8s`** (*"Que el rescate que llevas años esperando tiene tus mismas manos, tu misma voz y tu propia decisión."*):
  - Primer plano emotivo: levanta sus **propias manos abiertas** iluminadas por vetas doradas *Kintsugi* que brillan con fuerza frente a su rostro!
- **`67.2s – 78.8s`** (*"Deja de mirar la puerta esperando ayuda. Enciende tu propia luz. Y sácate tú mismo de ahí. Sígueme..."*):
  - En **`70.3s`** (*"Enciende tu propia luz"*): toma una linterna/faro de mano en el suelo y **la enciende con explosión cálida ámbar (`CLICK-WHOOSH!`)** inundando toda la estación y secando la lluvia → camina decidido **de perfil** saliendo de la parada hacia un horizonte abierto al amanecer (*dolly-out* continuo hasta `78.8s`).

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, ~78.8s, H.264 `yuv420p`, AAC 192 kbps) y `qc.py` confirmando voz cristalina (`~-14.5 LUFS`) con subida épica desde `47.3s`.
2. Revisa recortes ampliados en momentos de contacto (banco, pies en el piso, mano con linterna) y extrae hoja de contacto de **12 fotogramas** (`output/preview_s4_e08_es.jpg`) verificando subtítulos limpios, reloj sin recortes, tildes perfectas y cero clipping.
3. Guarda los scripts en `s4_e08/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
