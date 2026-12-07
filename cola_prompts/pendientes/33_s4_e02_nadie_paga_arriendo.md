Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Continuamos la **TEMPORADA 4 — FORMATO NARRADO CINEMATOGRÁFICO** (guion narrado + subtítulos editoriales limpios + **nuestro estilo 2D en 3D Noir Ámbar + Kintsugi + entornos ricos + SFX especiales**).
Vamos a producir **`output/s4_e02_nadie_paga_arriendo_es.mp4`** (**65.8 segundos exactos**, 1080x1920, H.264 + AAC).

### 0. REGLAS TÉCNICAS OBLIGATORIAS (T2 + `cola_prompts/REGLAS_EXTRA.md` — CERO BUGS VISUALES)
Aplica las 6 reglas de T2 **más** las Reglas 7, 8 y 9 de `cola_prompts/REGLAS_EXTRA.md`:
1. **Clamp obligatorio de subtítulos, etiquetas y burbujas:** márgenes estrictos `left >= 90px`, `right >= 150px`, `top >= 190px`, `bottom >= 300px`. Todos los letreros 3D se leen de izquierda a derecha (nunca invertidos en espejo).
2. **Subtítulos cinéticos editoriales:** bloques cortos sincronizados a la voz (3–6 palabras), tildes perfectas (`Á, É, Í, Ó, Ú, Ñ, ¿`), palabra clave en **oro ámbar**, siempre sobre degradado oscuro suave.
3. **Oclusión 3D real (`depthTest`) y cero contraluz invertido:** mesas, sillas, agua, estructura dorada y personajes respetan profundidad real; **rim-light dorado limpio** en bordes iluminados.
4. **Brillo mínimo en escenas frías (celular al 40%):** rim-light azul hielo claro en sala de reuniones/mesa, dormitorio de las `05:00` y escena de agua.
5. **Micro-actuación humana:** posturas expresivas naturales, esfuerzo real construyendo y calma serena al final (cero pose palito tieso).
6. **Entornos 3D ricos en capas (Regla 7):** sala/mesa llena de siluetas opinando, habitación oscura a las `05:00` (formato 24h limpio sin `AM/PM` mezclado), sala con sofá de 10 años, espejo de agua oscura para la metáfora de nadar, y obra arquitectónica dorada al amanecer.
7. **Caminatas estrictamente de perfil o 3/4 (45°–90°) (Regla 8):** NUNCA plano desde atrás alejándose con zancadas laterales.
8. **Cero clipping (Regla 9):** personajes sentados en silla/sofá con `pull` limpio; pies apoyados en el suelo real; revisa recortes ampliados en momentos de contacto.

### 1. LOCUCIÓN, MÚSICA CON DUCKING Y SFX ESPECIALES (SINCRONÍA AL MILISEGUNDO)
- **Locución protagonista (YA EN EL REPO):** `voces_t4/s4_e02_voz.mp3` (**64.84s**). Duración total del video: **65.8s**.
- **Música de fondo (YA EN EL REPO):** `beats edit/21 - two faced - purc [T4 Narrado].mp3` (tramo limpio desde `12.0s` hasta `77.8s`, con fade-out suave en `64.5s–65.8s`).
- **Mezcla profesional de narración (`audio.py` + `qc.py`):**
  - **Voz cristalina al frente:** normalizada a `-14.5 LUFS` (compresión suave 3:1, `highpass 80 Hz`).
  - **Ducking automático:** música suave debajo de la voz (`-25` a `-27 dB` al hablar), subiendo con emoción en pausas y **a partir del quiebre *"Apaga el ruido"* (`50.5s`)** a `-20 dB` (y `-16 dB` al cierre).
  - **SFX especiales sincronizados (`-18` a `-21 dB`):** murmullo lejano de voces (`0–8s`), papel/factura cayendo en mesa (`14.2s`), alarma suave `05:00` (`18.4s`), pop sutil de burbujas de opinión (`23–28s`), chapoteo de agua fría (`41.3s`), **clic seco eléctrico de apagado total (`POWER OFF`) exacto en `50.5s`** (*"Apaga el ruido"*), y golpes sólidos de bloques dorados construyéndose (`52–60s`).

### 2. COREOGRAFÍA VISUAL SINCRONIZADA A LOS TIMESTAMPS REALES DE LA VOZ
- **`0.0s – 8.5s`** (*"Deja de escuchar a tus amigos... que el mundo aplauda tus planes"*):
  - Mesa larga 3D azul fría rodeada de siluetas gesticulando; nuestro stickman en el centro rodeado de pequeñas burbujas frías (`PERMISO`, `APLAUSOS`).
- **`8.5s – 13.8s`** (*"No porque los odies... ninguno de ellos va a vivir tu vida por ti"*):
  - Las siluetas caminan de perfil hacia sus propios caminos laterales, dejando al protagonista solo bajo un foco central limpio.
- **`13.8s – 23.0s`** (*"Nadie va a pagar tu arriendo... despertar a las cinco de la mañana a pelear tus batallas"*):
  - 3 planos táctiles rápidos:
    1. `14.0s–16.0s`: una factura luminosa (`ARRIENDO`) cae sola frente a él sobre el escritorio.
    2. `16.0s–18.2s`: carga un bloque oscuro (`DEUDAS`) solo sobre su hombro.
    3. `18.4s–23.0s`: dormitorio frío con reloj marcando **`05:00`** — solo él se levanta de la cama (de perfil, sin clipping) mientras la ventana sigue nocturna.
- **`23.0s – 29.5s`** (*"Pero todos, absolutamente todos, van a tener una opinión..."*):
  - Nube de burbujas de texto azul frío rodeándolo desde los lados: `«SÉ REALISTA»`, `«NO FUNCIONA»`, `«BUSCA ALGO SEGURO»`.
- **`29.5s – 44.2s`** (*"Mira bien quién te aconseja... No aprendas a nadar con alguien que se está ahogando"*):
  - `29.8s–36.0s`: plano revelador al crítico sentado inmóvil en un sofá azul cubierto de polvo con cartel `10 AÑOS IGUAL` (`pull`, cero clipping).
  - `36.5s–44.2s`: transición a agua oscura nocturna 3D — una silueta azul hundiéndose hasta los hombros intenta darle indicaciones señalando, mientras nuestro stickman se detiene en el muelle firme observando con claridad.
- **`44.5s – 51.8s` (EL QUIEBRE — *"No creyeron en ti... Apaga el ruido."*):**
  - En **`50.5s`** (*"Apaga el ruido"*): presiona un interruptor / baja su celular → **SFX `POWER OFF` + flash dorado** → todas las burbujas de opinión azules se apagan de golpe y caen hechas polvo, encendiendo sus **grietas doradas Kintsugi**!
- **`52.0s – 65.8s`** (*"Y si te toca construirlo solo... Sígueme si ya dejaste de pedir permiso"*):
  - La escena se inunda de **luz ámbar de amanecer**: nuestro stickman construye solo una estructura/puente dorado luminoso en 3D (`52–57s`); en `56.5s` (*"los que de verdad valen la pena"*), **2 siluetas cálidas y leales** permanecen tranquilas a su lado mientras una multitud distante queda observando atrás desde la sombra. *Dolly-out* continuo hasta `65.8s`.

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, ~65.8s, H.264 `yuv420p`, AAC 192 kbps) y `qc.py` confirmando voz cristalina (`~-14.5 LUFS`) con música suavemente debajo sin competir nunca con la narración.
2. Revisa recortes ampliados en momentos de contacto (mesa, sofá, cama, muelle) y extrae hoja de contacto de **12 fotogramas** (`output/preview_s4_e02_es.jpg`) verificando subtítulos limpios, tildes perfectas y cero clipping.
3. Guarda los scripts en `s4_e02/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
