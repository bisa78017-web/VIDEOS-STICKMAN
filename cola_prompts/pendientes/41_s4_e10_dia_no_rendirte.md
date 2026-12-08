Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Cerramos por todo lo alto la **TEMPORADA 4 — GRAN EPISODIO FINAL (`S4E10`)** (la pieza más épica, emotiva y cinematográfica de todo el canal, con `voz_palabras.json` para subtítulos palabra a palabra + nuestro estilo 2D en 3D Noir Ámbar + Kintsugi + entornos monumentales + SFX especiales).
Vamos a producir **`output/s4_e10_dia_no_rendirte_es.mp4`** (**81.3 segundos exactos**, 1080x1920, H.264 + AAC).

### 0. REGLAS TÉCNICAS OBLIGATORIAS (T2 + `cola_prompts/REGLAS_EXTRA.md` — CERO BUGS VISUALES)
Aplica las 6 reglas de T2 **más** las Reglas 7, 8 y 9 de `cola_prompts/REGLAS_EXTRA.md`:
1. **Clamp obligatorio de subtítulos y etiquetas:** márgenes estrictos `left >= 90px`, `right >= 150px`, `top >= 190px`, `bottom >= 300px`. Ningún texto puede quedar cortado ni sin contraste.
2. **Subtítulos cinéticos editoriales:** frases cortas sincronizadas a la voz (3–6 palabras), tildes perfectas (`Á, É, Í, Ó, Ú, Ñ, ¿`), palabra clave en **oro ámbar**, siempre sobre degradado oscuro suave.
3. **Oclusión 3D real (`depthTest`) y cero contraluz invertido:** puente entre nubes, puertas, arco de fuego y personaje respetan profundidad real; **rim-light dorado brillante** frente al gran sol/amanecer final para no oscurecer nunca al stickman.
4. **Brillo mínimo en escenas frías (celular al 40%):** rim-light azul hielo claro en los recuerdos nocturnos del inicio.
5. **Micro-actuación humana:** vulnerabilidad real en las noches difíciles, orgullo tranquilo al ver sus cicatrices Kintsugi, respiración profunda en `61.7s` (*"Respira hondo"*) y mirada serena al horizonte infinito (cero pose palito tieso).
6. **Entornos 3D ricos en capas (Regla 7):** puente monumental 3D sobre un mar de nubes al crepúsculo; 3 flashes de recuerdos 3D ricos (escritorio nocturno bajo lluvia, pasillo de puertas cerradas, dormitorio mirando el techo); corredor de fuego/chispas doradas; y mirador final sobre un amanecer cósmico ámbar gigantesco.
7. **Caminatas estrictamente de perfil o 3/4 (45°–90°) (Regla 8):** NUNCA plano desde atrás alejándose con zancadas laterales.
8. **Cero clipping (Regla 9):** pies firmes en el puente de piedra y recuerdos; personaje acostado/sentado con `pull` limpio; revisa recortes ampliados en momentos de contacto.

### 1. LOCUCIÓN, MÚSICA CON DUCKING Y SFX ESPECIALES (SINCRONÍA AL MILISEGUNDO)
- **Locución protagonista (YA EN EL REPO):** `voces_t4/s4_e10_voz.mp3` (**80.25s**). Duración total del video: **81.3s**.
- **Música de fondo (YA EN EL REPO):** `beats edit/27 - Interstellar Cornfield Chase (Slowed Piano) [T4 Narrado].mp3` (tramo épico `0.0s → 81.3s` con fade-out suave en `79.5s–81.3s`).
- **Mezcla profesional de narración (`audio.py` + `qc.py`):**
  - **Voz cristalina al frente:** normalizada a `-14.5 LUFS` (compresión suave 3:1, `highpass 80 Hz`).
  - **Ducking automático cinematográfico:** piano arpegiado íntimo a `-25 dB` al principio, **crescendo emocional gradual a partir de `38.1s`** (*"Pero escúchame bien. Cada grieta..."*), alcanzando su máxima amplitud majestuosa (`-19 dB` bajo voz, `-15 dB` en las pausas de `61.7s` y `75.5s–81.3s`) sin tapar jamás una sola palabra.
  - **SFX especiales sincronizados (`-18` a `-22 dB`):** brisa de altura suave (`0–11s`), lluvia fina + puerta cerrándose en recuerdos (`16.4s`), latido calmo y resonancia dorada **Kintsugi soldándose en `40.1s–47.9s`**, sonido cálido de fuego/viento al atravesar el arco (`55.9s`), y respiración profunda + brisa luminosa en la cumbre (`61.7s–81.3s`).

### 2. COREOGRAFÍA VISUAL SINCRONIZADA A LOS TIMESTAMPS REALES DE LA VOZ
- **`0.0s – 11.5s`** (*"Algún día vas a mirar atrás... no haberte rendido la noche en que más querías soltarlo todo."*):
  - Gran puente de piedra 3D suspendido entre nubes en penumbra azul-ámbar suave. Nuestro stickman *Kintsugi* camina despacio **de perfil**, se detiene un instante y mira hacia atrás por encima del hombro con serenidad.
- **`11.9s – 25.8s`** (*"Vas a recordar los días en que trabajaste con el pecho apretado... si de verdad valía la pena tanto esfuerzo."*):
  - 3 recuerdos cinematográficos en luz **azul fría** (como ecos de toda la temporada):
    1. `11.9s–16.0s`: sentado en su escritorio nocturno bajo lluvia agotado (`pull`, cero clipping).
    2. `16.4s–19.8s`: frente a una fila de 3 puertas oscuras cerrándose una tras otra.
    3. `20.2s–25.8s`: acostado en su cama nocturna mirando el techo en silencio bajo luz de luna.
- **`26.3s – 37.5s`** (*"Nadie va a entender del todo cuánto te costó mantenerte de pie... volviste a intentarlo igual."*):
  - De regreso en el puente entre nubes bajo lluvia: cae de rodillas (`31.5s`), grietas oscuras cruzan su cuerpo… y en **`35.9s`** (*"volviste a intentarlo igual"*) apoya la mano en la piedra y vuelve a levantarse!
- **`38.1s – 50.8s` (EL CLÍMAX KINTSUGI — *"Pero escúchame bien. Cada grieta que te dejó el camino no te destruyó. Te moldeó..."*):**
  - Primer plano espectacular: exacto en **`40.1s`**, **cada grieta en su pecho, hombros y brazos se llena lentamente de ORO LÍQUIDO BRILLANTE KINTSUGI**, irradiando calor ámbar que seca la lluvia y derrite la oscuridad azul alrededor!
- **`51.4s – 61.2s`** (*"Porque el éxito real no es solo lo que consigues al final. Es la persona en la que te conviertes mientras atraviesas el fuego sin traicionarte."*):
  - Camina **de perfil** con paso majestuoso a través de un **corredor/arco de brasas y chispas doradas ascendentes en 3D** — el fuego no lo quema, lo ilumina aún más!
- **`61.7s – 81.3s`** (*"Respira hondo... No llegaste tan lejos solo para llegar hasta aquí... El mejor capítulo de tu vida empieza el día que decides no bajarte. Guarda este video..."*):
  - En **`61.7s`** (*"Respira hondo"*): llega al extremo abierto del puente frente a un **amanecer cósmico ámbar gigantesco sobre un mar de nubes doradas** (montañas lejanas, rayos volumétricos y polvo de oro en 3D).
  - Mira un segundo hacia el largo camino recorrido detrás, luego gira la cabeza **de perfil hacia el horizonte infinito**, completamente iluminado en *Kintsugi* dorado con respiración tranquila (*dolly-out* majestuoso y continuo hasta `81.3s`). Cierre editorial impecable: *"EL MEJOR CAPÍTULO EMPIEZA HOY."*

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, ~81.3s, H.264 `yuv420p`, AAC 192 kbps) y `qc.py` confirmando voz cristalina (`~-14.5 LUFS`) con el crescendo de piano épico debajo sin saturar.
2. Revisa recortes ampliados en momentos de contacto (escritorio, cama, puente, rodilla en piedra) y extrae hoja de contacto de **12 fotogramas** (`output/preview_s4_e10_es.jpg`) verificando subtítulos limpios, tildes perfectas y cero clipping.
3. Guarda los scripts en `s4_e10/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
