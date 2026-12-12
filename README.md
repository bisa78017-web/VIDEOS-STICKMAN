# VIDEOS-STICKMAN — Recursos para Edits de Motivación Stickman

Colección de audios para edits (`beats edit/`) y videos virales de referencia (`videos virales/`) del nicho **stickman motivación / dark psychology / disciplina**.

## Estructura del repositorio

```text
.
├── beats edit/              # 12 audios MP3 para edits (slowed, dark ambient, disciplina, emocional)
└── videos virales/
    ├── drleonkessel/        # Top 6 videos más virales de @drleonkessel (1080x1920 MP4)
    └── rise.of.within/      # Top 4 videos más virales de @rise.of.within (1080x1920 MP4)
```

## 1. Beats para Edits (`beats edit/`)

Basados en el estilo de `@getnorthrn`, `@animpact.en` y `@smarterchoicevs`:

1. `01 - Mockingbird (Slowed Edit) [Ref 1].mp3` — Emocional / slowed & reverb (ref. `@getnorthrn`)
2. `02 - Dark Discipline Beat - Stargeeks [Ref 2].mp3` — Beat oscuro viral de disciplina (ref. `@getnorthrn`)
3. `03 - DOOMTEKK (Slowed) - Vincce.mp3` — Dark phonk / electrónico slowed
4. `04 - MESMERIZED (Mega Slowed) - AKINATA.mp3` — Atmosférico mega-slowed oscuro
5. `05 - BEHEMOTH (Slowed & Reverbed) - CHIEF DORO.mp3` — Slowed & reverbed disciplina / obsesión
6. `06 - SUPREME (Super Slowed) - HZXK.mp3` — Mindset / gym super slowed
7. `07 - LOST ASTRONAUT (Slowed) - PINKY SMASH.mp3` — Atmosférico oscuro slowed
8. `08 - Apathetic - Lxzt.mp3` — Psicología oscura / emocional
9. `09 - ECLIPSER (Super Slowed) - PINKY SMASH.mp3` — Motivación / hábitos super slowed
10. `10 - byebye.wav - SXCREDMANE.mp3` — Edit beat oscuro / superación
11. `11 - UNDERJUMP (Slowed) - NILXRO.mp3` — Viral slowed beat para edits
12. `12 - discipline - HELLBLADE.mp3` — Dark motivational beat slowed

## 2. Videos Virales de Referencia (`videos virales/`)

### `@drleonkessel` — Top 6 más virales
1. `01 - 5.4M - Orgueil carburant.mp4` (5.4M vistas)
2. `02 - 5.0M - Ne laisse pas les autres choisir ton chemin.mp4` (5.0M vistas)
3. `03 - 3.4M - Remember who clapped when you fell.mp4` (3.4M vistas)
4. `04 - 3.1M - Personne n est juste troisieme.mp4` (3.1M vistas)
5. `05 - 2.5M - Talent Motivation Obsession.mp4` (2.5M vistas)
6. `06 - 2.2M - Motivation vs Discipline.mp4` (2.2M vistas)

### `@rise.of.within` — Top 4 más virales
1. `01 - 2.4M - Leaving the crowd.mp4` (2.4M vistas)
2. `02 - 1.4M - Being dropped was the foundation.mp4` (1.4M vistas)
3. `03 - 616K - One picked up an oar.mp4` (616.4K vistas)
4. `04 - 461K - Life hits every house.mp4` (461.4K vistas)

## 3. Motor de animación 2D (`tools/stickman/`)

Genera videos verticales 1080x1920 en el estilo de las referencias, con código (Python + skia + ffmpeg).

- `engine.py`: stickman articulado (poses, caminar, remar), luces, glow, desenfoque de profundidad, lluvia, textos tipo máquina de escribir, cajas de diálogo y render a MP4.
- `scenes.py`: 7 escenas de prueba (aula, podio, tres focos, el vacío, escaleras con lluvia, roca y bote en pantalla dividida).
- `showcase.py`: renderiza las escenas y las une con un beat.

```bash
apt-get install -y libegl1 libgl1   # dependencias de skia en Linux
pip install -r tools/stickman/requirements.txt
cd tools/stickman
python3 showcase.py --stills 3.0    # un PNG por escena (rápido)
python3 showcase.py                 # videos en output/prueba_estilos/
```

## 4. Piloto 01: THE EMPTY CROWD (`piloto_01/`)

Video vertical de 24 s: stickman 2D de tinta (animado a 12 fps) sobre un estadio 3D en Three.js (cámara a 30 fps), con estética noir ámbar y grietas kintsugi doradas.

- `audio.py`: genera los SFX (zumbido del reflector, latido que se acelera, paso en cemento a los 13.5 s y corte seco), detecta el drop de LOST ASTRONAUT, lo pone en el segundo 14.5 y normaliza la mezcla a -14 LUFS. También escribe `build/timeline.json`.
- `scene.html` + `scene.js`: la escena (gradas, multitud fantasma, luces, polvo, stickman 2D, textos dentro de las zonas seguras de TikTok).
- `render.cjs`: renderiza cada cuadro con Playwright/Chromium (WebGL por SwiftShader) y lo codifica con FFmpeg.

```bash
cd piloto_01
npm install
python3 audio.py                      # audio + timeline
node render.cjs --stills 1,13.5,17    # cuadros sueltos en build/stills/
node render.cjs                       # -> output/piloto_01_empty_crowd.mp4
```

## 5. Piloto 02: NADIE ESTABA MIRANDO (híbrido, español) (`piloto_02/`)

Video vertical de exactamente 22 s en español (`output/piloto_02_hibrido_es.mp4`). Conserva la misma estética que el piloto 01: noir ámbar, kintsugi dorado y personajes a 12 fps sobre una cámara a 30 fps. Esta vez la historia se entiende sin sonido y el audio está montado como un edit.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–6 s | Intenta alcanzar el micrófono y retrocede. Siluetas enormes con ojos brillantes lo señalan. Texto: `TODOS TE ESTÁN MIRANDO.` | Lowpass a 650 Hz y latido |
| 6–7.97 s | Plano cercano: levanta la cabeza, se encienden las grietas doradas, da un paso firme y agarra el micrófono | Bajón natural, paso y mano en el micrófono; corte limpio en 7.86 s |
| 7.97–11.4 s | Destello dorado y micro-shake. Se encienden las luces, las siluetas se vuelven polvo dorado y las gradas quedan vacías | DROP sin filtro |
| 11.4–14.3 s | Plano cerrado de dos personas mirando su celular | |
| 14.3–17.9 s | El único sin celular, con halo ámbar, se levanta, aplaude y asiente. Texto: `EL ÚNICO QUE CREYÓ.` | Aplausos en los bombos |
| 17.9–22 s | El héroe lo mira, se pone la mano en el pecho, inclina la cabeza y vuelve al micrófono. Textos: `NADIE ESTABA MIRANDO.` / `EXCEPTO QUIEN SÍ IMPORTABA.` | Textos en el beat |

- `audio.py`: toma LOST ASTRONAUT de 100.0 a 122.0 s, sintetiza los SFX, detecta el golpe real (107.968 s del MP3) y los bombos (flujo de graves), y normaliza a -13 LUFS con ganancia lineal sin limitador. Escribe `build/timeline.json`.
- `scene.js`: los cortes de plano se ajustan al bombo más cercano. Cada bombo principal hace un zoom punch de 1.8 % y un destello kintsugi.
- `render.cjs`: igual que en el piloto 01 (`--stills`, `--safe`, `--workers`).

```bash
cd piloto_02
npm install
python3 audio.py
node render.cjs --stills 1,12.5,19.3 --safe
node render.cjs                       # -> output/piloto_02_hibrido_es.mp4
```

## 6. Piloto 03: EL CAMINO PROPIO (español) (`piloto_03/`)

Video vertical de exactamente 22 s (`output/piloto_03_camino_propio_es.mp4`), con la misma marca: noir ámbar, kintsugi dorado y stickman a 12 fps sobre 3D a 30 fps. De la referencia (`02 - 5.0M - Ne laisse pas les autres choisir ton chemin`) se toma solo la escala: una carretera elevada sobre el abismo y un plano aéreo final. La autopista es un ANILLO cerrado desde el primer cuadro, así que la toma aérea revela el bucle sin explicarlo.

| Tiempo | Imagen | Audio (MESMERIZED 80-102 s) |
|---|---|---|
| 0–4.1 s | Plano elevado: autopista con bordes azul frío, ~225 siluetas encorvadas sobre pantallas azules. Él camina entre ellas, se detiene y gira hacia la izquierda. Texto: `EL CAMINO FÁCIL YA ESTÁ HECHO.` | Lowpass a 750 Hz, multitud marchando un paso por pulso y viento |
| 4.1–6.98 s | Sale de la fila hacia el borde: abismo con polvo y un resplandor ámbar lejano. Plano del pie en el borde: duda y retrocede medio paso. Las grietas doradas se encienden | Breakdown (83–86.8 s), respiración y pie que se levanta; corte casi seco en 6.8 s |
| 6.98–14.5 s | En el golpe da el paso al vacío: destello, impacto y un bloque de piedra y oro aparece bajo su pie. Un bloque nuevo en cada paso (8.73 / 10.46 / 12.17 / 13.88 s) | DROP (86.98 s) sin filtro, piedra y metal en cada bloque |
| 14.5–22 s | La grúa sube: el anillo completo con la multitud dando vueltas y el puente dorado saliendo recto hacia el horizonte ámbar. Una silueta sale del círculo y camina 2 bloques detrás de él. Textos: `EL TUYO NO EXISTE.` / `SE CONSTRUYE AL CAMINAR.` | Pasos cada 2 bombos, textos en el beat |

```bash
cd piloto_03
npm install
python3 audio.py
node render.cjs --stills 1,5.7,7.05,21.7 --safe
node render.cjs                       # -> output/piloto_03_camino_propio_es.mp4
```

## 7. Piloto 04: EL PLAN PERFECTO (español) (`piloto_04/`)

Video vertical de exactamente 22 s (`output/piloto_04_plan_perfecto_es.mp4`), con la misma marca: noir ámbar, kintsugi dorado y stickman a 12 fps sobre 3D a 30 fps. De la referencia (`06 - 2.2M - Motivation vs Discipline`) se toma solo la composición: 3 carriles paralelos bajo 3 focos con reflejo en el suelo (piso `Reflector` y reflejo 2D difuminado de cada personaje).

| Tiempo | Imagen | Audio (HELLBLADE 41-63 s) |
|---|---|---|
| 0–5.5 s | Tres carriles. `PERFECCIÓN` (foco azul frío) mide un plano con regla, borra y vuelve a medir. `MAÑANA` (gris azulado) sentado mirando el celular. `ACCIÓN` (ámbar tenue) apila el bloque #1 chueco; la pila se tambalea y se le cae encima, y se le abren grietas doradas. Los otros dos niegan con la cabeza. Texto: `EL PLAN PERFECTO NO CONSTRUYE NADA.` | Lowpass de 700 Hz que se abre hasta 6.5 s; lápiz, goma y regla (carril 1), piedra, derrumbe y escombros (carril 3) |
| 5.5–8.25 s | Zoom al carril 3: se sacude el polvo, coloca el bloque #2, tiembla y se agrieta. En 8.0 s sus grietas se encienden y sueldan el bloque en oro | Respiro seco de la pista (8.0–8.25 s) con la soldadura |
| 8.25–16.6 s | Destello e impacto en el golpe (8.255 s). Un bloque por bombo, cada vez más rápido; la cámara sube en contrapicado con la torre dorada. Contador #4 → #21 → #83 → #100 en ~16.3 s | DROP (49.255 s del MP3) abierto, golpe de piedra en cada bombo fuerte |
| 16.6–22 s | Plano abierto: la torre sale por arriba. `MAÑANA` sigue en el celular; `PERFECCIÓN` sigue con su plano cubierto de telarañas, en 0, mirando hacia arriba. Textos en 2 golpes: `MEJOR UN INTENTO HORRIBLE HOY` / `QUE UN PLAN PERFECTO NUNCA.` | Drop, textos en el beat |

Mezcla: -12.5 LUFS integrado, pico -1.5 dBFS. La saturación suave (tanh) se aplica solo al bus de efectos; la música no pasa por ella.

```bash
cd piloto_04
npm install
python3 audio.py
node render.cjs --stills 1,3.8,8.1,17.5 --safe
node render.cjs                       # -> output/piloto_04_plan_perfecto_es.mp4
```

## 8. Piloto 05: LO QUE COSTÓ (español) (`piloto_05/`)

Video vertical de exactamente 23.9 s (`output/piloto_05_lo_que_costo_es.mp4`), con la misma marca: noir ámbar, kintsugi dorado y stickman a 12 fps sobre 3D a 30 fps. De la referencia (`04 - 3.1M - Personne n est juste troisieme`) se toma solo el recurso narrativo: flashback y regreso a la escena inicial con luz nueva (de frío a amanecer ámbar). No hay podio ni gimnasio.

| Tiempo | Imagen | Audio (pista completa de `02 - 5.0M - Ne laisse pas...`) |
|---|---|---|
| 0–4.0 s | Umbral de piedra con luz neutra sobre piso espejado. El "intacto" cruza sin esfuerzo. Él llega tarde, encorvado, y levanta la barbilla. El observador se toca la muñeca y señala el reloj. Texto: `TE JUZGAN POR CUÁNTO TARDASTE.` | Intro (~-30 dB), pasos ligeros y pasos arrastrados, tic del reloj, toques en la muñeca |
| 4.0–8.0 s | Zoom al pecho y flashback azul frío. Arriba, el otro camina por un camino plano y limpio. Abajo, él sube una ladera con una roca enorme a la espalda. El suelo se agrieta y se rompe, y cae al pozo con grietas oscuras | Corazón, pasos sobre grava, crujidos, derrumbe, caída |
| 8.0–9.9 s | Fondo del pozo en penumbra, con la roca encima. Se mira las manos. En 9.2 s apoya la mano firme en la piedra, mira hacia arriba y se enciende la primera chispa dorada en su pecho | Caída casi a silencio de la pista, respiración y mano contra la piedra |
| 10.0–17.0 s | DROP: destello de oro e impacto. Tres planos cortados en el beat: rompe la roca (12.45 s), escala mientras el oro llena sus heridas (14.8 s) y sale a un amanecer ámbar gigante con polvo dorado | Drop natural (+20.8 dB), estallido de piedra y agarres en el pulso (128 BPM) |
| 17.0–23.9 s | Corte al MISMO encuadre del segundo 0, ahora inundado de luz ámbar. El "intacto" se ve pálido y plano. Él cruza el umbral a pasos firmes en el beat, a contraluz, con las grietas doradas brillando. El observador baja la mano. Textos: `NO SABEN DESDE DÓNDE EMPEZASTE.` / `NI LO QUE TE COSTÓ LLEGAR.` | Micro-respiro natural (17.15–17.6 s), pasos firmes |

Mezcla: ganancia lineal uniforme de +4.3 dB, sin compresor. Resultado: -12.6 LUFS integrado (drop 10–17 s: -10.6 LUFS) y pico de -1.6 dBFS. La saturación suave se aplica solo al bus de SFX.

```bash
cd piloto_05
npm install
python3 audio.py
node render.cjs --stills 1.8,6.5,9.6,10.9,16.3,23.5 --safe
node render.cjs                       # -> output/piloto_05_lo_que_costo_es.mp4
```

## 9. Piloto 06: EL MISMO GOLPE (español, pantalla dividida) (`piloto_06/`)

Video vertical de exactamente 23 s (`output/piloto_06_mismo_golpe_es.mp4`) en pantalla dividida horizontal 50/50, con una línea fina en el centro. Los dos paneles tienen el mismo barranco y el mismo encuadre: pendiente a la derecha, pared a la izquierda y foco cenital. De la referencia (`04 - 461K - Life hits every house`) se toma solo el formato. Cada panel es un render 3D propio, con su cámara y su viewport, y lleva encima el stickman de tinta a 12 fps.

| Tiempo | ARRIBA: `ESCAPAR` (azul gris frío, lluvia) | ABAJO: `ENFRENTAR` (carbón que pasa a ámbar) | Audio (`09 - ECLIPSER`, de 12.0 a 35.0 s) |
|---|---|---|---|
| 0–5 s | Una roca gigante baja rodando. Él entra en pánico, se da la vuelta y huye | La misma roca. Él se planta y la frena con las manos y el hombro. Texto sobre la línea: `EL MISMO PROBLEMA.` | Lowpass de 750 Hz que se abre hasta 7 s, roca rodando y temblor |
| 5–8.95 s | La roca se clava y bloquea la única salida. Él queda agachado contra la pared, bajo la lluvia | El peso lo empuja casi de rodillas y aparecen grietas kintsugi. A los 8.5 s se encienden en oro y alza el puño | Respiro natural (8.75–8.98 s) y piedra crujiendo |
| 9.0–17.5 s | La roca sigue entera. Él se sienta derrotado y no se mueve | 9.00 s: destello y golpe, la roca se parte en bloques con vetas de oro. En cada beat jala un bloque y sube: escalera kintsugi hacia el amanecer | Drop (21.0 s del MP3) e impacto de piedra rota. Los bloques caen en los kicks (130.7 BPM) |
| 17.5–23 s | Sigue agachado frente a la roca, en penumbra azul | En la cima, erguido y brillando frente a un horizonte ámbar gigante. Texto en 2 golpes: `LO QUE TE APLASTA` / `ES EL MATERIAL PARA SUBIR.` | Pista abierta |

Mezcla: ganancia lineal uniforme de -8.3 dB. Resultado: -12.5 LUFS integrado y pico de -3.9 dBFS. El RMS de 25 ms cae a -33 dB en 8.975 s y salta a -13 dB en 9.000 s.

```bash
cd piloto_06
npm install
python3 audio.py
node render.cjs --stills 3,6.5,8.8,9.05,14.6,20 --safe
node render.cjs                       # -> output/piloto_06_mismo_golpe_es.mp4
```

## 10. Piloto 07: EL ENEMIGO EN LA CUERDA (español, plot twist) (`piloto_07/`)

Video vertical de exactamente 22 s (`output/piloto_07_enemigo_cuerda_es.mp4`). De la referencia (`02 - 1.4M - Being dropped was the foundation`) se toma solo la composición vertical: pared de acantilado de perfil, abismo y cuerda desde el borde. La historia y los elementos son propios.

| Tiempo | Imagen | Audio (`11 - UNDERJUMP`, de 58.0 a 80.0 s) |
|---|---|---|
| 0–4.8 s | Trepa por la cuerda en un acantilado carbón con resplandor ámbar arriba. Una silueta encapuchada de ojos azul frío aparece en el borde, se agacha y corta la cuerda en 3.5 s. Él cae golpeándose contra la pared, con chispas y grietas nuevas. Texto: `SIEMPRE HAY ALGUIEN FRENÁNDOTE.` | Lowpass de 800 Hz. Viento del abismo, cuerda que se tensa en cada agarre, corte seco en 3.5 s y golpes |
| 4.8–7.25 s | Contrapicado más cercano: cuelga de una mano de la roca, con la cuerda deshilachada, y mira a la silueta. Entre 6.0 y 7.0 s se encienden las grietas, apoya los pies en la pared y se encoge | Bajón natural del track (mínimo hacia 5.75 s), manos en la piedra y respiración tensa. El filtro se abre del todo justo en el drop |
| 7.25–11.5 s | DROP: destello dorado y temblor. Se impulsa en oro y aterriza firme en la cima (7.99 s, en el beat). La cámara gira a plano medio mientras él avanza en el beat y le arranca la capucha de un tirón (11.05 s) | Impacto dorado, aterrizaje en piedra, pasos y tela arrancada |
| 11.5–15.5 s | Debajo de la capucha está él mismo: la misma silueta en espejo, de sombra azul gris, con las mismas grietas pero apagadas. Inclina la cabeza y la sombra lo copia al mismo tiempo. Etiqueta: `TÚ MISMO.` | Brillo frío en el gesto del espejo |
| 15.5–22 s | Abre los puños y le tiende la mano. La sombra duda, apoya su mano y se disuelve en polvo dorado que entra en su pecho. Sus grietas se encienden al máximo frente al amanecer. Textos en el beat: `EL ENEMIGO NUNCA ESTUVO AFUERA.` / `PERO TAMPOCO EL HÉROE.` | Campanada al tocarse, granos dorados y golpe grave en la fusión (19.2 s) |

Mezcla: la música anterior al drop va 3 dB por debajo y después hay una ganancia lineal de -7.7 dB, sin compresor. Resultado: -12.6 LUFS integrado y pico de -3.6 dBFS. El RMS de 25 ms pasa de -20 dB (7.20 s) a -10 dB (7.25 s).

```bash
cd piloto_07
npm install
python3 audio.py
node render.cjs --stills 3.3,6.9,7.35,11.1,13,18.4 --safe
node render.cjs                       # -> output/piloto_07_enemigo_cuerda_es.mp4
```

## 11. Piloto 08: LA LÁMPARA EN LA OSCURIDAD (español) (`piloto_08/`)

Video vertical de exactamente 22 s (`output/piloto_08_lampara_oscuridad_es.mp4`). De la referencia (`01 - 5.4M - Orgueil carburant`) solo se toman el escritorio nocturno con lámpara cálida y el reloj de pared. No hay escuela, exámenes, ecuaciones ni etiquetas.

| Tiempo | Imagen | Audio (`05 - BEHEMOTH (Slowed & Reverbed)`, de 13.0 a 35.0 s) |
|---|---|---|
| 0–4.5 s | Mesa fría bajo una lámpara azul. Deja un boceto y 3 siluetas se ríen, niegan con la cabeza y vuelven a sus móviles azules. Él recoge la hoja, la arruga, se le encienden grietas débiles y se va. Texto: `SE RÍEN CUANDO APENAS EMPIEZAS.` | Lowpass de 750 Hz. Murmullos, risas lejanas, papel que se apoya y se arruga |
| 4.5–6.32 s | Cuarto a oscuras: escritorio, lámpara apagada, ventana nocturna. Se sienta y su mano busca el interruptor del cable. CLIC en 6.05 s | Silencio nativo del track (5.81–6.32 s). Solo suena el clic seco |
| 6.32–16 s | DROP: estallido ámbar de la lámpara, polvo 3D y órbita lenta de cámara. En cada kick la ventana alterna noches de luna, lluvia y amaneceres dorados, y el reloj gira. El boceto se multiplica en planos, piezas y prototipos que se juntan en una escultura geométrica dorada. Sus grietas se intensifican | Filtro abierto. Cortes de luz y micro-zoom en los kicks fuertes, garabatos de lápiz y destellos |
| 16–22 s | La misma mesa fría con los 3 en sus móviles. Él cruza brillando, sereno, hacia una puerta bañada en luz dorada. Ellos bajan los móviles y lo miran irse. Textos en el beat: `NO DISCUTAS EN LA MESA.` / `TRABAJA EN LA OSCURIDAD.` | Pasos y cierre en la puerta |

El golpe real del drop en el MP3 está en 19.32 s (6.32 s del video), unos 70 ms después del 6.25 s pedido. Todo el corte visual se sincroniza con ese golpe real. Mezcla: ganancia lineal de -9.4 dB, -12.5 LUFS integrado y pico de -4.9 dBFS.

```bash
cd piloto_08
npm install
python3 audio.py
node render.cjs --stills 0.6,5.9,6.6,12.5,19.6 --safe
node render.cjs                       # -> output/piloto_08_lampara_oscuridad_es.mp4
```

## 12. Piloto 09: SOLTAR EL PESO (español) (`piloto_09/`)

Video vertical de exactamente 22 s (`output/piloto_09_soltar_peso_es.mp4`). De la referencia (`05 - 2.5M - Talent Motivation Obsession`) solo se toma el escenario: barras horizontales sobre el abismo, con peldaños vistos de punta y haces de luz desde arriba. No hay etiquetas TALENT/MOTIVATION/OBSESSION ni brazo rojo.

| Tiempo | Imagen | Audio (`03 - DOOMTEKK (Slowed)`, de 2.25 a 24.25 s) |
|---|---|---|
| 0–5.2 s | Plano lateral con focos fríos azul gris. Avanza mano a mano arrastrando 3 cadenas gruesas atadas a los tobillos, con bloques de hierro grabados `PASADO`, `CULPA` y `MIEDO`. En 4.0 s el peso lo vence: se le suelta una mano y queda colgando de un brazo. Texto: `NO TE FALTA FUERZA.` | Lowpass de 750 Hz. Viento grave, eslabones, metal que cruje, manos sobre las barras y resbalón |
| 5.2–8.16 s | Plano cercano: cuelga temblando y mira las cadenas. Las grietas doradas se encienden en pecho y brazos. Sube la rodilla y agarra el primer eslabón | Respiro natural del track (mínimo en 7.87 s), brillo creciente y clink del agarre |
| 8.16 / 8.775 / 9.42 s | Los 3 golpes fuertes del beat: patada, destello dorado y temblor. Revientan `PASADO`, luego `CULPA` y por último `MIEDO` (con explosión de chispas). Cadenas y bloques caen al vacío | El filtro se abre en el ataque del primer golpe (8.07 s). 3 roturas metálicas secas y eslabones que se pierden en el abismo |
| 10.065–17.78 s | 4.º golpe (pico): los haces pasan de azul a ámbar y aparece polvo luminoso. Ya ligero, cruza 2 peldaños por cada beat con estela dorada y cámara en travelling lateral | Agarres metálicos y swooshes en el beat |
| 17.78–22 s | Salto final y aterrizaje en la plataforma ámbar. Mira atrás al abismo y camina hacia la luz. Textos en el beat: `TE SOBRA PESO` / `QUE YA NO ES TUYO.` | Aterrizaje y pasos |

Los golpes se miden sobre el MP3 (palmadas > 2 kHz) y la imagen se sincroniza con esos tiempos reales. Respecto a los tiempos aproximados pedidos (7.75 / 8.00 / 8.75 / 9.25 / 10.00 s), el respiro cae en 7.87 s y los golpes en 8.16, 8.775, 9.42 y 10.065 s. Las cadenas son una simulación verlet determinista: cada cuadro se recalcula desde t=0, así que los 3 workers del render dan el mismo resultado. Mezcla: ganancia lineal de -8.3 dB, -12.6 LUFS integrado y pico de -3.5 dBFS.

```bash
cd piloto_09
npm install
python3 audio.py
node render.cjs --stills 2.4,7.8,8.3,9.0,12,21 --safe
node render.cjs                       # -> output/piloto_09_soltar_peso_es.mp4
```

## 13. Piloto 10: TU YO DEL FUTURO (español) (`piloto_10/`)

Video vertical de exactamente 23 s (`output/piloto_10_yo_del_futuro_es.mp4`). De la referencia (`rise.of.within/01 - 2.4M - Leaving the crowd`) solo se toma la estética: escaleras monolíticas 3D con bordes luminosos, lluvia y la multitud abajo. No hay etiqueta BRO ni superdeportivos.

| Tiempo | Imagen | Audio (`08 - Apathetic`, de 0.0 a 23.0 s) |
|---|---|---|
| 0–5.2 s | Lluvia fría y multitud gris caminando en lo oscuro. Él (etiqueta `HOY`, grietas tenues) se separa, da media vuelta y sube solo. El borde de cada escalón se enciende en ámbar al pisarlo. Texto: `SUBIR SOLO DUELE AL PRINCIPIO.` | Lowpass muy leve (1100 Hz) que se abre hacia 5 s. Lluvia sobre piedra y pasos mojados |
| 5.2–7.85 s | Muy alto, en la tormenta: lluvia densa, relámpagos y sube encorvado. Resbala en 7.2 s y cae de rodillas | Tormenta (viento, lluvia densa, trueno), resbalón y golpe de rodillas |
| 7.85–9.6 s | Plano subjetivo: la multitud cómoda allá abajo. Vuelve a mirar arriba: cae un rayo ámbar y una figura dorada le tiende la mano | Bajón natural del track (mínimo en 8.09 s): lluvia suave, latido calmo y brillo |
| 9.6–14 s | Drop real (9.60 s): destello y agarra la mano. La lluvia se vuelve oro en una oleada y todos los bordes arden. Lo levanta, y en el plano medio se ve quién es: él mismo, erguido y todo de oro, con la etiqueta `TU YO DEL FUTURO` | Filtro abierto, mezcla cálida y campanitas suaves en cada beat (0.6 s) |
| 14–16.5 s | Suben juntos los últimos escalones | Pasos |
| 16.5–23 s | La cima: plataforma abierta frente a un amanecer ámbar con polvo dorado. Le apoya la mano en el hombro y se disuelve en partículas de luz que lo envuelven. Queda solo, erguido, mirando el horizonte. Textos en el beat: `NO TE RINDAS EN LA TORMENTA.` / `TU YO DEL FUTURO TE ESPERA ARRIBA.` | Viento suave y brillo de la fusión |

Los tiempos se midieron sobre el MP3. El drop real está en 9.60 s (se pidió 9.50 s) y toda la imagen va con el golpe real. Mezcla: ganancia lineal de -5.7 dB, -12.5 LUFS integrado y pico de -2.2 dBFS.

```bash
cd piloto_10
npm install
python3 audio.py
node render.cjs --stills 2.6,8.1,9.8,12.5,19 --safe
node render.cjs                       # -> output/piloto_10_yo_del_futuro_es.mp4
```

## 14. Piloto 11: LA TORMENTA Y EL REMO (español) (`piloto_11/`)

Video vertical de exactamente 21 s (`output/piloto_11_tormenta_remo_es.mp4`). De la referencia (`rise.of.within/03 - 616K - One picked up an oar`) solo se toma la estética: bote de madera sobre olas oscuras bajo un foco volumétrico. No hay pantalla dividida, ni pareja, ni casa.

| Tiempo | Imagen | Audio (`02 - Dark Discipline Beat`, de 0.0 a 21.0 s) |
|---|---|---|
| 0–4.8 s | Océano nocturno 3D con lluvia fría y un foco volumétrico sobre el bote. Él rema solo. Al fondo pasa rápido una lancha blanca con neón azul, llena de siluetas grises mirando el móvil, y gira para alejarse de las nubes negras. Delante se levanta la ola gigante. Texto: `TODOS BUSCAN UN MAR EN CALMA.` | Lluvia fuerte, mar picado, madera que cruje y chapoteo de cada remada |
| 4.8–7.0 s | La ola golpea (5.0 s) y levanta el bote unos 45°. Rema desesperado y el remo se parte en 6.5 s: la pala sale volando | Golpe de ola y crujido seco de madera astillada en 6.5 s |
| 7.0–8.95 s | Primer plano con el horizonte inclinado: cae sobre las tablas mojadas y mira las dos mitades. Sus grietas se encienden en el pecho y los brazos. Junta las piezas y las suelda con una línea de oro kintsugi entre chispas, y hunde el remo en el agua | Golpe contra la madera, respiración, brillo que sube y siseo dorado de la soldadura |
| 8.95–10.2 s | Drop real (9.40 s): destello dorado y sacudida. El bote rompe de frente la cresta de la ola en espuma dorada, con una explosión de chispas | Golpe de agua y brillo |
| 10.2–16.9 s | Cada remada cae en el beat (cada 2 pulsos de 0.4685 s) y deja ondas concéntricas doradas sobre el agua negra. Las nubes se abren y la luz pasa de azul frío a ámbar, con el sol reflejado en el mar | Chapoteos y campanitas suaves en cada remada |
| 16.9–21 s | Tras el micro-respiro del track (16.47–16.90 s), plano general elevado que sube despacio. Atrás, en la niebla azul fría, la lancha parada y apagada, que nunca cruzó la tormenta. Delante, el bote avanza sereno sobre agua dorada hacia el amanecer. Textos en el beat: `EL MAR NUNCA SE CALMÓ.` (16.9 s) / `TÚ APRENDISTE A NAVEGARLO.` (18.78 s) | Ola de calidez, chapoteos suaves y fade-out entre 20.5 y 21.0 s |

Los tiempos se midieron sobre el MP3. El drop real está en 9.40 s (se pidió entre 9.0 y 9.5 s) y el golpe tras el micro-respiro, en 16.90 s. Toda la imagen va con los golpes reales.

El mar es un shader propio con la altura calculada igual en GLSL y en JS, para que el bote flote sobre la misma ola que se ve. El stickman y el remo se dibujan en lienzos 2D montados como planos dentro y fuera del casco, así que la borda los tapa de forma natural.

Mezcla: ganancia lineal única de +1.7 dB, sin compresión, así que el salto de dinámica del drop se mantiene. Resultado: -12.5 LUFS integrado y pico de -1.2 dBFS.

```bash
cd piloto_11
npm install
python3 audio.py
node render.cjs --stills 3,6.6,8.5,9.6,13,19 --safe
node render.cjs                       # -> output/piloto_11_tormenta_remo_es.mp4
```

## 15. Piloto 12: EL RELOJ DE ARENA (español, 100 % original) (`piloto_12/`)

Video vertical de exactamente 22 s (`output/piloto_12_reloj_arena_es.mp4`). Es el primer piloto que no parte de ningún video de `videos virales/`: historia, escenario y composición son propios, con la firma de la serie (Noir Ámbar, grietas kintsugi, stickman de tinta a 12 fps sobre 3D a 30 fps).

| Tiempo | Imagen | Audio (`01 - Mockingbird (Slowed Edit)`, de 0.0 a 22.0 s) |
|---|---|---|
| 0–5.0 s | Sala 3D oscura con un reloj de arena gigante de cristal lleno de arena dorada brillante. En primer plano, él encorvado frente a una pantalla vertical flotante de luz azul fría. En cada *swipe* (1.5, 2.8 y 4.0 s) salen corazones y estrellas azules que se apagan en 0.5 s, y el chorro del reloj se acelera y vacía el bulbo superior. Texto: `NO ESTÁS PERDIENDO DINERO.` | Intro íntimo (≈ −32 dB), arena cayendo, *swipes* suaves y pulsos digitales fríos al apagarse los likes |
| 5.0–6.0 s | Levanta la cabeza hacia el reloj: arriba ya casi no queda nada, solo un hilo de oro | Arena fina |
| 6.0–7.985 s | Primer plano frente a la pantalla. Sus grietas se encienden en pecho y brazos y aprieta el puño. Golpe seco real en 7.70 s: el puñetazo raja la pantalla | Latidos, inspiración y cristal que se raja en 7.70 s |
| 7.985–9.0 s | Drop real (7.985 s): la pantalla estalla en fragmentos azules que se vuelven oro, se disuelve el bulbo inferior y la sala se baña en ámbar. Venas de oro kintsugi se abren por el suelo. Corre al reloj | Estallido de cristal, golpe grave, brillo y pasos |
| 9.0–13.8 s | No intenta detener la arena: mete las manos bajo el chorro. Atrapa un puñado cada 2 pulsos (9.34, 10.11, 10.88, 11.65, 12.41 y 13.18 s) y, en el pulso siguiente, ese puñado vuela y se solidifica en oro. Así se levantan tres bloques en escalera, el arco del puente, su tablero con tirantes de luz y un gran arco-portal | Arena que se derrama y un golpe con campana en cada pieza |
| 13.8–22 s | Tras el micro-respiro (13.81–14.14 s), *zoom-out* lento desde 14.14 s. Cae el último grano y el bulbo superior queda vacío, pero no hay arena perdida: el suelo entero brilla con venas de oro, junto a la obra construida, bajo un amanecer ámbar abierto. Él, erguido y en paz. Textos en el beat: `NO PUEDES DETENER EL TIEMPO.` (14.34 s) / `PERO SÍ ELEGIR` + `EN QUÉ SE CONVIERTE.` (17.41 s) | Ola cálida, brillo y el tic del último grano |

Los tiempos se midieron sobre el MP3:
- El golpe seco previo cae en 7.70 s y el drop real en 7.985 s, dentro de la ventana pedida de 7.5–8.0 s. El puñetazo va en 7.70 s y el estallido en 7.985 s.
- El micro-respiro va de 13.81 a 14.14 s, con el golpe en 14.14 s.
- El pulso es de 0.3845 s.

Mezcla: el track ya llega a −9.9 LUFS. Para que el conjunto quede en −12.5 LUFS hace falta una ganancia lineal única de −2.7 dB, en lugar de los +3 dB del guion. Es una ganancia sin compresión, así que el salto intro → drop se mantiene: ≈ +19 dB de media y más de +30 dB entre el valle de 7.68 s y el golpe de 8.0 s. Pico final de −1.1 dBFS.

```bash
cd piloto_12
npm install
python3 audio.py
node render.cjs --stills 1.6,5.6,7.8,8.1,12,19 --safe
node render.cjs                       # -> output/piloto_12_reloj_arena_es.mp4
```

## 16. Temporada 2 · E01: EL GLOBO DE LOS LIKES — VALIDACIÓN vs RAÍCES (español, 100 % original) (`s2_e01/`)

Video vertical de exactamente 22 s (`output/s2_e01_raices_vs_aplausos_es.mp4`). Es el primer episodio de la temporada 2 y aplica sus 6 reglas técnicas:
- clamp de textos y etiquetas a `left ≥ 90`, `right ≥ 150`, `top ≥ 190` y `bottom ≥ 280` px;
- degradado oscuro detrás de todo texto;
- oclusión 3D real: los stickmen se dibujan en planos-lienzo dentro de la escena con `depthTest`, así la pala se hunde de verdad bajo el suelo;
- *rim-light* azul hielo en las escenas frías y dorado al final;
- micro-actuación con respiración, codos flexionados y giro de cabeza hacia la luz;
- validación automática del audio en `audio.py` y otra vez sobre el MP4 en `qc.py`.

| Tiempo | Imagen | Audio (`06 - SUPREME (Super Slowed)`, de 32.25 a 54.25 s) |
|---|---|---|
| 0–5.2 s | Escenario 3D amplio con una línea de suelo horizontal nítida. A la izquierda, `VALIDACIÓN` (azul frío): cinco pantallas pequeñas le lanzan corazones y aplausos. Con cada like, un globo azul luminoso atado a su cintura se infla y lo eleva sin esfuerzo, con las manos en la cintura y la mirada hacia abajo con soberbia. A la derecha, `RAÍCES` (kintsugi), en penumbra: cava cuatro veces y planta una semilla en 4.51 s. Texto: `LO QUE SUBE CON APLAUSOS...` | Intro con lowpass 650 Hz, notificaciones frías, inflado del globo, aplausos digitales y pala en la tierra |
| 5.2–7.75 s | Las pantallas se apagan y caen. Entra una ráfaga de viento frío lateral con líneas visibles. VALIDACIÓN se agarra de la cuerda y el globo se sacude y se raja en cada bombo del intro (6.07, 6.54, 6.84 y 7.18 s). RAÍCES, firme y apoyado contra el viento sobre su semilla | Apagado de pantallas, ráfaga, goma que cruje |
| 7.75 s | POP: el globo revienta en fragmentos fríos y VALIDACIÓN queda suspendido en el vacío | Silencio nativo del track + POP seco |
| 8.105–12 s | Drop real: flash dorado y sacudida. VALIDACIÓN cae en picada y se rompe en polvo de hielo, y la piel del globo cae aleteando. La cámara baja al corte transversal del suelo, que se vuelve translúcido, y una red inmensa de raíces de oro se revela desde la semilla | Impacto, caída, cristales fríos, ola grave |
| 12–15.5 s | En cada bombo sube un pulso dorado por las raíces y el pilar hexagonal de oro crece 0.3 m. Los 7 golpes son 12.22, 12.53, 13.19, 13.82, 14.12, 14.42 y 15.05 s. El pilar eleva a RAÍCES, firme en la brisa | Pulso grave + piedra + campana en cada bloque |
| 15.5–22 s | Plano general con *dolly-out* continuo hasta el último fotograma: arriba RAÍCES erguido en el amanecer ámbar, abajo la red de raíces, y a la izquierda solo el globo desinflado. Textos en el beat: `CAE CUANDO SE APAGA EL RUIDO.` (15.70 s) y `CONSTRUYE RAÍCES, NO APLAUSOS.` (18.23 s) | Ola cálida, brisa, brillos en cada texto |

Medido sobre el MP3:
- El silencio nativo real va de 7.68 a 8.09 s (mínimo −37 dB), no de 7.55 a 7.95 s. El POP va en 7.75 s, dentro de ese silencio.
- El drop real cae en **8.105 s** (40.355 s del MP3), no en 8.00 s. Flash, sacudida y caída van ahí.
- Los bombos (35–110 Hz) se detectan por código y mueven los pulsos de las raíces, el crecimiento del pilar y el micro-zoom.

Mezcla:
- El intro de esta pista suena nativamente tan fuerte como el drop: −9.7 dB RMS frente a −10.8 dB.
- Con lowpass 650 Hz y −6 dB, el intro quedaba en ≈ −16 dB, por encima del límite de −18 dB. `audio.py` añade el recorte que falta, con un total de −12.6 dB. Así el intro queda en −22.4 dB y el salto del drop en +12.6 dB.
- El post-drop se mantiene entre −10.2 y −11.9 dB RMS por segundo. Loudness: −11.5 LUFS después del drop y −12.6 LUFS integrado en los 22 s. Pico: −1.8 dBFS.

```bash
cd s2_e01
npm install
python3 audio.py                      # valida la regla 6 (falla si no se cumple)
node render.cjs --stills 0.6,6,7.8,11.4,17 --safe
node render.cjs                       # -> output/s2_e01_raices_vs_aplausos_es.mp4
python3 qc.py                         # ffprobe + RMS por segundo + output/preview_s2_e01_es.jpg
```

## 17. Temporada 2 · E02: LA JAULA DE ORO — ESTATUS vs LIBERTAD (español, 100 % original) (`s2_e02/`)

Video vertical de exactamente 22 s (`output/s2_e02_jaula_de_oro_es.mp4`). Usa las mismas 6 reglas T2 del E01:
- clamp de textos y etiquetas a 90/150/190/280 px;
- degradado detrás del texto;
- stickmen en planos 3D: los barrotes de la jaula tapan de verdad a ESTATUS por delante, y él tapa los de atrás;
- *rim-light* hielo/oro;
- micro-actuación;
- validación del audio en `audio.py` y sobre el MP4 en `qc.py`.

| Tiempo | Imagen | Audio (`04 - MESMERIZED (Mega Slowed)`, de 80.0 a 102.0 s) |
|---|---|---|
| 0–5.2 s | Salón monumental en penumbra azul: columnas de mármol, haces de luna y suelo pulido. `ESTATUS` (azul metálico) corre hacia una escalinata fría coronada por un trofeo-corona dorado que flota sobre un pedestal lujoso. `LIBERTAD` (kintsugi) camina sereno por un pasillo lateral sencillo con una chispa dorada en la mano. Texto: `NO TODO LO QUE BRILLA` / `ES VICTORIA.` | Breakdown natural con lowpass 700 Hz suave, pasos que corren, pasos serenos y brillo metálico del trofeo |
| 5.2–6.985 s | Plano cercano: ESTATUS sube jadeando, salta (6.0 s) y abraza el trofeo, triunfal (6.25 s). Una sombra cae desde arriba y él mira hacia ella | Jadeo, salto, destello del trofeo; respiro seco sin SFX desde 6.68 s |
| 6.985–11.5 s | Drop real con CLANG: una jaula de barrotes de oro frío cae del techo y lo encierra. Hay sacudida, chispas y flash. Mira alrededor, y entre 8.5 y 11.5 s sacude los barrotes en cada bombo con el trofeo en la otra mano. La cámara se aleja y deja la jaula brillante sola en la oscuridad fría | CLANG metálico + sub, barrotes que traquetean en 8 bombos |
| 11.5–14.5 s | Carril derecho: LIBERTAD llega a una puerta doble sencilla de madera. Gira su mano luminosa en la cerradura (11.945 s) y en el bombo de 12.27 s la puerta se abre de par en par a un amanecer ámbar infinito con polvo dorado | Llave, puerta que se abre, aire exterior y ola cálida |
| 14.5–22 s | Plano general con *dolly* continuo: a la izquierda, ESTATUS sentado solo en su jaula dorada abrazando el trofeo; a la derecha, la puerta abierta y LIBERTAD caminando libre hacia el horizonte. Textos en el beat: `ALGUNOS PERSIGUEN EL TROFEO.` (14.57 s) y `Y TERMINAN EN UNA` / `JAULA DE ORO.` (17.87 s) | Brisa, pasos lejanos y brillo en cada texto |

Medido sobre el MP3:
- El drop real cae en **6.985 s** (86.985 s del MP3), a 15 ms del 7.0 pedido. El CLANG va exactamente ahí.
- El respiro nativo de 6.70 a 6.96 s queda en −36 dB.

Mezcla:
- El corte empieza fuerte (−11 dB RMS los primeros 2 s) antes del breakdown. Por eso el lowpass de 700 Hz va acompañado de un recorte calculado de −6.6 dB, para que ningún segundo del intro supere −18 dB.
- Resultado: intro en −25.1 dB, salto del drop de +14.2 dB y post-drop entre −10.4 y −11.9 dB RMS por segundo.
- Loudness: −11.3 LUFS después del drop y −11.8 LUFS integrado.
- El track ya llega a ~0 dBFS, así que un limitador suave (`alimiter`) deja el pico en −1.1 dBFS.

```bash
cd s2_e02
npm install
python3 audio.py                      # valida la regla 6 (falla si no se cumple)
node render.cjs --stills 0.8,6.3,7.4,12.9,18.5 --safe
node render.cjs                       # -> output/s2_e02_jaula_de_oro_es.mp4
python3 qc.py                         # ffprobe + RMS por segundo + output/preview_s2_e02_es.jpg
```

## 18. Temporada 2 · E03: EL ESPEJO QUE MIENTE (español, 100 % original) (`s2_e03/`)

Video vertical de exactamente 22 s (`output/s2_e03_espejo_que_deforma_es.mp4`). Usa las mismas 6 reglas T2:
- clamp de textos a 90/150/190/280 px;
- degradado detrás del texto;
- stickmen en planos 3D con oclusión real: los cristales que caen delante lo tapan y los de atrás quedan detrás;
- *rim-light* hielo en el cuarto frío y oro después del golpe;
- micro-actuación;
- validación del audio en `audio.py` y sobre el MP4 en `qc.py`.

| Tiempo | Imagen | Audio (`01 - Mockingbird (Slowed Edit) [Ref 1]`, de 0.0 a 22.0 s) |
|---|---|---|
| 0–5.2 s | Cuarto frío azul-gris. El stickman kintsugi frente a un espejo monolítico gigante (vetas de brillo y filo luminoso) que llena el fondo. Su reflejo es DIMINUTO (la mitad de su tamaño), encorvado, gris y agrietado. Estira la mano dudando y el reflejo se encoge aún más del miedo. Texto: `LA MENTE SIEMPRE TE HACE` / `VER MÁS PEQUEÑO.` | Intro nativo (+3 dB uniformes), latido calmo y cristal que vibra |
| 5.2–7.7 s | Plano de perfil cercano: mira hacia abajo, luego sus manos. El oro se enciende del pecho al puño (5.9–6.7 s), cierra el puño, lo carga (6.8–7.5 s) y golpea | Encendido metálico, inhalación |
| 7.7 s | Golpe seco real de la pista: el puño impacta, el cristal se raja en telaraña desde el punto de impacto, con flash dorado y chispas | Grieta de cristal |
| 7.985–13.3 s | Drop real: el espejo estalla en 720 cristales 3D que caen en cámara lenta (×0.5) y reflejan destellos dorados. Detrás no había pared: hay una catedral/horizonte ámbar con columnas, arcos ojivales, sol bajo y rayos volumétricos. Él cruza el marco vacío (10.1 s en adelante) pisando el cristal que brilla en el suelo | Estallido + boom, lluvia de cristales, ola cálida, pisadas sobre cristal |
| 13.3–14.14 s | Micro-respiro natural: la luz baja un poco y la cámara gira detrás de él y sube | Respiro nativo (−16 dB) + exhalación |
| 14.14–22 s | En el golpe, su sombra se proyecta detrás de él en el suelo: GIGANTE y DORADA (lo contrario del reflejo diminuto). Camina sereno con *dolly* constante. Textos en el beat: `NO ERAS PEQUEÑO.` (14.545 s) y `SOLO MIRABAS EN` / `EL ESPEJO EQUIVOCADO.` (17.595 s) | Ola cálida, pasos serenos, brillo en cada texto |

Medido sobre el MP3:
- El golpe seco real cae en **7.70 s** y el drop real en **7.985 s**, no en 7.5 s. El impacto del puño va en 7.70 y el estallido en 7.985.
- El micro-respiro nativo va de 13.32 a 14.14 s.

Mezcla:
- +3 dB uniformes, como pide el guion.
- La pista tiene huecos nativos post-drop (~−15 dB en los segundos 10, 16 y 19). Para cumplir la regla 6 se aplica una nivelación lenta (ventana de 0.5 s, máx. +8/−5 dB) que no toca el micro-respiro.
- Resultado medido sobre el MP4: intro en −27.7 dB, salto de +17.3 dB en el drop y post-drop entre −10.5 y −12.4 dB RMS por segundo, excluyendo el micro-respiro (−16.2 dB).
- Esta pista es brillante y mide ~1 dB más en LUFS que en RMS: −9.7 LUFS post-drop. Para quedar en −11/−12 LUFS habría que salir del rango RMS de la regla 6, y se priorizó la regla 6.
- Pico: −0.6 dBFS con `alimiter`.

```bash
cd s2_e03
npm install
python3 audio.py                      # valida la regla 6 (falla si no se cumple)
node render.cjs --stills 1,6.6,7.8,9.6,15,19.5 --safe
node render.cjs                       # -> output/s2_e03_espejo_que_deforma_es.mp4
python3 qc.py                         # ffprobe + RMS por segundo + output/preview_s2_e03_es.jpg
```

## 19. Temporada 2 · E04: LA PUERTA DEL ABURRIMIENTO — DOPAMINA vs SILENCIO (español, 100 % original) (`s2_e04/`)

Video vertical de exactamente 22 s (`output/s2_e04_puerta_del_aburrimiento_es.mp4`). Usa las mismas 6 reglas T2:
- clamp de textos y de las etiquetas `DOPAMINA` / `ABURRIMIENTO` a 90/150/190/280 px;
- degradado detrás del texto;
- planos 3D con oclusión real: la estampida y el protagonista se ordenan por profundidad, y el marco de la puerta gris lo tapa al entrar;
- *rim-light* hielo en el pasillo y el cuarto (filos luminosos en puerta y muros) y oro después del drop;
- micro-actuación: niega con la cabeza, pie impaciente, manos sobre las rodillas, gestos de "crear" hacia cada estructura;
- validación del audio en `audio.py` y sobre el MP4 en `qc.py`;
- **cero clipping:**
  - sentado, su plano 2D se adelanta hacia la cámara para que la silla no le corte las piernas;
  - en el cubículo, cada silueta se sienta de perfil en un taburete frente a su mesa con pantalla, pegada al muro que se cierra (nada flota ni atraviesa suelo o paredes);
  - las estructuras del universo nunca quedan sobre el camino que él recorrerá;
- **caminata de perfil:** en el universo la cámara va a su lado (80° → 56°) en vez de detrás.

| Tiempo | Imagen | Audio (`07 - LOST ASTRONAUT (Slowed)`, de 100.0 a 122.0 s) |
|---|---|---|
| 0–4.5 s | Pasillo con dos puertas. `DOPAMINA`: portal gigante de neón azul/violeta con íconos flotantes (corazones, play, campanas, burbujas, 99+) y una estampida de 170 siluetas que entran corriendo. `ABURRIMIENTO`: puerta gris sencilla, vacía. El stickman kintsugi mira la azul, niega con la cabeza y cruza solo la gris. Texto: `TODOS HUYEN DEL SILENCIO.` | Lowpass 650 Hz + recorte calculado (−7.4 dB), zumbido de neón, notificaciones, estampida; portazo y silencio profundo |
| 4.5–7.98 s | Cuarto gris vacío con una silla y un reloj de pared. Se sienta inquieto y mueve el pie (4.9–6.4 s). Luego se calma, apoya las manos en las rodillas y nace una chispa dorada en su pecho | Silla, pie que golpetea, exhalación y 3 tics secos (6.6 / 7.1 / 7.6 s) en la caída natural del track (−45 dB) |
| 7.98–16 s | Drop real: flash y sacudida. Los muros se abren hacia afuera y se disuelven en un universo dorado: nebulosa ámbar, rejilla de luz, polvo dorado. En cada uno de los 23 bombos entre 8.4 y 16 s brota una estructura (engranajes, planos-plano luminosos, aristas geométricas, constelaciones, haces de luz) unida a la anterior por una red de luz, mientras él camina maravillado señalándola con la mano | Boom + ola cálida; una campanita afinada en cada bombo |
| 16–18.5 s | Corte comparativo: detrás de `DOPAMINA` el pasillo azul se estrecha (muros y techo se cierran) hasta un cubículo claustrofóbico con siluetas encorvadas frente a pantallas que se desplazan en bucle | Zumbido frío de pantallas y notificaciones |
| 18.5–22 s | Regreso al universo ámbar con *dolly* continuo mientras camina libre. Textos en el beat: `DETRÁS DEL ABURRIMIENTO` (18.96 s) y `VIVE TU MEJOR IDEA.` (20.415 s) | Ola cálida, pasos, brillo en cada texto |

Medido sobre el MP3: el drop real cae en **7.98 s** (107.98 s del MP3), 20 ms antes del 8.00 pedido. El filtro se abre y el flash va exactamente ahí.

Mezcla (medida sobre el MP4):
- intro 0–7.5 s en −30.9 dB (máx. por segundo −23.2) y bajón 6.5–7.9 s en −45.3 dB;
- salto de +18.1 dB en el drop (+18.2 dB en la ventana 8.00–9.00 s);
- post-drop entre −10.4 y −11.8 dB RMS por segundo;
- −11.6 LUFS después del drop y pico en −2.7 dBFS.

```bash
cd s2_e04
npm install
python3 audio.py                      # valida la regla 6 (falla si no se cumple)
node render.cjs --stills 0.8,5.3,8.2,12.5,17.2,20.5 --safe
node render.cjs                       # -> output/s2_e04_puerta_del_aburrimiento_es.mp4
python3 qc.py                         # ffprobe + RMS por segundo + output/preview_s2_e04_es.jpg
```

## 20. Temporada 2 · E05: EL PRIMER DOMINÓ (español, 100 % original) (`s2_e05/`)

Video vertical de exactamente 22 s (`output/s2_e05_primer_domino_es.mp4`). Usa las mismas 6 reglas T2:
- clamp de textos y de las etiquetas `DÍA 1` / `DÍA 7` / `DÍA 30` / `DÍA 100` / `AÑO 1` a 90/150/190/280 px;
- degradado detrás del texto;
- 13 fichas 3D reales (cada una 1.5× la anterior, de 12 cm a 15.6 m) con oclusión real sobre los actores; filo y vetas kintsugi doradas después del drop;
- **cero clipping:** cada ficha cae con su ángulo de guion, pero queda limitada por una prueba de colisión 2D (SAT) contra la siguiente. El resultado es una cadena apoyada, sin fichas que se atraviesen. Los bloques del muro aterrizan sobre el suelo y se deshacen en polvo, sin hundirse;
- **caminata de perfil:** en el plano final la cámara orbita de lado (78° → 46°) mientras él sube por la rampa de fichas caídas, con un anillo de montañas lejanas como fondo;
- *rim-light* hielo en la escena fría del amanecer bloqueado;
- micro-actuación: el espectador gris señala la ficha diminuta y niega riéndose, el stickman lo mira de reojo, se agacha y empuja con un solo dedo;
- validación del audio en `audio.py` y sobre el MP4 en `qc.py`.

| Tiempo | Imagen | Audio (`05 - BEHEMOTH (Slowed & Reverbed)`, de 13.0 a 35.0 s) |
|---|---|---|
| 0–4.5 s | Escena fría y monumental: un muro oscuro de 20 m bloquea el amanecer. Fila ascendente de fichas, de `DÍA 1` (a los pies del stickman) a `AÑO 1`. Un espectador gris señala la ficha diminuta y se burla. Texto: `UN PASO PEQUEÑO PARECE INÚTIL.` | Lowpass 700 Hz + recorte calculado (−14.3 dB), alarma de las 6:00 que se apaga, pasos tranquilos |
| 4.5–6.325 s | Primer plano de `DÍA 1` con borde hielo. El stickman se agacha, las grietas doradas se encienden hasta la punta del dedo y a los 6.05 s empuja con un dedo | Silencio natural del track (5.81–6.30 s) con un CLIC nítido a los 6.05 s |
| 6.325–14.44 s | Drop real: flash dorado, las vetas kintsugi recorren todas las fichas y la cámara acelera siguiendo la cascada. Hitos en los bombos: `DÍA 7` (7.135 s, chispas), `DÍA 30` (8.835 s, sacudida), `DÍA 100` (11.04 s, el suelo se enciende), `AÑO 1` (13.0 s) se inclina hacia el muro | Fichas progresivas en los bombos: tic → clac → THUM → BOOM |
| 14.44–15.6 s | Impacto colosal: el muro se desmorona en bloques luminosos, amanecer ámbar cegador y polvo dorado | Derrumbe + golpe grave |
| 15.6–22 s | La cámara orbita de lado mientras el stickman camina de perfil, sereno, subiendo la rampa dorada de fichas caídas, con montañas al fondo y el amanecer ámbar. Textos en el beat: `NO SUBESTIMES EL PRIMER DOMINÓ.` (16.095 s) y `UN DÍA DERROTA AL MURO ENTERO.` (20.835 s) | Música plena, pasos, brillo en cada texto |

Medido sobre el MP3:
- el drop real cae en **6.325 s** (19.325 s del MP3), 75 ms después del 6.25 pedido. El flash y la primera ficha van exactamente ahí;
- el silencio natural va de 5.81 a 6.30 s;
- hay una respiración nativa en 20.08–20.82 s. Se respeta, queda fuera de la comprobación post-drop y el segundo texto entra justo al salir de ella.

Mezcla (medida sobre el MP4):
- intro 0–5.5 s en −26.9 dB (máx. por segundo −25.9);
- silencio 5.85–6.31 s en −46.5 dB (5.75–6.00 s con el CLIC: −42.7 dB);
- salto de +16.2 dB en el drop;
- post-drop entre −10.8 y −12.3 dB RMS por segundo;
- pico en −1.1 dBFS.
- **Nota:** el track es muy brillante y con mucho grave, así que con el RMS de la regla 6 mide −9.0 LUFS y no los −11/−12 LUFS pedidos. Se priorizó la regla 6.

```bash
cd s2_e05
npm install
python3 audio.py                      # valida la regla 6 (falla si no se cumple)
node render.cjs --stills 1.5,5.4,6.05,9.0,13.2,16.5,21.8 --safe
node render.cjs                       # -> output/s2_e05_primer_domino_es.mp4
python3 qc.py                         # ffprobe + RMS por segundo + output/preview_s2_e05_es.jpg
```

## 21. Temporada 2 · E06: EL ASCENSOR ROTO — ATAJO vs PROCESO (español, 100 % original) (`s2_e06/`)

Video vertical de exactamente 22 s (`output/s2_e06_ascensor_roto_es.mp4`). Aplica las 6 reglas T2 y las reglas extra 7–9 de `cola_prompts/REGLAS_EXTRA.md`:
- clamp de textos y de las etiquetas `ATAJO` / `PISO N` / `PROCESO` a 90/150/190/280 px, con degradado detrás del texto;
- corte arquitectónico 3D de una torre de 60 pisos: hueco del ascensor con columnas de neón, escalera de piedra de peldaños volados (960 peldaños instanciados), apliques, señales de salida y placas de piso en cada rellano, ciudad nocturna de 260 edificios con ventanas encendidas, cielo estrellado que amanece;
- azotea rica: caseta con puerta abierta, tanque de agua, antena con baliza, parabólica, máquinas, guirnalda de bombillas y polvo dorado al viento;
- **cero clipping:** la puerta de la azotea gira hacia atrás y él aparece ya fuera del marco; su plano se adelanta al borde del peldaño; los pasajeros son hijos de la cabina y nunca cruzan el vidrio;
- **caminata de perfil:** en la escalera y en la azotea la cámara va de lado; el dolly-out final es frontal pero él está quieto, respirando;
- cuando se hace diminuto en el plano final se dibuja en 2D sobre el fotograma (el plano 3D perdería el trazo) y el sol sube para no taparlo;
- validación del audio en `audio.py` y sobre el MP4 en `qc.py`.

| Tiempo | Imagen | Audio (`03 - DOOMTEKK (Slowed)`, de 2.25 a 24.25 s) |
|---|---|---|
| 0–5.2 s | Corte de la torre: a la izquierda el ascensor de cristal azul (`ATAJO`) lleno de siluetas sube `PISO 1 → 25`; a la derecha el stickman (`PROCESO`) sube la escalera peldaño a peldaño. Texto: `EL ATAJO SIEMPRE PARECE MÁS RÁPIDO.` | Lowpass 650 Hz + recorte calculado, zumbido del ascensor, pasos sobre piedra |
| 5.2–8.07 s | En el `PISO 30` la cabina tiembla y frena entre chispas (chirrido a 7.0 s). CLANK a 7.75 s: apagón, luz de emergencia roja, las siluetas golpean el vidrio | Chirrido de freno, CLANK-BZZT en el respiro del track |
| 8.07–11.5 s | Drop real: flash dorado y sacudida. Él sube junto al ascensor varado, cada peldaño se enciende en oro en el bombo; gira la cabeza un instante hacia la cabina | Un escalón dorado por bombo |
| 11.5–16 s | La cámara se aleja: la luz de sus pasos asciende por la torre como un faro mientras la ciudad amanece | Arpegio ascendente de campanas |
| 16–22 s | Azotea al amanecer ámbar: sale por la puerta, camina de perfil y respira hondo. Dolly-out continuo hasta ver toda la torre con el ascensor azul varado muy abajo (luz roja intermitente). Textos en el beat: `HASTA QUE SE DETIENE A MITAD DE CAMINO.` (16.485 s) y `TUS PIERNAS NUNCA SE QUEDAN SIN LUZ.` (19.33 s) | Puerta, viento, pad cálido, brillo en cada texto |

Medido sobre el MP3:
- el drop real cae en **8.07 s** (10.32 s del MP3), 70 ms después del 8.00 pedido. El flash va exactamente ahí;
- el respiro del track va de 7.45 a 8.05 s y lleva el CLANK.

Mezcla (medida sobre el MP4):
- intro 0–7.5 s en −27.3 dB (máx. por segundo −25.6);
- respiro con el CLANK en −31.0 dB;
- salto de +17.0 dB en el drop (+16.9 dB en la ventana 8–9 s);
- post-drop entre −11.1 y −12.2 dB RMS por segundo; −11.0 LUFS post-drop; pico −2.3 dBFS.

```bash
cd s2_e06
npm install
python3 audio.py                      # valida la regla 6 (falla si no se cumple)
node render.cjs --stills 1.0,6.2,8.6,13.0,16.4,21.8 --safe
node render.cjs                       # -> output/s2_e06_ascensor_roto_es.mp4
python3 qc.py                         # ffprobe + RMS por segundo + output/preview_s2_e06_es.jpg
```

## 22. Temporada 2 · E07: LA BATERÍA AL 1% — ENTORNO QUE VACÍA vs ENERGÍA PROPIA (español, 100 % original) (`s2_e07/`)

Video vertical de exactamente 23 s (`output/s2_e07_bateria_al_uno_es.mp4`). Aplica las 6 reglas T2 y las reglas extra 7–9 de `cola_prompts/REGLAS_EXTRA.md`:
- clamp de textos y de los íconos de batería a 90/150/190/280 px; los íconos nunca se tapan entre sí; degradado detrás del texto;
- **entorno rico:**
  - plaza nocturna con suelo mojado de baldosas, fachadas con ventanas, tres pantallas publicitarias azules, farolas frías, bancos, bolardos, tendido eléctrico y llovizna;
  - se abre a un paseo marítimo de tablones con barandilla, faroles cálidos, bancos, palmeras, mar con reflejo del sol, islas lejanas y nubes;
- **cables 3D reales:**
  - tubos que salen del pecho de las 4 siluetas y se clavan en el suyo, con pulsos dorados viajando hacia ellas;
  - al arrancarlos, sus extremos salen despedidos, caen con gravedad y quedan tendidos en el suelo, apagados (nunca lo atraviesan);
- **caminata de perfil:** desde el drop la cámara va de lado y orbita de 84° a 64° sin pasar nunca por detrás. La compañera cálida camina en un carril más profundo, sin solaparse con él;
- micro-actuación: se encorva a medida que la batería baja, casi cae de rodillas al 1 %, se gira a mirar los cables, los agarra, los arranca y después camina cada vez más erguido;
- validación del audio en `audio.py` y sobre el MP4 en `qc.py`.

| Tiempo | Imagen | Audio (`09 - ECLIPSER (Super Slowed)`, de 12.0 a 35.0 s) |
|---|---|---|
| 0–6.0 s | Plaza azul-gris: él en el centro de 4 siluetas azules pegadas al móvil. Los cables succionan pulsos dorados de su pecho; su batería cae `90 → 80 → 45 → 15 → 3 %` mientras las de ellas se llenan de azul. Texto: `NO ESTÁS CANSADO DE VIVIR.` | Lowpass 650 Hz + recorte calculado, zumbido de drenaje, un blip descendente por cada pulso robado |
| 6.0–9.0 s | Plano cercano: `1%` parpadeando en rojo, casi de rodillas. Se gira a mirar los cables (7.2 s), último destello de sus grietas, los agarra y los arranca de un tirón a las 8.75 s | Pitido débil de batería baja; SNAP-CLACK seco en el respiro del track |
| 9.0–16.5 s | Drop real: flash dorado, sacudida, los cables caen apagados. Camina de perfil hacia el paseo marítimo al amanecer; su batería sube sola en cada bombo (`15 → 45 → 78 → 100 %`) y sus grietas se encienden en oro | Golpe cálido de recarga, un blip dorado ascendente por bombo, campanada de carga completa |
| 16.5–23 s | Al 100 %, otra silueta cálida lo alcanza y camina a su lado, sin cables; las dos baterías al 100 %. Dolly lateral continuo hasta el final. Textos en el beat: `ESTÁS CONECTADO A QUIEN TE VACÍA.` (17.57 s) y `CUIDA TU ENTORNO, CUIDA TU ENERGÍA.` (20.205 s) | Olas, pad cálido, pasos, brillo en cada texto |

Medido sobre el MP3:
- el drop real cae en **9.015 s** (21.015 s del MP3);
- el respiro del track (8.50–9.00 s) lleva el SNAP a las 8.75 s.

Mezcla (medida sobre el MP4):
- intro 0–8.5 s en −29.8 dB (máx. por segundo −25.2);
- respiro con el SNAP en −34.1 dB;
- salto de +19.3 dB en el drop;
- post-drop entre −11.0 y −11.2 dB RMS por segundo; −10.3 LUFS post-drop; pico −2.5 dBFS.

```bash
cd s2_e07
npm install
python3 audio.py                      # valida la regla 6 (falla si no se cumple)
node render.cjs --stills 0.8,6.6,8.85,12.4,18.4,22.6 --safe
node render.cjs                       # -> output/s2_e07_bateria_al_uno_es.mp4
python3 qc.py                         # ffprobe + RMS por segundo + output/preview_s2_e07_es.jpg
```

## 23. Temporada 2 · E08: LA MÁSCARA QUE PESA — APARENTAR vs SER REAL (español, 100 % original) (`s2_e08/`)

Video vertical de exactamente 22 s (`output/s2_e08_mascara_que_pesa_es.mp4`). Aplica las 6 reglas T2 y las reglas extra 7–9 de `cola_prompts/REGLAS_EXTRA.md`:
- clamp de textos y pastillas a 90/150/190/280 px; degradado detrás del texto;
- **entorno rico:**
  - galería de palacio nocturna con suelo de mármol a cuadros, alfombra azul con ribete dorado, techo artesonado, columnas, retratos de caras sonrientes, ventanales fríos y tres lámparas de araña;
  - al fondo, un portal que se abre a una terraza con balaustrada, colinas y cielo ámbar;
- **las máscaras son objetos 3D reales:** elipses extruidas con cara pintada, de frente parecen livianas y sonrientes; la órbita de cámara revela que son losas gruesas que doblan a quien las lleva;
- **sin atravesar nada:**
  - la máscara del héroe cae con gravedad calculada para tocar el suelo exactamente en el drop;
  - los 46 fragmentos siguen trayectorias balísticas hasta posiciones de reposo que no se solapan y que dejan libre el carril del héroe;
  - las siluetas van en carriles separados en profundidad;
- **caminata de perfil:** desde el drop, la cámara va de lado (88° → 70° → 84°) y nunca pasa por detrás. Cada paso cae en un bombo real del track;
- micro-actuación:
  - tiembla bajo el peso y se dobla cada vez más;
  - en el bajón, las grietas brillan y suelta las manos;
  - suspira de alivio y camina erguido;
  - una silueta que duda se detiene al verlo pasar y levanta un poco su propia máscara;
- validación del audio en `audio.py` y sobre el MP4 en `qc.py`.

| Tiempo | Imagen | Audio (`11 - UNDERJUMP (Slowed)`, de 58.0 a 80.0 s) |
|---|---|---|
| 0–2.2 s | De frente: fila de siluetas con máscaras sonrientes y ligeras. Pastilla `APARENTAR`. Texto: `FINGIR QUE ESTÁS BIEN` / `PESA MÁS QUE CAER.` | Lowpass 650 Hz + recorte calculado, crujido de porcelana |
| 2.2–5.2 s | Órbita lateral: las máscaras son losas enormes. Él avanza encorvado, cada vez más doblado | Pasos pesados |
| 5.2–7.25 s | Plano cercano: tiembla, las grietas doradas brillan. Suelta las manos a las 7.0 s; la máscara cae | Respiración agitada en el bajón natural del track; manos que sueltan |
| 7.25 s | Drop real: la máscara estalla contra el suelo en fragmentos, flash dorado | Estallido seco de porcelana/piedra |
| 7.8–15 s | Camina de perfil, erguido y brillando, entre los fragmentos. Pastilla `SER REAL`. Una silueta que duda lo mira y levanta su máscara | Pasos ligeros en cada bombo |
| 15–22 s | Plano abierto: la galería con las siluetas detrás; él sale por el portal hacia la terraza ámbar. Textos en el beat: `SUELTA LA MÁSCARA.` (16.14 s) y `TUS CICATRICES` / `NO TE HACEN DÉBIL.` (18.645 s) | Pad cálido |

Medido sobre el MP3: el drop real cae en **7.235 s** (65.235 s del MP3), primer instante a menos de 6 dB del pico.

Mezcla (medida sobre el MP4):
- intro 0–6.8 s en −27.2 dB (máx. por segundo −25.2);
- bajón 5.4–6.2 s en −41.4 dB;
- salto de +16.5 dB en el drop;
- post-drop entre −11.0 y −11.2 dB RMS por segundo; −10.5 LUFS; pico −1.6 dBFS.

```bash
cd s2_e08
npm install
python3 audio.py                      # valida la regla 6 (falla si no se cumple)
node render.cjs --stills 0.8,4.6,6.9,7.3,13.2,21.5 --safe
node render.cjs                       # -> output/s2_e08_mascara_que_pesa_es.mp4
python3 qc.py                         # ffprobe + RMS por segundo + output/preview_s2_e08_es.jpg
```

## 24. Temporada 2 · E09: EL FUEGO EN LA LLUVIA — EUFORIA vs CONSTANCIA (español, 100 % original) (`s2_e09/`)

Video vertical de exactamente 22 s (`output/s2_e09_fuego_en_lluvia_es.mp4`). Aplica las 6 reglas T2 y las reglas extra 7–9 de `cola_prompts/REGLAS_EXTRA.md`:
- clamp de textos y pastillas a 90/150/190/280 px; degradado detrás del texto;
- **entorno rico:**
  - valle nocturno con suelo de barro mojado que refleja los fuegos, charcos con salpicaduras de lluvia, rocas en primer plano y matas de hierba;
  - un círculo de menhires antiguos, pinos en capas y montañas lejanas;
  - cielo de tormenta con relámpagos que se abre en oro al final;
- **lluvia 3D diagonal** visible en todos los planos (regla 4), con rim-light azul hielo antes del drop y dorado después;
- **fuego de partículas 3D:** llamaradas de IMPULSO y EUFORIA, humo gris al apagarse, brasa diminuta, pilar de fuego con espirales de chispas;
- **sin atravesar nada:**
  - los troncos que lanza IMPULSO vuelan con balística hasta la pila;
  - él se sienta en un tronco real, con el plano adelantado hacia la cámara;
  - el héroe retrocede antes de que el pilar crezca;
  - al final los otros dos se detienen a distancia del pilar y del héroe;
- micro-actuación:
  - el héroe, arrodillado y encorvado, cubre la brasa con las manos en copa y tiembla bajo el aguacero;
  - sopla en el respiro y se protege la cara al estallar el fuego;
  - mira el pilar arrodillado y se levanta sereno;
  - IMPULSO grita con los brazos arriba y luego tirita sentado; EUFORIA baila entre las chispas y luego se abraza a sí mismo;
- validación del audio en `audio.py` y sobre el MP4 en `qc.py`.

| Tiempo | Imagen | Audio (`12 - discipline - HELLBLADE`, de 41.0 a 63.0 s) |
|---|---|---|
| 0–5.2 s | Tres fuegos bajo el aguacero. IMPULSO echa toda la madera (llamarada gigante, apagada a 3.5 s); EUFORIA hace estallar chispas (apagada a 4.5 s); CONSTANCIA protege una brasa diminuta. Pastillas `IMPULSO` / `CONSTANCIA` / `EUFORIA`. Texto: `CUALQUIERA ARDE UN DÍA.` | Lowpass 650 Hz + recorte calculado, aguacero, truenos, dos llamaradas y dos PSSSSH de vapor, crepitar diminuto |
| 5.2–8.26 s | Zoom al centro: la lluvia golpea su espalda, la brasa casi muere (6.5–7.8 s); sus grietas laten; sopla en el respiro (7.98 s) | Respiración contenida; soplo + WHOOSH de ignición en el respiro natural del track |
| 8.26–16 s | Drop real: la brasa estalla en un pilar de fuego ámbar con espirales de chispas. En cada bombo, el círculo de tierra seca crece y la lluvia se evapora a su alrededor | Rugido del pilar, chispas en cada bombo, siseo de evaporación |
| 16–22 s | Dolly-out: se levanta sereno; los otros dos, sin fuego, se acercan de perfil a su calor; el cielo se abre en oro. Textos en el beat: `LO DIFÍCIL ES NO APAGARSE` / `EN LA LLUVIA.` (16.545 s) y `PROTEGE TU LLAMA.` (19.245 s) | Pad cálido, brillo en cada texto |

Medido sobre el MP3:
- el drop real cae en **8.26 s** (49.26 s del MP3), primer instante a menos de 6 dB del pico;
- el respiro natural (8.00–8.20 s) lleva el soplo.

Mezcla (medida sobre el MP4):
- intro 0–8.0 s en −26.5 dB (máx. por segundo −22.1);
- respiro 8.00–8.20 s en −29.2 dB;
- salto de +16.3 dB en el drop;
- post-drop entre −11.0 y −11.1 dB RMS por segundo; −12.7 LUFS post-drop; pico −3.2 dBFS.

```bash
cd s2_e09
npm install
python3 audio.py                      # valida la regla 6 (falla si no se cumple)
node render.cjs --stills 0.8,3.7,7.4,8.5,13,21.5 --safe
node render.cjs                       # -> output/s2_e09_fuego_en_lluvia_es.mp4
python3 qc.py                         # ffprobe + RMS por segundo + output/preview_s2_e09_es.jpg
```

## 25. Temporada 2 · E10 (final): LA SILLA QUE DEJASTE ATRÁS — despedirte con gratitud de quien eras (español, 100 % original) (`s2_e10/`)

Video vertical de exactamente 23 s (`output/s2_e10_silla_que_dejaste_es.mp4`). Aplica las 6 reglas T2 y las reglas extra 7–9 de `cola_prompts/REGLAS_EXTRA.md`:
- clamp de textos y pastillas a 90/150/190/280 px; degradado detrás del texto;
- **entorno rico:**
  - cuarto pequeño y nostálgico con suelo de tablones, papel pintado de rayas, friso de madera, vigas y una bombilla fría colgando;
  - ventana de noche lluviosa con cortinas, estantería con libros, cuadros, cama, mesita con lámpara, cajas, alfombra, perchero, baúl y libros en primer plano;
  - puerta entreabierta con haz de luz ámbar y polvo en suspensión;
  - fuera: fachada, escalón, sendero, prado con flores, árboles, colinas y cielo de amanecer con polvo dorado 3D;
- **postura sentada correcta (regla 3 / 9):**
  - el asiento de la silla está a la altura exacta de su cadera;
  - las piernas van dobladas hacia delante sobre el borde y los pies apoyados en el suelo;
  - su plano está adelantado hacia la cámara, de modo que la silla nunca lo corta;
- **sin solaparse:**
  - las manos se encuentran en un punto entre los dos hombros (IK);
  - la mano en el hombro llega por debajo de su cabeza;
  - el protagonista se arrodilla con las espinillas hacia atrás, lejos de las rodillas del otro;
  - las pastillas no tapan a nadie;
- **caminatas de perfil:** el plano general es frontal y el dolly lateral va a 58–80° de la marcha; nunca desde atrás;
- **disolución:** 1800 partículas salen del cuerpo de la versión antigua (de los pies hacia arriba), viajan por curvas hasta su pecho, y sus grietas se encienden según cuántas han llegado;
- validación del audio en `audio.py` y sobre el MP4 en `qc.py`.

| Tiempo | Imagen | Audio (`08 - Apathetic - Lxzt`, de 0.0 a 23.0 s) |
|---|---|---|
| 0–5.2 s | Cuarto azul-gris: `TU YO DE ANTES` encorvado en la silla vieja; `HOY` camina hacia la puerta de luz ámbar, pero el otro le sostiene la mano (1.7 s). Se detiene y mira atrás con culpa. Texto: `CRECER TAMBIÉN ES` / `DESPEDIRTE DE QUIEN ERAS.` | Lowpass 900 Hz + recorte calculado, tono de habitación, crujidos de la silla, pasos suaves, roce de tela |
| 5.2–9.61 s | Plano medio: vuelve un paso, se arrodilla a su altura, le apoya la mano en el hombro e inclina la cabeza | Bajón emocional natural del track con latido calmo |
| 9.61–16.5 s | Drop real: flash cálido suave. La versión antigua levanta la cabeza en paz, le suelta la mano y se disuelve en partículas doradas que entran en su pecho; sus grietas se encienden. La silla queda vacía bajo una luz suave | Pad cálido, campanitas ascendentes, brillo en los bombos |
| 16.5–23 s | Se levanta, mira la silla una última vez, la puerta se abre del todo y él cruza hacia un amanecer ámbar inmenso. Textos en el beat: `GRACIAS POR TRAERME` / `HASTA AQUÍ.` (17.075 s) y `AHORA SIGO YO.` (19.83 s) | Puerta, viento suave y pájaros lejanos |

Medido sobre el MP3:
- el drop real cae en **9.61 s** (el prompt pedía 9.50; el track explota en 9.61);
- el bajón natural va de 7.85 a 9.55 s.

Mezcla (medida sobre el MP4):
- intro 0–9.2 s en −26.6 dB (máx. por segundo −23.7);
- bajón 8.00–9.25 s en −32.6 dB;
- salto de +14.9 dB en el drop;
- post-drop entre −11.0 y −11.6 dB RMS por segundo; −10.4 LUFS post-drop; pico −2.0 dBFS.

```bash
cd s2_e10
npm install
python3 audio.py                      # valida la regla 6 (falla si no se cumple)
node render.cjs --stills 0.8,4.5,9.2,11.2,17.2,22.4 --safe
node render.cjs                       # -> output/s2_e10_silla_que_dejaste_es.mp4
python3 qc.py                         # ffprobe + RMS por segundo + output/preview_s2_e10_es.jpg
```

## 26. Temporada 3 · E01: EL PRECIO DE DUDAR — SOBREPENSAR vs ACTUAR (español, 100 % original) (`s3_e01/`)

Video vertical de exactamente 22 s (`output/s3_e01_precio_de_dudar_es.mp4`). Abre la temporada 3: pantalla partida con telemetría en vivo. Aplica las 6 reglas T2 y las reglas extra 7–9 de `cola_prompts/REGLAS_EXTRA.md`:
- **pantalla partida:**
  - dos paneles 3D de 1080x860, renderizados en dos pasadas con viewport/scissor y una cámara propia cada uno;
  - en medio, una franja telemétrica de 200 px con dos ECG de `ESTRÉS` en barrido izquierda→derecha, con cabezal brillante y lecturas en LPM;
  - arriba (`SOBREPENSAR`) la línea es azul neón con picos rojos y pasa a alerta roja tras el drop; abajo (`ACTUAR`) es oro ámbar;
- **ECG sincronizado con el audio:**
  - los latidos de arriba son los pitidos reales de `anxious_ecg` (`audio.py` exporta sus tiempos en `timeline.json`), más un pico fuerte cada vez que retira la mano;
  - tras el drop, cada bombo del track más contratiempos aleatorios;
  - abajo: tres latidos tranquilos, UN solo pico enorme a los 2.5 s (cuando presiona `EMPEZAR`), latidos que se apagan, un `BEEP` limpio en el respiro y, tras el drop, una onda dorada casi plana con un bulto sutil cada tres bombos;
- **entorno rico (regla 7), el mismo cuarto en ambos paneles:**
  - pared de ladrillo, vigas, lámpara colgante y escritorio con monitor, lámpara de mesa, taza humeante y cables;
  - ventana con ciudad nocturna, estantería con libros, planta, póster, alfombra y polvo 3D;
  - reloj digital LED en la pared (también como HUD junto a cada pastilla);
  - pared de vidrio con la puerta iluminada, el letrero `EMPEZAR` y el botón luminoso;
  - fuera, una terraza de tarima con barandilla de vidrio, macetas, mesita con plato, libro y silla, y una ciudad 3D con ventanas encendidas bajo el amanecer;
- **caminatas de perfil (regla 8):**
  - arriba pasea de perfil, ida y vuelta, frente a la puerta;
  - abajo cruza el umbral de perfil con un dolly lateral a ~60° de la marcha;
  - nunca desde atrás;
- **cero clipping (regla 9):**
  - sentado con la cadera a la altura del asiento, los muslos sobre el borde y los pies en la tarima;
  - el plano está adelantado hacia la cámara;
  - la taza se dibuja delante del brazo solo mientras la sostiene; en la mesa (detrás de él) vuelve a la oclusión normal;
  - la puerta de abajo se cierra tras él para que el marco no entre en el plano de la terraza;
- validación del audio en `audio.py` y sobre el MP4 en `qc.py`.

| Tiempo | Panel de arriba: SOBREPENSAR | Panel de abajo: ACTUAR | Audio (`16 - Beat Hang Time (syxxsec)`, de 0.0 a 22.0 s) |
|---|---|---|---|
| 0–3.5 s | Estira la mano hacia `EMPEZAR` y la retira asustado tres veces; tiembla; su ECG da picos nerviosos | Respira hondo, sus grietas doradas se encienden y a los 2.5 s presiona el botón (chispas); la puerta se abre y entra la luz ámbar; UN solo pico | Lowpass 600 Hz y recorte calculado; pitidos rápidos de ECG, respiración tensa y un clic limpio a los 2.5 s |
| 3.5–6.95 s | Se mira la mano temblorosa y suda gotas frías; pasea de perfil y vuelve a la misma puerta; reloj `00:08 → 00:14` | Cruza el umbral de perfil hacia la terraza; su ECG baja a una onda dorada suave | Pasos suaves; de 6.55 a 6.95 s, respiro seco (−38 dB) con el `BEEP` limpio y la puerta |
| 7.0–16.5 s | Mismo cuarto con luz roja de alarma que pulsa con los bombos; la ventana pasa del día a la noche en time-lapse; reloj `01:00 → 03:00 → 06:00`; se agarra la cabeza y amaga otra vez sin tocar la puerta; ECG saturado | Drop exacto con flash dorado: sentado en la terraza al amanecer, toma la taza del plato (7.7 s), da un sorbo (8.6 s) y la deja (13.8 s); sonríe; polvo dorado, rayos de sol y ECG plano dorado | Filtro abierto, boom, shimmer, swell cálido, aire del amanecer, pitido de ECG en cada bombo y tintineo de taza |
| 16.5–22 s | Dolly continuo: sigue temblando y el ECG queda en alerta roja | Dolly continuo: mira sereno el horizonte dorado | Textos en el bombo, sobre la franja: `ACTUAR DUELE UN SEGUNDO.` (16.8 s) / `DUDAR TE CONSUME TODA LA VIDA.` (19.355 s) |

Mezcla (medida sobre el MP4): intro 0–6.5 s en −23.4 dB (máx. por segundo −21.0); respiro seco 6.60–6.95 s en −38.4 dB; salto de +11.6 dB en el drop de 7.00 s; post-drop entre −11.1 y −11.6 dB RMS por segundo; −10.1 LUFS integrado; pico −1.1 dBFS.

El track es casi plano, así que el drop se construye en el bombo real de 7.005 s: filtro y corte antes, apertura total en 7.00 s.

```bash
cd s3_e01
npm install
python3 audio.py                      # valida la regla 6 (falla si no se cumple)
node render.cjs --stills 1.6,3.0,4.6,8.9,12,19.6 --safe
node render.cjs                       # -> output/s3_e01_precio_de_dudar_es.mp4
python3 qc.py                         # ffprobe + RMS por segundo + output/preview_s3_e01_es.jpg
```

## 27. Temporada 3 · E02: EL MONSTRUO DE LAS 3 AM — POSPONER vs RESOLVER (español, 100 % original) (`s3_e02/`)

Video vertical de exactamente 22 s (`output/s3_e02_monstruo_tres_am_es.mp4`). Pantalla partida con un **reloj digital luminoso compartido** en la franja central (`23:00 → 04:00`). Cada salto de hora (`01:00`, `02:00`, `03:00`, `04:00`) cae en un bombo real del track y va acompañado de un pop del reloj, una sacudida arriba y un golpe con pitido. Debajo de los dígitos hay una barra de la noche marcada con las horas. Aplica las 6 reglas T2 y las reglas extra 7–9 de `cola_prompts/REGLAS_EXTRA.md`:
- **entorno rico (regla 7), el mismo dormitorio en ambos paneles:**
  - suelo de tablones, papel pintado con rayas, molduras y lámpara de techo;
  - cama con patas, cabecera acolchada, colchón, almohada y sábana 3D deformable;
  - mesita de noche con lámpara de pantalla y reloj LED que muestra la misma hora;
  - estante con libros y planta, cuadro sobre la cama;
  - ventana con luna, estrellas y ciudad (al amanecer, abajo), alféizar y cortinas;
  - armario, alfombra, pantuflas, cesta y polvo 3D;
- **sábana deformable:** una malla con caída lateral y a los pies, que se recalcula en cada fotograma:
  - arriba se la sube hasta tapar la cabeza (bulto sobre la cabeza) y tiembla cada vez más, con un golpe en cada hora;
  - abajo la echa hacia atrás para levantarse y, dormido, respira bajo ella;
- **cero clipping (regla 9):**
  - el cuerpo acostado se dibuja girado sobre la cadera, y la silueta 3D de la sábana recorta el trazo, así que nada asoma por encima del colchón;
  - se incorpora con las piernas sobre el colchón, se desliza hasta el borde de los pies, dobla las rodillas solo cuando ya pasan el borde y apoya los pies en el suelo;
  - se arrodilla frente a la sombra y la toca con ambas manos (IK);
- **caminatas de perfil (regla 8):** va hacia la esquina y vuelve a la cama de perfil, con la cámara de lado a ~80°;
- **la sombra:**
  - la pequeña es un bulto de tinta con dos ojitos fríos y borde azul hielo (regla 4), dibujado en un plano 3D apoyado en el suelo;
  - arriba crece con cada golpe grave y se acerca a la cama;
  - desde el drop es un monstruo colosal en 2D con muchos brazos, ojos con pupila roja y tentáculos que cuelgan del techo sobre la cama, y crece en cada hora;
- validación del audio en `audio.py` y sobre el MP4 en `qc.py`.

| Tiempo | Panel de arriba: POSPONER | Panel de abajo: RESOLVER | Audio (`15 - Beat Mina Oculta (Mondivasional)`, de 15.0 a 37.0 s) |
|---|---|---|---|
| 0–3.5 s (`23:00`) | Mira la sombra diminuta con fastidio, apaga la lámpara (1.05 s) y se tapa hasta la cabeza | Enciende su lámpara ámbar (0.75 s), echa la sábana hacia atrás, se sienta en el borde de los pies, se levanta y camina de perfil hacia la sombra | Lowpass 600 Hz y recorte calculado; tictac de reloj, respiración inquieta, clics de lámpara y golpes graves que crecen |
| 3.5–7.95 s (`23:05 → 00:30`) | Bajo la sábana que tiembla, la sombra crece al triple, le salen brazos y se acerca a la cama; estalla a los 7.8 s | Se arrodilla, la toca a los 4.5 s con sus manos kintsugi y la deshace en chispas doradas (desaparece a los 6.3 s); vuelve de perfil hacia la cama. A los 7.55 s, clic de lámpara | Pasos suaves y brillo al tocarla; de 7.55 a 7.95 s, silencio tenso (−37 dB) con el clic seco y el estallido grave |
| 8.0–16.5 s (`01:00 → 04:00`) | Impacto y sacudida: el monstruo colosal llena el cuarto y crece en cada hora; tentáculos sobre la cama; a las 02:00 se asoma con ojos asustados y vuelve a esconderse | Duerme profundamente (ojos cerrados, sonrisa, respiración bajo la sábana); entra la luz ámbar del amanecer por la ventana con rayos y polvo dorado | Filtro abierto, impacto, golpe con doble pitido de reloj en cada hora (8.0 / 10.34 / 12.365 / 15.59 s), swell cálido y aire de madrugada |
| 16.5–22 s (`04:00`) | Dolly continuo: el monstruo ocupa el techo sobre el insomnio azul | Dolly continuo: cuarto sereno en los primeros rayos | Textos en el bombo: `LO QUE IGNORAS DE DÍA` (16.68 s, encima de la franja) / `SE VUELVE UN MONSTRUO A LAS 3 AM.` (19.36 s, debajo de la franja) |

Mezcla (medida sobre el MP4): intro 0–7.5 s en −24.1 dB (máx. por segundo −21.4); silencio tenso 7.60–7.75 s en −36.7 dB; salto de +11.9 dB en el drop de 8.00 s; post-drop entre −11.1 y −11.8 dB RMS por segundo; −10.5 LUFS integrado; pico −1.0 dBFS.

El bombo real más cercano está en 8.06 s, así que el drop se construye en 8.00 s exactos: filtro y corte antes, apertura total e impacto en ese instante.

```bash
cd s3_e02
npm install
python3 audio.py                      # valida la regla 6 (falla si no se cumple)
node render.cjs --stills 0.5,2.2,7.9,9.5,13,21 --safe
node render.cjs                       # -> output/s3_e02_monstruo_tres_am_es.mp4
python3 qc.py                         # ffprobe + RMS por segundo + output/preview_s3_e02_es.jpg
```

## 28. Temporada 3 · E03: EL QUE SIEMPRE ESCUCHA (español, 100 % original) (`s3_e03/`)

Video vertical de exactamente 22 s (`output/s3_e03_quien_siempre_escucha_es.mp4`), a pantalla completa. Durante todo el video, dos contadores en la parte de arriba, dentro de la zona segura:
- **izquierda, ámbar apagado:** `AYUDÓ: x13 → x14 → x31 → x52`. Cada incremento hace un conteo rápido, un pop y una marca ✓.
- **derecha, gris azulado:** `¿ESTÁS BIEN?: x0`. En el drop da un destello dorado, se voltea y pasa a `x1`.

Aplica las 6 reglas T2 y las reglas extra 7–9 de `cola_prompts/REGLAS_EXTRA.md`:
- **entornos ricos con capas de profundidad (regla 7):**
  - **calle nocturna real:**
    - asfalto mojado con reflejos de farolas y escaparates, bordillo y acera de baldosas;
    - 8 fachadas con ventanas encendidas y siluetas, una panadería iluminada con toldo, una farmacia con cruz verde, persianas y portales;
    - en primer plano, farolas con halo y cono de luz;
    - banco, papelera, hidrante, bolardos y macetas;
    - skyline lejano con luces;
    - una parada de bus con cristal, banco y cartel luminoso;
    - lluvia en tres capas, salpicaduras en los charcos y bokeh en primer plano;
  - **café:**
    - ventanal con la calle lluviosa desenfocada y el rótulo `CAFÉ LUNA` invertido;
    - paredes de ladrillo, pizarra con el menú, estantes con tarros y barra con cafetera;
    - lámparas colgantes, mesas de fondo, perchero con abrigo;
    - tazas con vapor;
  - **dormitorio:**
    - cama con el lado largo hacia la cámara, mesita con lámpara y libros, ventana con luna, cortinas;
    - pósters, estante con libros y planta, escritorio con portátil y silla, guitarra, ropa, alfombra;
    - guirnalda de luces sobre la cabecera;
    - puerta en la pared del fondo, con un pasillo real detrás;
- **cero clipping (regla 9):**
  - el amigo caído se levanta de rodillas agarrado de la mano (IK compartida) sin solaparse;
  - en el café los dos se sientan en sillas reales a la altura exacta (cadera 0.4186 m, pies en el suelo), con los muslos bajo la mesa y las manos sobre ella;
  - el que se va se pone de pie en su sitio y rodea la silla por delante;
  - en el dormitorio los dos se sientan en el borde de la cama con los pies en el suelo, en planos adelantados hacia la cámara;
  - el visitante espera en el pasillo hasta que la puerta (abre hacia dentro, 115°, sin tocar el escritorio) termina de abrirse, y cruza el umbral por el centro: mientras está detrás de la pared su plano no se adelanta, así que la pared lo tapa de verdad;
  - la mano en el hombro usa el hombro real del chico, convertido de su lienzo al mundo;
- **caminatas de perfil (regla 8):**
  - en la calle, la lluvia y el café, los amigos se van de perfil y la cámara mira de lado (90°);
  - el visitante cruza el cuarto en diagonal, seguido por una panorámica lateral que se desplaza para quedar a 57–83° de su camino;
  - nunca se ve a nadie de espaldas ni caminando hacia la cámara;
- validación del audio en `audio.py` (incluidos los dos TOC) y sobre el MP4 en `qc.py`.

| Tiempo | Imagen | Audio (`20 - Beat Silent Smile (GiaNina)`, de 38.0 a 60.0 s) |
|---|---|---|
| 0–2 s | Calle nocturna con farolas: le tiende la mano a un amigo caído y lo levanta (`x14`, 1.0 s); el amigo se va sonriendo de perfil; a los 1.55 s se le abre una grieta oscura en el pecho | Lowpass 600 Hz y recorte calculado (intro íntima); zumbido de farolas, pasos que se alejan, tic del contador y crujido de la grieta |
| 2–4 s | Lluvia en la parada del bus: le da su paraguas a un amigo empapado (`x31`, 2.9 s); el amigo se va de perfil con el paraguas y él se queda mojándose, encogido y tiritando; segunda grieta | Lluvia, roce del paraguas, pasos que se alejan, conteo rápido del contador |
| 4–6 s | Café con ventanal lluvioso: escucha, con la taza en la mano, a un amigo que se desahoga gesticulando (`x52`, 4.9 s); el amigo se levanta y se va, y él queda solo y encorvado; tercera grieta | Murmullo de café, tintineo de tazas, pasos |
| 6–8.95 s | Dormitorio azul: sentado en el borde de la cama, encorvado, con las grietas oscuras. TOC (8.60 s), TOC (8.78 s): aparece luz cálida bajo la puerta, levanta la cabeza y la cámara gira hacia la puerta | Tictac y respiración; de 8.50 a 9.00 s, silencio de habitación (−60 dB) con dos golpes suaves en la puerta |
| 9.00 s (drop) | La puerta se abre con un haz ámbar, rayos volumétricos y partículas doradas; `¿ESTÁS BIEN?` pasa a `x1` con un destello; en el umbral, alguien dorado y luminoso | Filtro abierto en la subida natural del MP3, crujido cálido de la puerta, impacto y brillo dorado |
| 9.35–12.0 s | Entra, cruza el cuarto de perfil (panorámica lateral) y se sienta a su lado en el borde de la cama | Pasos que llegan, swell cálido |
| 12.0–16.5 s | Mano en el hombro (12.6 s); a los 12.9 s sus grietas se encienden en oro kintsugi, levanta la barbilla y sonríe; la cámara orbita despacio | Brillo dorado y campana |
| 16.5–22 s | El cuarto se vuelve ámbar (guirnalda y lámpara encendidas), dolly-out lento. Textos debajo del HUD en bombos reales: `NO NECESITAS QUE / TODOS PREGUNTEN.` (16.90 s) / `BASTA CON UNO / QUE SÍ SE QUEDE.` (19.27 s) | Campanas suaves en los bombos y brillo en cada texto |

Mezcla (medida sobre el MP4): intro 0–8.5 s −23.0 dB (máximo por segundo −19.8) · silencio 8.52–8.59 s −62.5 dB con los TOC a −34.9 / −34.0 dB · salto en el drop (9.00 s) +11.3 dB · post-drop 10–22 s −11.1..−12.1 dB RMS · −8.4 LUFS integrados, pico −0.8 dBFS

El drop cae a los 9.00 s exactos, en la subida natural del MP3 (47 s del original; bombos reales en 8.76 y 9.29 s): el filtro se abre ahí y el silencio de habitación se corta justo antes.

```bash
cd s3_e03
npm install
python3 audio.py                      # valida la regla 6 y que los TOC se oigan (falla si no se cumple)
node render.cjs --stills 0.6,2.5,4.6,8.7,9.3,10.5,13.5,20.5 --safe
node render.cjs                       # -> output/s3_e03_quien_siempre_escucha_es.mp4
python3 qc.py                         # ffprobe + RMS por segundo + TOC + output/preview_s3_e03_es.jpg
```

## 29. Temporada 3 · E04: LA TUBERÍA DEL TIEMPO (español, 100 % original) (`s3_e04/`)

Video vertical de exactamente 22 s (`output/s3_e04_tuberia_del_tiempo_es.mp4`), a pantalla completa. Una sola nave industrial 3D: la cámara mira siempre a lo largo del eje −z, así que todo lo que el stickman camina (eje x) se ve de perfil.

Aplica las 6 reglas T2 y las reglas extra 7–9 de `cola_prompts/REGLAS_EXTRA.md`:
- **entorno rico con capas de profundidad (regla 7):**
  - suelo de chapa estriada; ventanales al fondo y a los lados que pasan de azul frío a amanecer ámbar, con rayos de luz;
  - columnas, cerchas, pasarela, lámparas colgantes, tuberías de acero de fondo con válvulas rojas, tanques, cajas y bidones;
  - en primer plano, una tubería oxidada con manómetro y una cadena colgante; vapor de las tuberías y polvo en suspensión;
  - al fondo, la bóveda gigante ajena (`N.º 00001`) con una montaña de esferas frías que crece con cada bombeo;
- **cero clipping (regla 9):**
  - las manos van por IK al puño real de la palanca, que gira con su pivote, y a dos puntos del aro de la válvula que giran con ella;
  - el plano del personaje está delante de la bomba, la palanca y el motor, y al caminar pasa por delante de ellos sin cruzarlos;
  - las esferas viajan por el eje de las tuberías de cristal, con un radio menor que el del tubo: nunca se salen;
- **caminatas de perfil (regla 8):** hacia la válvula, de vuelta a la palanca, el paso atrás y el paseo final, siempre de lado con la cámara a 90°; nunca de espaldas;
- validación del audio en `audio.py` (incluido el KRANK-CLACK) y sobre el MP4 en `qc.py`.

| Tiempo | Imagen | Audio (`19 - Beat System Pipes (omnisong)`, de 0.0 a 22.0 s) |
|---|---|---|
| 0–5.2 s | Nave fría azul-gris: el stickman kintsugi (grietas oscuras) bombea la gran palanca `TU TIEMPO`, cada vez más agotado y sudando. Con cada bombeo, esferas doradas suben por la tubería de cristal, cruzan la nave enfriándose y caen sobre la montaña de la bóveda ajena, que crece; a él solo le cae una monedita que rebota a sus pies. Arriba: `SI NO CONSTRUYES / TU PROPIO SISTEMA...` | Lowpass 600 Hz, intro a −22 dB; CLANK-HISS de la bomba en cada bombeo, monedas lejanas, vapor y zumbido de la nave |
| 5.2–6.45 s | Se detiene, sigue la tubería con la mirada hasta la bóveda y la cámara baja hasta su pequeño motor apagado (`TU SISTEMA`), con la válvula de desvío cerrada; se le encienden las grietas en oro | Zumbido de la nave, chispa cálida |
| 6.45–7.95 s | Camina de perfil hasta la válvula, la agarra con las dos manos y la gira con fuerza: KRANK-CLACK a los 7.75 s | Pasos metálicos; de 7.5 a 7.95 s silencio mecánico (−49 dB en el MP4) con el trinquete y el KRANK-CLACK |
| 8.00 s (drop) | Destello dorado y sacudida: las esferas cambian de dirección por la tubería nueva hacia su motor | Filtro abierto, arranque cálido del motor |
| 8.0–16.5 s | El circuito cerrado se llena de esferas que laten con el bombo; los engranajes dorados giran; la tubería vieja se vuelve gris y la montaña ajena se apaga; la nave se calienta. Vuelve de perfil a la palanca, bombea erguido tres veces, la suelta y da un paso atrás: la máquina sigue sola | Pulsos dorados en los bombos, motor en marcha |
| 16.5–22 s | Dolly-out lento: la tubería vieja gris, su sistema brillando en oro, ventanales en amanecer ámbar; él camina libre de perfil. Textos en bombos reales: `PASARÁS LA VIDA / LLENANDO EL DE OTRO.` (16.90 s) / `CONSTRUYE TU / PROPIA TUBERÍA.` (19.37 s) | Brillo en cada texto |

Mezcla (medida sobre el MP4): intro 0–7.5 s −22.5 dB (máximo por segundo −21.7) · silencio 7.52–7.58 s −49.3 dB con el KRANK-CLACK a −30.0 dB · salto en el drop (8.00 s) +11.1 dB · post-drop 9–22 s −11.1..−11.4 dB RMS · −13.2 LUFS integrados, pico −0.8 dBFS

```bash
cd s3_e04
npm install
python3 audio.py                      # valida la regla 6 y que el KRANK-CLACK se oiga (falla si no se cumple)
node render.cjs --stills 1.0,4.1,6.2,7.7,8.1,11.0,15.5,21.0 --safe
node render.cjs                       # -> output/s3_e04_tuberia_del_tiempo_es.mp4
python3 qc.py                         # ffprobe + RMS por segundo + KRANK-CLACK + output/preview_s3_e04_es.jpg
```

## 30. Temporada 3 · E05: EL TECHO QUE NO VISTE (español, 100 % original) (`s3_e05/`)

Video vertical de exactamente 23.9 s (`output/s3_e05_techo_que_no_viste_es.mp4`), a pantalla completa. Es un corte transversal 3D en 2 niveles, filmado de frente; la cámara nunca pasa por detrás del corte, así que todo lo que los personajes recorren (eje x) se ve de perfil:
- **abajo:** un refugio tibio bajo tierra, donde un joven construye una maqueta en su escritorio;
- **arriba:** la superficie bajo una tormenta azul, donde un protector con grietas kintsugi profundas sostiene con una viga una pila de rocas gigantes.

Aplica las 6 reglas T2 y las reglas extra 7–9 de `cola_prompts/REGLAS_EXTRA.md`:
- **entornos ricos con capas de profundidad (regla 7):**
  - **corte de tierra:** estratos, piedras incrustadas, raíces y franja de hierba; muros y losa de hormigón con grietas de peso;
  - **sala de abajo:**
    - papel pintado cálido, estantes con libros y plantas, tablero de corcho con bocetos, cuadros, guirnalda de luces y radiador;
    - alfombra, cajas y taburete;
    - escritorio con lámpara articulada y la maqueta de bloques;
  - **escalera metálica:** inclinada, con rieles y 10 peldaños reales;
  - **superficie:**
    - azotea de hormigón con trampilla y bordillo, farola, depósito y valla;
    - bosque de pinos, colinas en 3 capas y una ciudad lejana con ventanas encendidas;
    - cielo tormentoso con nubes, lluvia en líneas y relámpagos, que se convierte en un amanecer ámbar con sol;
- **cero clipping (regla 9):**
  - las rocas son círculos empaquetados que se tocan sin atravesarse, y la que cae a los 6.0 s se apoya en la viga y en su vecina;
  - la altura de la viga se calcula con el alcance real de los brazos del protector, para que las manos (IK) toquen siempre su cara inferior;
  - en la escalera, manos y pies van por IK a los peldaños; al asomarse, una mano va al bordillo y la otra al riel; al salir, pisa la azotea fuera del hueco;
  - los dos se mantienen a 1.12 m bajo la viga, con las cabezas inclinadas para que ni las cabezas ni las manos se crucen;
- **caminatas de perfil (regla 8):** corre a la escalera y corre hacia el protector siempre de lado, con la cámara frontal al corte; nunca de espaldas;
- validación del audio en `audio.py` (incluidos el silencio tenso, los peldaños y el micro-respiro) y sobre el MP4 en `qc.py`.

| Tiempo | Imagen | Audio (`13 - Beat Be Different (drleonkessel 5.0M)`, de 0.0 a 23.9 s) |
|---|---|---|
| 0–6 s | Los 2 niveles a la vez: abajo, el joven construye tranquilo con la lámpara cálida; arriba, bajo la lluvia y los relámpagos, el protector (grietas oscuras, sudor, dientes apretados) sostiene la viga con las rocas. Arriba: `NUNCA VISTE LO QUE / DETUVIERON POR TI.` (0–5.8 s) | Intro tensa a −23.6 dB: lluvia, truenos, rocas que crujen, respiración contenida, zumbido de la lámpara |
| 6.0–7.5 s | Cae una roca más: relámpago, el protector casi dobla las rodillas, la losa se agrieta; a los 6.5 s un hilo de polvo dorado cae por una grieta sobre el escritorio. El joven levanta la vista, se pone de pie y corre de perfil a la escalera | Golpe de piedra, crujido, polvo que brilla, roce del taburete, pasos |
| 7.5–9.95 s | Sube la escalera con manos y pies en los peldaños; a los 9.0 s asoma y, en el silencio, ve al protector agotado sosteniendo el techo por él (ojos abiertos, boca abierta) | Silencio tenso nativo (−30 dB en el MP4) con peldaños metálicos secos y respiración sorprendida |
| 10.0 s (drop) | Destello dorado e impacto: sale por la trampilla, corre de perfil y pone las dos manos bajo la viga junto al protector; al tocarla, las grietas de los dos se encienden en oro | Drop natural (+18.5 dB desde el silencio), carrera y agarre |
| 11.5–16.5 s | Empujan juntos en los bombos reales: con cada empuje la viga sube y una roca se quiebra en lluvia dorada; a los 16.45 s se despeja todo | Roca que se quiebra y brillo en cada bombo |
| 17.0–23.9 s | Amanecer ámbar sobre la superficie libre: el joven se acerca y le apoya las dos manos en los hombros (el protector asiente); luego los dos miran el horizonte de perfil, con su mano en el hombro del protector; dolly-out continuo que vuelve a mostrar los 2 niveles. Textos en bombos reales: `CUANDO LLEGUES ARRIBA,` (17.63 s) / `NO OLVIDES QUIÉN / SOSTUVO EL TECHO.` (20.16 s) | Micro-respiro nativo (17.2–17.5 s, −21.6 dB), aire del amanecer, pájaros, campanas en los textos |

Mezcla (medida sobre el MP4): una sola ganancia uniforme de +4.95 dB para todo el track, sin compresor ni nivelación. Intro 0–8 s −23.6 dB (máximo por segundo −21.1) · silencio 8.5–9.8 s −30.1 dB · salto en el drop (10.0 s) +18.5 dB desde el silencio (+12.1 desde la intro) · micro-respiro 17.2–17.5 s −21.6 dB · post-drop 11–24 s (sin el segundo 17) −11.2..−12.0 dB RMS · −11.9 LUFS integrados, pico −2.0 dBFS

```bash
cd s3_e05
npm install
python3 audio.py                      # valida la regla 6, los peldaños y el micro-respiro (falla si no se cumple)
node render.cjs --stills 0.6,6.1,8.4,9.6,10.2,12.5,19.4,23.0 --safe
node render.cjs                       # -> output/s3_e05_techo_que_no_viste_es.mp4
python3 qc.py                         # ffprobe + RMS por segundo + output/preview_s3_e05_es.jpg
```

## 31. Temporada 3 · E06: EL SEMÁFORO EN ROJO — APURO vs RITMO (español, 100 % original) (`s3_e06/`)

Video vertical de exactamente 22 s (`output/s3_e06_semaforo_en_rojo_es.mp4`), a pantalla partida 50/50:
- **arriba, APURO (azul frío):** la misma avenida nocturna bajo la lluvia, en la que un kart acelera a fondo y frena en seco en cada rojo;
- **abajo, RITMO (kintsugi):** otro kart va a velocidad constante y llega a cada semáforo justo cuando se abre.

Cada panel tiene su medidor `ENERGÍA` con 24 esferas, las mismas del depósito de cristal de cada kart. En la franja central, un mini-mapa de la avenida muestra los dos carriles, los semáforos y quién va delante, así que se entiende sin leer.

Aplica las 6 reglas T2 y las reglas extra 7–9 de `cola_prompts/REGLAS_EXTRA.md`:
- **entornos ricos con capas de profundidad (regla 7):**
  - asfalto mojado con reflejos de semáforos, farolas y faros (tiras planas ocluidas en profundidad), línea discontinua, línea de pare y pasos de cebra;
  - aceras con bordillo, baldosas y bolardos con anillo dorado; señales `50` y `CEDA` (se leen de izquierda a derecha, nunca espejadas);
  - fachadas con ventanas encendidas, toldos y rótulos (`FARMACIA`, `CAFÉ 24 H`, `HOTEL`, `TALLER`, `PANADERÍA`, `CINE`), callejones y una segunda fila de torres al fondo;
  - farolas con brazo, lluvia en líneas, niebla, y un cielo nocturno que abajo se convierte en un amanecer ámbar con sol;
  - 9 semáforos 3D por carril, cada uno con un cabezal colgado sobre la calzada y otro lateral en la acera lejana;
- **cámara lateral a 3/4 (~65° de la marcha) y dolly lateral final (regla 8):** nunca desde detrás;
- **cero clipping (regla 9):**
  - el lateral cercano, el morro y las ruedas cercanas del kart se dibujan después del plano del piloto, así que tapan sus piernas como en un kart real;
  - manos al volante y pies a los pedales por IK;
  - las esferas despedidas se simulan con gravedad, rebotes y rodadura, y se descartan las trayectorias que tocan el kart o al piloto. Quedan en reposo fuera de la trayectoria del kart y sin solaparse entre sí;
- validación del audio en `audio.py` (incluido el bache natural antes de abrir el filtro) y sobre el MP4 en `qc.py`.

| Tiempo | Imagen | Audio (`09 - ECLIPSER (Super Slowed) - PINKY SMASH`, de 95.50 a 117.50 s) |
|---|---|---|
| 0–7.2 s | Arriba, el kart acelera en zigzag y clava los frenos ante el rojo 1 (2.2 s) y el rojo 2 (4.8 s): el piloto sale despedido hacia delante y las esferas doradas vuelan del depósito al asfalto (100 → 68 → 34 %). Abajo, el kart va constante, relajado, con estela kintsugi, y llega a cada semáforo justo en verde. Arriba: `ACELERAR NO CAMBIA / LA LUZ ROJA.` (0–4.8 s) | Intro filtrada (lowpass ~650 Hz) a −20.7 dB: motor, derrapes SKRRR y tintineo de esferas |
| 6.75–9.5 s | Último acelerón furioso y frenazo ante el rojo 3: se ahoga echando humo gris (8 %), impaciente y luego hundido, mientras el kart de abajo lo alcanza | Ahogo y siseo de vapor; bache natural a 7.0 s (−21.7 dB); el filtro se abre a 7.5 s |
| 9.5 s (drop) | Abajo, el semáforo 3 se abre en verde dorado justo cuando el kart cruza la línea de pare: destello dorado | Drop (+10.7 dB) |
| 9.5–16.5 s | Ola verde: los siguientes semáforos de abajo se abren en cascada dorada sobre los bombos, con chispas y un amanecer ámbar. Arriba intenta arrancar (10.9 s), se ahoga y se apaga a los 11.6 s (0 %), con la cabeza sobre el volante | Ding en cada semáforo, intento de arranque y apagado |
| 16.5–22 s | Dolly lateral continuo: abajo sigue a 100 % hacia el horizonte dorado; arriba se queda atrás en la penumbra azul, junto a sus esferas desperdiciadas. Textos en bombos reales, sobre la franja central: `LAS PRISAS TE VACÍAN / EN CADA FRENO.` (16.96 s) → `EL RITMO CONSTANTE / SIEMPRE LLEGA PRIMERO.` (19.31 s) | Post-drop |

Mezcla (medida sobre el MP4 en `qc.py`): intro 0–7.2 s −20.7 dB (máximo por segundo −19.8) · bache 6.85–7.25 s −21.7 dB · salto en el drop (9.5 s) +10.7 dB · post-drop 10–21 s −11.0..−11.8 dB RMS · −11.9 LUFS integrados, pico −1.7 dBFS (`audio.py`)

```bash
cd s3_e06
npm install
python3 audio.py                      # valida la regla 6 y el bache (falla si no se cumple)
node render.cjs --stills 0.5,2.4,4.9,7.2,9.6,12.3,17.5,21.9 --safe
node render.cjs                       # -> output/s3_e06_semaforo_en_rojo_es.mp4
python3 qc.py                         # ffprobe + RMS por segundo + output/preview_s3_e06_es.jpg
```

## 32. Temporada 3 · E07: LA TORRE DE LUEGO — DESPUÉS vs AHORA (español, 100 % original) (`s3_e07/`)

Video vertical de exactamente 22 s (`output/s3_e07_torre_de_luego_es.mp4`) a pantalla partida vertical (izquierda / derecha) con una línea luminosa en el centro. Arriba, un contador `DÍA 1 → DÍA 10` con 10 marcas avanza día a día:
- **izquierda, DESPUÉS (azul frío):** deja cada plato «para luego» y se queda con el celular; la torre de platos, cuencos, cajas de pizza, cajas de comida y ollas crece en la mesa hasta superar su cabeza;
- **derecha, AHORA (kintsugi):** cada día lava su único plato y lo deja en el escurridor.

En la ventana de las dos cocinas pasan los días (amanecer, mediodía, atardecer, noche con estrellas y ciudad encendida), así que se entiende sin leer.

Aplica las 6 reglas T2 y las reglas extra 7–9 de `cola_prompts/REGLAS_EXTRA.md`:
- **entornos ricos con capas de profundidad (regla 7):**
  - cocina completa: suelo de baldosas, alfombra, pared con ventana de cruz, cielo y siluetas de ciudad detrás;
  - encimera con fregadero, grifo y escurridor; azulejos, armarios altos, hervidor, utensilios, estante con plantas, reloj con agujas que giran, lámpara colgante;
  - mesa y silla de madera; polvo en suspensión (frío a la izquierda, dorado a la derecha), vapor de la taza y rayos de la ventana al amanecer;
- **cámara frontal, siempre de perfil a la marcha (regla 8):** el personaje camina de lado entre la silla y el fregadero; empuje lento hasta el derrumbe, sacudida en el CRASH y dolly-out final;
- **cero clipping (regla 9):**
  - cada objeto de la torre se apoya exactamente sobre la cara superior del anterior (contacto real) y cae desde unos centímetros al colocarse;
  - el vaivén y el vuelco son rígidos, alrededor del borde de la base, así que la torre nunca se hunde en la mesa;
  - el derrumbe se simula con gravedad sobre un mapa de alturas (suelo, mesa, encimera y silla): rebota en los costados de la mesa, los platos y cuencos se rompen en fragmentos al impactar, y las cajas y ollas acaban planas, apoyadas en lo que tengan debajo;
  - el vuelco empieza calculado para que el primer impacto caiga exacto en el CRASH (7.75 s);
  - los personajes se levantan delante de la silla y la rodean al caminar, nunca la atraviesan; sentados, el plano 2D se adelanta hacia la cámara con las piernas hacia delante;
  - el plato que lleva en la mano y la taza se dibujan delante de la mano (la sostiene de verdad); al fregar, el plato está bajo el chorro del grifo entre sus manos;
- validación del audio en `audio.py` (incluido el bache natural antes de abrir el filtro) y sobre el MP4 en `qc.py`.

| Tiempo | Imagen | Audio (`07 - LOST ASTRONAUT (Slowed) - PINKY SMASH`, de 59.00 a 81.00 s) |
|---|---|---|
| 0–1.8 s (DÍA 1) | Derecha: termina de comer, se levanta, camina de perfil al fregadero, lava su plato y lo deja en el escurridor (`2 MIN`). Izquierda: empuja su plato a un lado y saca un celular azul brillante. Texto: `UN "LUEGO" NO PESA HOY.` (0–4.5 s) | Intro filtrada (lowpass ~650 Hz) a −20.4 dB: platos, notificaciones y agua |
| 1.8–6.6 s (DÍA 2–9) | Pasan días y noches por la ventana. Derecha: cada día friega el plato del día bajo el grifo, con luz ámbar creciente. Izquierda: la torre crece junto a él, encorvado sobre el celular, y desde el DÍA 7 empieza a tambalearse | Un golpe de porcelana por cada objeto apilado |
| 6.6–7.75 s (DÍA 10) | Izquierda: se levanta, se pone de puntillas, coloca un último plato en la cima, que ya supera su cabeza, y retrocede con los brazos en guardia mientras la torre oscila cada vez más | Bache natural a 7.0 s (−25.7 dB) |
| 7.75 s (drop) | CRASH: la torre se vuelca hacia la cámara, rebota en la mesa y se hace añicos en el suelo frío (más de 100 fragmentos). Destello y sacudida | Drop (+10.6 dB) con estallido de porcelana |
| 8.5–15.5 s | Izquierda: se agarra la cabeza, tiembla, `GANAS: 0`. Derecha: amanecer ámbar; lleva el último plato al escurridor (`LISTO` con destello dorado), vuelve a la silla, toma la taza humeante y sorbe mirando la ventana dorada, asintiendo con los bombos | Campanas en los bombos, tintineo de taza |
| 15.5–22 s | Dolly-out continuo en los dos paneles: a la izquierda, rodeado de la montaña de fragmentos en penumbra azul; a la derecha, sereno y radiante. Textos centrados sobre degradado oscuro: `DOS MINUTOS HOY` (16.89 s) → `EVITAN UNA MONTAÑA MAÑANA.` (19.23 s) | Post-drop |

Mezcla (medida sobre el MP4 en `qc.py`): intro 0–7.2 s −20.4 dB (máximo por segundo −19.6) · bache 6.8–7.2 s −25.7 dB · salto en el drop (7.75 s) +10.6 dB · post-drop 9–21 s −11.0..−11.5 dB RMS · −12.2 LUFS integrados, pico −0.9 dBFS (`audio.py`)

```bash
cd s3_e07
npm install
python3 audio.py                      # valida la regla 6 y el bache (falla si no se cumple)
node render.cjs --stills 0.8,3.0,6.6,7.3,7.85,10.1,12.5,21.0 --safe
node render.cjs                       # -> output/s3_e07_torre_de_luego_es.mp4
python3 qc.py                         # ffprobe + RMS por segundo + output/preview_s3_e07_es.jpg
```

## 33. Temporada 3 · E08: QUIÉN SUELTA PRIMERO — reto de barra con cronómetro (español, 100 % original) (`s3_e08/`)

Video vertical de exactamente 22 s (`output/s3_e08_quien_suelta_primero_es.mp4`).

Cuatro stickmen cuelgan lado a lado de una barra de acero sobre un abismo: `EXCUSAS`, `ÁNIMO`, `ORGULLO` (azul frío) y `CONSTANCIA` (kintsugi, con vetas doradas). Arriba, un cronómetro `RESISTENCIA` avanza de `00:00` a `03:00` con su barra de progreso.

Uno a uno se sueltan y caen al piso de abajo; el último en pie hace una dominada y se sube encima de la barra al amanecer. Se entiende sin leer.

Aplica las 6 reglas T2 y las reglas extra 7–9 de `cola_prompts/REGLAS_EXTRA.md`:
- **entornos ricos con capas de profundidad (regla 7):**
  - arena monumental: 2 torres de celosía con escaleras, focos y conos de luz volumétricos;
  - barra pesada con collarines, remaches y placas de anclaje;
  - plataforma de rejilla con franjas de peligro, barandilla, cajas y bobinas de cable; vigas que se pierden en el abismo brumoso; cables hacia el fondo;
  - 3 capas de montañas, nubes de tormenta que se abren en el drop, lluvia con ráfaga de viento, niebla y polvo dorado;
- **vista 3/4 (regla 8):** cámara a ~20° de la barra; nadie camina de espaldas;
- **cero clipping (regla 9):**
  - la barra se dibuja delante del plano de los personajes y los dedos rodean la barra por encima, así que el agarre es real;
  - la cadera colgando se calcula con la longitud real de los brazos en V;
  - la caída es libre, de 0.49 s, y los pies aterrizan exactamente en el piso (profundidad de pies por pose);
  - en la dominada, CONSTANCIA pasa delante de la barra y apoya los pies justo sobre ella;
  - las 4 etiquetas se colocan sin montarse, y solo se muestran las de quien está en cuadro;
- validación del audio en `audio.py` y sobre el MP4 en `qc.py`.

| Tiempo | Imagen | Audio (`04 - MESMERIZED (Mega Slowed) - AKINATA`, de 111.00 a 133.00 s) |
|---|---|---|
| 0–4.8 s (`00:00 → 00:55`) | Los 4 cuelgan bajo la lluvia. `EXCUSAS` suelta una mano, se mira la palma y se deja caer (2.0 s): se sienta cómodo con un celular azul. Una ráfaga fría hace temblar a `ÁNIMO`, que cae a los 3.8 s y se queda sentado tiritando. Texto: `AL PRINCIPIO TODOS SE SUBEN.` (0–4.5 s) | Intro filtrada (lowpass ~650 Hz) a −21.3 dB: viento, lluvia, crujido de la barra, golpe sordo al caer |
| 4.8–8.0 s (`01:00 → 01:45`) | Zoom medio al duelo: `ORGULLO` aprieta los dientes con tirones violentos y desordenados; `CONSTANCIA` respira sereno con las vetas latiendo. A los 7.0–7.2 s a `ORGULLO` se le abren los dedos y cae | Bajón natural a 7.0 s (−24.7 dB) con respiración intensa |
| 8.0 s (drop, `02:00`) | Destello dorado, sacudida y estallido de chispas: las vetas de `CONSTANCIA` arden en oro | Drop (+10.9 dB; +10.4 en 8.00–8.25 s) |
| 8.0–16.5 s (`02:00 → 03:00`) | Dominada potente, muscle-up, cuclillas sobre la barra y de pie encima de ella. Las nubes se abren en un amanecer ámbar con sol entre montañas; levanta el puño al sol | Impacto, clang metálico al pisar la barra, campana a las `03:00` |
| 16.5–22 s | Dolly-out continuo hasta ver toda la arena: arriba `CONSTANCIA` de pie en la barra dorada; abajo, en la sombra azul, los 3 que soltaron miran hacia arriba. Textos: `CUANDO TODOS SE SUELTAN, / EMPIEZA LO REAL.` (16.71 s) → `NO GANA EL MÁS FUERTE. / GANA EL QUE NO SE BAJA.` (19.08 s) | Post-drop |

Mezcla (medida sobre el MP4 en `qc.py`): intro 0–7.2 s −21.3 dB (máximo por segundo −20.0) · bache 6.8–7.2 s −24.7 dB · salto en el drop (8.0 s) +10.9 dB (+10.4 dB en 8.00–8.25 s) · post-drop 9–21 s −11.1..−11.7 dB RMS · −12.8 LUFS integrados, pico −0.9 dBFS (`audio.py`)

```bash
cd s3_e08
npm install
python3 audio.py                      # valida la regla 6 y el bache (falla si no se cumple)
node render.cjs --stills 0.5,2.5,5.5,7.1,8.5,10.6,13.0,21.0 --safe
node render.cjs                       # -> output/s3_e08_quien_suelta_primero_es.mp4
python3 qc.py                         # ffprobe + RMS por segundo + output/preview_s3_e08_es.jpg
```

## 34. Temporada 3 · E09: LA MOCHILA AJENA — COMPLACER vs LÍMITES, con medidor de carga en vivo (español, 100 % original) (`s3_e09/`)

Video vertical de exactamente 22 s (`output/s3_e09_mochila_ajena_es.mp4`).

Un stickman kintsugi cruza de perfil un puente antiguo de piedra sobre un cañón con neblina azul, con su mochila pequeña. Arriba, el medidor `CARGA` (número + barra) marca `10 KG`.

Tres siluetas azul frío, con sonrisa falsa, lo alcanzan por detrás y le meten bloques pesados en la mochila. La carga sube en rojo/azul hasta 120 KG y la espalda se curva hasta que cae de rodilla.

Suelta las correas y, en el drop, lanza los 3 bloques al abismo: `120 → 10 KG` en oro. Se endereza al amanecer ámbar y sigue caminando ligero. Se entiende sin leer.

Aplica las 6 reglas T2 y las reglas extra 7–9 de `cola_prompts/REGLAS_EXTRA.md`:
- **entornos ricos con capas de profundidad (regla 7):**
  - puente de piedra con pavimento, cornisa, tímpanos con arcos de dovelas y pilas con tajamares que se hunden en el cañón;
  - barandilla de balaustres con pilares y faroles de hierro con luz ámbar; bordillo y piedras sueltas apoyadas en el pavimento;
  - 11 agujas de roca con pinos a distintas profundidades, 3 capas de montañas, nubes;
  - 9 hojas de neblina en capas (delante, debajo y al fondo del puente) que se abren en el drop, polvo flotante, bocanadas de niebla y polvo dorado del amanecer;
  - portal de piedra y acantilado al final del puente;
- **caminatas de perfil (regla 8):** la cámara acompaña de lado o en 3/4 por delante (yaw 6°–21°); nunca pasa por detrás;
- **cero clipping (regla 9):**
  - las siluetas van por el carril de atrás (z −0.42) y él por el de delante (z +0.28), así que se cruzan sin atravesarse;
  - cada bloque viaja en arco de las manos de la silueta a su ranura de la pila y entra por la boca de la mochila (la parte baja queda dentro); las manos de la silueta quedan detrás de la mochila;
  - la pila se separa del torso lo justo para no tocar la cabeza;
  - pies y rodilla apoyan exactamente en el pavimento (profundidad de apoyo por pose);
  - al lanzarlos, los bloques pasan a 3D en el mismo punto de la pantalla, delante del plano del personaje. Caen por fuera del bordillo y del costado del puente: `window.__flycheck()` comprueba con cajas envolventes cada 1/120 s un margen mínimo de 9 cm;
- validación del audio en `audio.py` y sobre el MP4 en `qc.py`.

| Tiempo | Imagen | Audio (`11 - UNDERJUMP (Slowed) - NILXRO`, de 0.00 a 22.00 s) |
|---|---|---|
| 0–5.8 s (`10 → 120 KG`) | Camina ágil y erguido (`10 KG`). Las siluetas le meten `SUS PROBLEMAS` (1.8 s, `45 KG`: la espalda se inclina), `SU CULPA` (3.5 s, `85 KG`: rodillas dobladas, paso lento) y `SUS EXCUSAS` (5.0 s, `120 KG`: casi aplastado, temblando); ellas siguen ligeras. Texto: `DECIR “SÍ” A TODOS / TIENE UN PRECIO.` (0–4.8 s) | Intro filtrada (lowpass ~650 Hz) a −22 dB: viento, pasos sobre piedra, tres golpes pesados y crujido de rodillas |
| 5.8–7.25 s | Plano cercano de perfil: cae de rodilla con una mano en la rodilla, temblando, mientras dos siluetas se ríen delante. Mira su mochila reventando, las vetas doradas se encienden en pecho y manos y suelta las correas (`SNAP` en 7.0 s) | Caída natural en 6.25 s, respiración agotada, clic metálico de hebillas |
| 7.25–8.25 s (drop) | Destello dorado + sacudida: se levanta y lanza `SUS EXCUSAS` (7.25 s), `SU CULPA` (7.65 s) y `SUS PROBLEMAS` (8.08 s) por el borde, en los bombos; caen por delante de los arcos y se hunden en la neblina. `CARGA` cae `120 → 10 KG` en oro | Drop: el filtro se abre al 100 %, impacto, silbidos y retumbes lejanos en el fondo del cañón |
| 8.25–15 s | Erguido con su mochila pequeña y las vetas ardiendo; la neblina se abre en un amanecer ámbar con rayos de sol; vuelve a caminar | Post-drop, campanitas en los bombos |
| 15–22 s | Camina de perfil, ágil y sereno, hacia el portal del final del puente (dolly continuo). Textos: `NO TE ROMPAS LA ESPALDA` (16.18 s) → `CARGANDO MOCHILAS / QUE NO SON TUYAS.` (18.56 s) | Post-drop, pasos ligeros |

Mezcla (medida sobre el MP4 en `qc.py`): intro 0–6.2 s −22.0 dB (máximo por segundo −21.5) · caída 6.2–6.45 s −24.5 dB · salto en el drop +11.4 dB en 7.25–8.25 s (+12.0 dB en los primeros 0.25 s) · post-drop 9–21 s −11.0..−12.2 dB RMS · −11.6 LUFS integrados, pico −0.6 dBFS (`audio.py`)

```bash
cd s3_e09
npm install
python3 audio.py                      # valida la regla 6 y la caída en 6.25 s (falla si no se cumple)
node render.cjs --stills 0.5,1.9,5.2,6.4,7.4,8.6,13.0,21.0 --safe
node render.cjs                       # -> output/s3_e09_mochila_ajena_es.mp4
python3 qc.py                         # ffprobe + RMS por segundo + output/preview_s3_e09_es.jpg
```

## 35. Temporada 3 · E10: EL ÚLTIMO VAGÓN — soltar el pasado para subir al tren (español, 100 % original) (`s3_e10/`)

Video vertical de exactamente 22 s (`output/s3_e10_ultimo_vagon_es.mp4`).

Estación nocturna azul fría a las 23:55. Un stickman kintsugi tira de una cadena atada a tres baúles enormes (`MIEDO`, `QUÉ DIRÁN`, `PASADO`) mientras el último tren, cálido y ámbar (`PRÓXIMA PARADA: TU FUTURO`), espera con la puerta abierta. Los baúles casi no se mueven.

A las 23:59 la puerta empieza a cerrarse. Suelta la cadena, agarra solo su maleta pequeña y, en el drop, corre de perfil y entra de un salto justo antes de que se cierre. Los baúles se quedan solos bajo las farolas. Al amanecer, el tren cruza un viaducto de piedra y él viaja sentado junto a la ventanilla, tranquilo. Se entiende sin leer.

Aplica las 6 reglas T2 y las reglas extra 7–9 de `cola_prompts/REGLAS_EXTRA.md`:
- **entornos ricos con capas de profundidad (regla 7):**
  - andén mojado con reflejos de farolas y ventanillas, línea de seguridad, vía y raíles;
  - columnas de hierro fundido con farolas de globo, cerchas y techo acristalado, muro de ladrillo con ventanales en arco y andén del fondo;
  - reloj de estación colgante, banco de madera, letrero `ANDÉN 1`, lámpara colgante sobre los baúles;
  - tren con vagón de cola de interior iluminado (asientos de terciopelo, lámparas, cristales), tres vagones más y locomotora;
  - neblina fría, polvo flotante y vapor bajo los bogies;
  - en el viaducto: arcos y pilas que bajan al valle, agujas de roca, 3 capas de montañas, nubes, hojas de bruma cálida, sol con rayos y polvo dorado;
- **de perfil (regla 8):** la carrera y el salto se ven de lado (cámara en 3/4 por delante, yaw 7°–17°); en el viaducto el travelling va paralelo al vagón y nunca pasa por detrás;
- **cero clipping (regla 9):**
  - pies y rodillas apoyan en el andén (profundidad de apoyo por pose);
  - la cadena es un tubo 3D que sale de las manos al asa del baúl de abajo; al soltarla cae al suelo y queda tendida sin atravesar baúles ni andén;
  - la maleta pequeña queda delante de los pies al agacharse;
  - salta en pose compacta que cabe en el hueco de la puerta;
  - sentado, la pared del vagón tapa de la cintura hacia abajo y el cristal (10 % de opacidad) no lo corta ni lo oscurece;
  - recortes a resolución completa de manos/cadena, salto por la puerta y ventanilla revisados;
- reloj en formato 24 h limpio (`23:55 → 23:59 → 00:00`, nunca «PM»); letreros sin espejar; degradado oscuro detrás de todos los textos;
- validación del audio en `audio.py` y sobre el MP4 en `qc.py`.

| Tiempo | Imagen | Audio (`01 - Mockingbird (Slowed Edit)`, de 141.50 a 163.50 s) |
|---|---|---|
| 0–5.4 s | Estación fría a las 23:55. Tira de la cadena tres veces (0.9, 2.3, 3.7 s): se inclina hacia atrás, tiembla, los baúles se mueven 1 cm. Mira la puerta, duda y se encorva. Texto: `NO PUEDES SUBIR CON / TODO EL PASADO ENCIMA.` (0–5.0 s) | Intro filtrada (lowpass ~750 Hz) a −21.7 dB: ambiente de estación, tic-tac del reloj, silbato lejano, tensión de la cadena |
| 5.4–7.95 s | 23:59: el piloto de la puerta parpadea y las hojas se cierran despacio (plano abierto). Tirones frenéticos. Primer plano: las vetas doradas se encienden, suelta la cadena (`THUD` en 7.65 s), se gira y agarra la maleta pequeña | Aviso de cierre de puertas, golpe del minuto, caída natural en 7.75 s, golpe de cadena y baúles |
| 8.0–10.5 s (drop) | Destello dorado: corre de perfil con la maleta, salta y entra justo antes de que la puerta se cierre (9.35 s); camina hasta el asiento y se sienta junto a la ventanilla | Drop: el filtro se abre, pisadas en los bombos, golpe de la puerta |
| 10.5–14.5 s | 00:00: el tren arranca y se lleva su sonrisa por la ventanilla; la cámara vuelve a los baúles abandonados bajo la lámpara fría, con la cadena en el suelo | Post-drop, ritmo de raíles |
| 14.5–22 s | Corte al amanecer ámbar: travelling paralelo al vagón por el viaducto, él sentado tranquilo en la ventanilla iluminada, dolly-out continuo hasta ver el tren entero sobre los arcos. Textos: `EL TREN NO ESPERA A QUE / DEJES DE TENER MIEDO.` (15.80 s) → `SUELTA EL EQUIPAJE. / AÚN LLEGAS A TIEMPO.` (18.56 s) | Post-drop, raíles y polvo dorado en los bombos |

Mezcla (medida sobre el MP4 en `qc.py`): intro 0–7.5 s −21.7 dB (máximo por segundo −21.0) · caída 7.75–8.0 s −25.2 dB · salto en el drop +10.6 dB en 8.0–9.0 s (+12.4 dB en los primeros 0.25 s) · post-drop 9–21 s −11.1..−12.3 dB RMS · −10.3 LUFS integrados, pico −0.7 dBFS (`audio.py`)

```bash
cd s3_e10
npm install
python3 audio.py                      # valida la regla 6 y la caída en 7.75 s (falla si no se cumple)
node render.cjs --stills 0.5,2.4,5.8,6.9,8.3,9.0,10.3,13.5,16.3,20.5 --safe
node render.cjs                       # -> output/s3_e10_ultimo_vagon_es.mp4
python3 qc.py                         # ffprobe + RMS por segundo + output/preview_s3_e10_es.jpg
```


## 36. Temporada 4 · E01: EL ESPEJO NO MIENTE — formato narrado cinematográfico (español, 100 % original) (`s4_e01/`)

Video vertical de exactamente 65.8 s (`output/s4_e01_espejo_no_miente_es.mp4`). Arranca la temporada 4: guion narrado (`voces_t4/s4_e01_voz.mp3`), subtítulos editoriales sincronizados palabra a palabra y el estilo de siempre (stickman 2D de tinta kintsugi en escenas 3D, Noir Ámbar con contraste azul frío).

Un stickman sentado en el borde de la cama, de noche, se dice sus excusas (`CANSADO`, `NO ES EL MOMENTO`, `EL LUNES`). Camina de perfil hasta un espejo de pie y, dentro del reflejo, duda entre una cuesta luminosa y un sofá con la luz del celular: se deja caer. Grietas oscuras recorren el vidrio y su pecho. En «Escúchame bien» el oro kintsugi se enciende; en «Todo eso se puede romper» rompe el espejo de un golpe. El calendario se deshace en polvo de oro que forma en sus manos el bloque `DÍA 1`, lo coloca en el suelo y, en «Levántate», cruza el umbral hacia un amanecer ámbar gigante. Cierre: `DÍA 1` + `HOY EMPIEZA TU DÍA UNO.`

- **subtítulos:** `voz_palabras.json` guarda la transcripción de la voz con el tiempo de cada palabra; `audio.py` arma 41 bloques de 3 a 6 palabras (palabra clave en oro ámbar) y comprueba que cubren todas las palabras en orden. Van en la franja inferior segura (`bottom >= 300 px`) sobre un degradado oscuro, con tildes, `¿` y `Ñ`;
- **entornos ricos con capas (regla 7):**
  - dormitorio: ventana con lluvia animada sobre una ciudad nocturna, cortinas, cama con manta y almohada, mesita con lámpara fría, estantería con libros, alfombra, reloj de pared con segundero, calendario viejo, espejo monolítico con marco 3D;
  - bifurcación dentro del reflejo: suelo rocoso, cuesta empinada con rocas y luz fría en la cima, escarpes, cartel de dos flechas, sofá con brazos y cojín, mesita y celular que se enciende;
  - terraza al amanecer: losas de piedra, balaustrada con farolas, macetas, ciudad y montañas, nubes, bruma cálida, sol con rayos y motas de oro;
- **de perfil (regla 8):** las dos caminatas (al espejo y hacia el umbral) y la del reflejo hacia el sofá se ven de lado, con la cámara a 3°–20° del frente; el dolly final acompaña de perfil y el sol queda en la dirección de la marcha;
- **cero clipping (regla 9):**
  - sentado en la cama y en el sofá, el plano del personaje se adelanta hacia la cámara (`pull` 0.62 y 0.85 m) y los pies apoyan en el suelo;
  - el golpe llega al cristal con IK (el reflejo devuelve el golpe en el mismo punto);
  - los fragmentos 3D caen con gravedad y quedan planos sobre el suelo, y se deshacen en polvo antes de que aparezca el bloque;
  - el bloque va detrás del plano de las manos y se apoya exactamente en el suelo (50.5 s);
  - las siluetas de amigos y familia van por un carril trasero, sin cruzarse con él;
- validación de la mezcla en `audio.py` y sobre el MP4 en `qc.py`.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–11.7 s | Sentado en el borde de la cama, encogido y respirando; mira la lluvia, niega con la cabeza; cada excusa aparece como etiqueta fría flotante junto a un gesto | «Dime la verdad… que el lunes empiezas en serio». Tictac nocturno y lluvia |
| 11.7–19.7 s | Se levanta y camina de perfil al espejo; siluetas frías de amigos y familia aparecen y se desvanecen. Cara a cara con su reflejo, con las etiquetas alrededor; la cámara entra en el cristal | «Le mientes a tus amigos… cada noche en el espejo». Pasos, zumbido frío del espejo (15 s) |
| 19.7–30.5 s | Dentro del reflejo: bifurcación azul. Mira la cuesta luminosa, el celular se enciende en el sofá (24 s), duda, da medio paso hacia la cuesta… y se deja caer en el sofá (29.1 s) | «Cada vez que algo se pone difícil… eliges rendirte». Clic del celular, sub-bass (29.2 s) |
| 30.5–40.4 s | De vuelta al espejo: grietas oscuras recorren el vidrio y su pecho, se lleva la mano al pecho y baja la mirada | «Y sabes perfectamente lo que duele eso… tu propia palabra» |
| 40.5–44.5 s | EL QUIEBRE: levanta la cabeza, el oro se enciende, carga el puño y golpea el espejo en 42.0 s: estallido 3D de vidrio con destello dorado, las etiquetas se rompen y la puerta se disuelve en luz ámbar | «Escúchame bien. Todo eso se puede romper hoy mismo». Golpe + estallido de cristal (42.0 s) |
| 44.5–53.8 s | El calendario se deshace en oro, el polvo viaja a sus manos y forma el bloque `DÍA 1`; se arrodilla y lo coloca en el suelo (50.5 s), lo mira y sonríe | «No necesitas un año nuevo… aunque sea pequeña». Polvo dorado, golpe de piedra y oro (50.5 s) |
| 53.8–65.8 s | «Levántate»: se pone erguido y camina de perfil por el umbral hacia el amanecer gigante (dolly continuo). Cierre `DÍA 1` + `HOY EMPIEZA TU DÍA UNO.` | «Levántate… si hoy empieza tu día uno». Pasos y brisa cálida (57–65 s); la música sube a −16 dB al final y se apaga |

Mezcla: voz −14.5 LUFS (compresión 3:1, paso-alto 80 Hz); música −26.3..−27.2 dB bajo la voz, −20.0..−22.1 dB en pausas, −16.1 dB en el último segundo; la voz queda 7.8..10.4 dB por encima de la música; MP4 −14.3 LUFS integrados, pico −0.8 dBFS. Los tiempos de Whisper se ajustan al arranque real de la voz (energía): «Levántate» llega en 53.81 s y «Sígueme» en 61.54 s.

```bash
cd s4_e01
npm install
python3 audio.py                      # voz -14.5 LUFS, ducking, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 1,13,17,21,29.6,38,42.2,50.8,58,65.5 --safe
node render.cjs                       # -> output/s4_e01_espejo_no_miente_es.mp4
python3 qc.py                         # ffprobe + mezcla narrada + output/preview_s4_e01_es.jpg
```

## 37. Temporada 4 · E02: NADIE PAGA TU ARRIENDO — formato narrado cinematográfico (español, 100 % original) (`s4_e02/`)

Video vertical de exactamente 65.8 s (`output/s4_e02_nadie_paga_arriendo_es.mp4`). Segundo episodio de la temporada 4: guion narrado (`voces_t4/s4_e02_voz.mp3`), subtítulos editoriales sincronizados palabra a palabra y el estilo de siempre (stickman 2D de tinta kintsugi en escenas 3D, Noir Ámbar con contraste azul frío).

En una sala de reuniones azul, siluetas frías opinan alrededor de una mesa larga (burbujas `PERMISO`, `APLAUSOS`). En «No porque los odies» se van de perfil por los lados y lo dejan solo bajo un foco. Siguen tres planos rápidos:
1. la factura luminosa `ARRIENDO` cae frente a él;
2. carga solo el bloque `DEUDAS` sobre el hombro;
3. a las `05:00` (24 h) sólo él apaga la alarma y se levanta de la cama.

Todos opinan: «SÉ REALISTA», «NO FUNCIONA», «BUSCA ALGO SEGURO» llegan desde los lados. Después aparecen:
- el crítico, inmóvil en un sofá azul polvoriento bajo el cartel `10 AÑOS IGUAL` (junto a una caja `PROYECTO` sin abrir);
- una silueta hundida hasta los hombros en agua oscura, que le da indicaciones mientras él observa firme desde el muelle.

En «Apaga el ruido» apaga el celular: **POWER OFF** con destello dorado, las opiniones se apagan y caen, y se encienden sus grietas kintsugi. Al amanecer construye solo un puente dorado (un bloque por golpe). En «Los que de verdad valen la pena» dos siluetas cálidas quedan a su lado, mientras la multitud mira desde la sombra. Termina con un dolly-out continuo hasta `SIN PERMISO` + `CONSTRÚYELO SOLO.`

- **subtítulos:** `voz_palabras.json` guarda la transcripción con el tiempo de cada palabra. `audio.py` cuadra cada frase con el arranque real de la voz, arma 42 bloques de 3 a 6 palabras (palabra clave en oro ámbar) y comprueba que cubren todas las palabras en orden. Las cifras se escriben en letra: «CINCO», «DIEZ AÑOS».
- **entornos ricos con capas (regla 7):**
  - sala de reuniones: ventanales con persianas sobre la ciudad, pizarra con `MI PLAN` tachado, lámparas colgantes, foco con cono de luz, portátiles, vasos, sillas y plantas;
  - dormitorio de la lluvia: despertador digital `05:00`;
  - sala del crítico: sofá con polvo, telaraña en la lámpara, TV que parpadea, persiana cerrada, reloj parado y periódicos viejos;
  - muelle nocturno: tablones, pilotes y farol frío, olas animadas, ondas alrededor de la silueta, reflejo de luna, estrellas y orilla lejana;
  - amanecer: meseta de piedra, cañón con bruma, puente dorado con barandilla y pilares, montañas, nubes y sol con rayos;
- **de perfil (regla 8):** todas las caminatas se ven de lado, con la cámara frontal o a ~20° (siluetas que se van, bloque `DEUDAS`, dormitorio, muelle y puente);
- **cero clipping (regla 9):**
  - la mesa lleva faldón y las siluetas están detrás de su borde;
  - sentados en cama y sofá, el plano se adelanta hacia la cámara (`pull` 0.62 y 0.85 m);
  - el bloque `DEUDAS` va detrás del plano del personaje y lo sujetan sus manos (IK);
  - el agua opaca corta a la silueta en la superficie;
  - cada bloque del puente encaja antes de que él lo pise.
- **mezcla:** se valida en `audio.py` y sobre el MP4 en `qc.py`.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–8.8 s | Mesa larga azul: siluetas gesticulando, él encogido en el centro; burbujas `PERMISO` y `APLAUSOS` | «Deja de escuchar a tus amigos… aplauda tus planes». Murmullo lejano |
| 8.8–14.0 s | Las siluetas se van de perfil por los lados; se queda solo bajo el foco y mira la luz | «No porque los odies… vivir tu vida por ti» |
| 14.0–18.3 s | La factura `ARRIENDO` cae frente a él (14.3 s); carga solo el bloque `DEUDAS` | Factura sobre la mesa, pasos pesados |
| 18.3–23.0 s | Dormitorio a las `05:00`: alarma, la apaga, se frota la cara, se levanta y camina de perfil | Alarma suave (18.4 s) |
| 23.0–29.5 s | Burbujas frías llegan desde los lados; se cubre | «Pero todos, absolutamente todos…». Pops de burbujas |
| 29.5–40.9 s | El crítico del sofá polvoriento señala; `PROYECTO` sin abrir; `10 AÑOS IGUAL` se ilumina | «Mira bien quién te aconseja… lleva diez años en el mismo lugar» |
| 40.9–44.5 s | Muelle nocturno: la silueta que se ahoga le da indicaciones; él firme | «No aprendas a nadar…». Chapoteo (41.3 s) |
| 44.5–52.0 s | Las opiniones giran alrededor; apaga el celular → POWER OFF, burbujas al suelo, oro kintsugi | «No creyeron en ti… Apaga el ruido». Clic eléctrico (50.55 s) |
| 52.0–65.8 s | Amanecer: construye solo el puente dorado; dos leales a su lado; la multitud mira; «Sígueme» y dolly-out | Golpes dorados 52–59 s; la música sube a −16 dB al final |

Mezcla: voz −14.5 LUFS (compresión 3:1, paso-alto 80 Hz); música (tramo 12.0–77.8 s) −26.3..−26.9 dB bajo la voz, −20.2..−21.4 dB en las pausas, −16.6 dB en el último segundo y fade-out final; la voz queda 7.8..10.2 dB por encima de la música; SFX −18..−21 dB; MP4 −14.0 LUFS integrados, pico −0.6 dBFS.

```bash
cd s4_e02
npm install
python3 audio.py                      # voz -14.5 LUFS, ducking, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 1,14.8,17,19.2,28.5,35.5,41.4,50.8,56.8,65.5 --safe
node render.cjs                       # -> output/s4_e02_nadie_paga_arriendo_es.mp4
python3 qc.py                         # ffprobe + mezcla narrada + output/preview_s4_e02_es.jpg
```

## 38. Temporada 4 · E03: EL PRECIO DEL PROMEDIO — formato narrado cinematográfico (español, 100 % original) (`s4_e03/`)

Video vertical de exactamente 79.8 s (`output/s4_e03_precio_del_promedio_es.mp4`). Tercer episodio de la temporada 4: guion narrado (`voces_t4/s4_e03_voz.mp3`, 78.83 s), subtítulos editoriales sincronizados palabra a palabra y el estilo de siempre (stickman 2D de tinta kintsugi en escenas 3D, Noir Ámbar con contraste azul frío).

Una oficina gris-azul en bucle: el reloj de pared corre de las 9 a las 5 una y otra vez, el panel `L M X J V` se tacha día a día y vuelve a empezar, y dos filas de siluetas teclean exactamente el mismo gesto. En 17.0 s un **freno seco de vinilo** congela todo (reloj, panel, siluetas y hasta el polvo en el aire), las luces frías bajan y la cámara hace un zoom rápido sobre él. En «Espera. Un momento.» levanta la cabeza, se levanta (la silla rueda hacia atrás) y mira la luz cálida que entra por el ventanal.

Siguen tres partes:
1. **Las visiones.** En un salón oscuro flotan frente a él tres marcos dorados: horizonte abierto, un reloj sin cadenas y dos siluetas abrazadas. Le iluminan la cara, y en «ayudar a los tuyos» alarga la mano hacia el tercero.
2. **El sofá.** Contraste frío: tirado en el sofá con el celular, mientras los marcos se alejan arriba, inalcanzables.
3. **El pasillo de las 10 puertas.** Es monumental y se cruza de perfil.
   - La `#1` se entreabre y se le cierra en la cara con chispas frías; le nace la primera grieta.
   - La `#2` se agrieta con luz fría y se rompe en piezas: tropieza, cae sobre una rodilla y se levanta. Las tres siluetas que empujaban con él se dan la vuelta y se rinden ahí.
   - En «Pero el décimo…» llega a la `#10` con las grietas ya doradas y la abre de par en par: estalla la luz ámbar.

Final: abajo, en la plaza fría, una multitud inmóvil mira una estrella dorada lejana. A la derecha, él sube de perfil la gran escalera de piedra con cantos de oro hacia el amanecer, peldaño a peldaño, sin nadie que aplauda. Termina con un dolly ascendente hasta `SIN NEGOCIAR` + `CON TUS METAS.`

- **subtítulos:** 45 bloques de 3 a 6 palabras (palabra clave en oro ámbar), cuadrados con el arranque real de la voz. Las cifras van en letra («NÚMERO DOS»).
- **entornos ricos con capas (regla 7):**
  - oficina: moqueta, ventanal gris con lluvia sobre la ciudad, reloj de pared animado, panel `SEMANA L M X J V`, fluorescentes, mamparas, monitores con hojas de cálculo, teclados, tazas, papeles, sillas de oficina, archivadores, dispensador de agua y plantas;
  - salón: marcos dorados con su propia luz, TV, lámpara con telaraña, persiana, alfombra, periódicos y reloj parado;
  - pasillo: suelo pulido, alfombra central, muro con apliques fríos, portales de piedra con dintel y placa `#1`…`#10`, la `#10` dorada y de doble hoja, niebla baja y chispas;
  - final: plaza baja con multitud en varias capas, terraza con pretil dorado, escalera de 22 peldaños con cantos de oro, zanca y faroles, rellano, estrella, sol con rayos, nubes y bruma.
- **de perfil (regla 8):** todas las caminatas y la subida se ven de lado o a 3/4 (cámara a 17–28°); nadie camina de espaldas a la cámara.
- **cero clipping (regla 9):**
  - en la silla y en el sofá, los pies van al suelo con IK de pierna y las manos al teclado con IK de brazo;
  - en la escalera, cada pisada cae en el centro de un peldaño real (IK de pierna) y la cadera se calcula para que ambos pies lleguen;
  - las manos empujan la cara de cada puerta mientras esta gira;
  - las siluetas que se rinden se quedan antes de la `#1` y se dibujan delante de él cuando están más cerca de la cámara;
  - revisado con recortes a resolución completa (teclado y silla, sofá, rodilla en el suelo y pisadas en los peldaños).
- **mezcla:** se valida en `audio.py` y sobre el MP4 en `qc.py`. El freno de vinilo se adelanta a 17.0 s (la voz dice «Espera» en 17.29 s) para que no la tape. La pista de música entra con un fade-in propio muy suave: se compensa a partir de ~4 s.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–17.0 s | Oficina en bucle: reloj 9→5, `L M X J V` tachándose, filas de siluetas tecleando igual | «Lo más probable… gente cómoda siendo promedio». Teclado y tictac |
| 17.0–23.6 s | Freno: todo se congela, zoom rápido; se levanta y mira la luz del ventanal | RECORD STOP (17.0 s), música cortada en seco hasta 18.5 s; «Espera. Un momento…» |
| 23.6–33.2 s | Salón oscuro: aparecen los tres marcos dorados; alarga la mano | «Ah, quieres libertad… mirar atrás con orgullo». Brillos |
| 33.2–44.3 s | Tirado en el sofá con el celular; los marcos se alejan arriba | «Entonces dime algo… esfuerzo ordinario» |
| 44.3–49.6 s | Puerta `#1`: portazo y primera grieta; puerta `#2`: se rompe, cae de rodillas y se levanta; los demás se rinden | Chispas (46.4 s y 48.3 s), portazo y piezas que caen |
| 49.6–53.6 s | Grietas doradas, abre la `#10`: estallido de luz ámbar y entra | Gran puerta con resonancia cálida (51.2 s); la música sube |
| 53.6–57.6 s | Los que se rindieron, hundidos junto a la `#2` rota; al fondo, la luz | «Y jamás lo vas a saber si te bajas en el número dos» |
| 57.6–79.8 s | Multitud abajo mirando la estrella; él sube la escalera dorada; dolly ascendente; `SIN NEGOCIAR` | Pasos de piedra 63.6–75.8 s; la música sube en la escalera y cierra con fade-out |

Mezcla: MP4 −14.4 LUFS integrados, pico −1.4 dBFS; voz −14.5 LUFS; la voz queda ≥ 8.1 dB sobre la música en cada frase (tope por frase en el ducking); música bajo la voz −27.8..−25.5 dB, pausas −21.2..−19.9 dB, corte seco 17.0–18.5 s a −240 dB, último segundo −15.0 dB.

```bash
cd s4_e03
npm install
python3 audio.py                      # voz -14.5 LUFS, ducking, corte seco, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 2,9,17.2,19,27,30.5,37,46,48.6,52.4,58.5,64.5,79.5 --safe
node render.cjs                       # -> output/s4_e03_precio_del_promedio_es.mp4
python3 qc.py                         # ffprobe + mezcla narrada + output/preview_s4_e03_es.jpg
```

## 39. Temporada 4 · E04: EL TORPE TE PASA ENCIMA — formato narrado cinematográfico (español, 100 % original) (`s4_e04/`)

Video vertical de exactamente 78.5 s (`output/s4_e04_torpe_te_pasa_encima_es.mp4`). Cuarto episodio de la temporada 4: guion narrado (`voces_t4/s4_e04_voz.mp3`, 77.50 s), subtítulos editoriales sincronizados palabra a palabra y el estilo de siempre (stickman 2D de tinta kintsugi a 12 fps sobre escenas 3D a 30 fps, Noir Ámbar con contraste azul frío).

Empieza en un aula nocturna. Delante, el alumno perfecto (gafas, pupitre ordenado con libros, regla y flexo) escribe sin levantar la vista. Al fondo, él defiende de pie su boceto dorado «MI IDEA» frente a la pizarra, y tres compañeros se ríen y le señalan (en «se reían», 8.0 s, entran risas).

En 11.75 s la pantalla se parte en dos mundos 3D, cada uno con su cámara:
- **Izquierda · PERFECCIONISTA (frío):** una biblioteca de techo a suelo con ventanal de luna, escalera y mesa de lectura. Flotan hologramas azules (`PLAN A`, `PLAN B`, `MOMENTO PERFECTO`, plano y gráfica). La pila de libros sube de `LIBROS: 0/10` a `10/10` con pasadas de página (30.6 s). Junto a él, el pedestal `EMPEZAR` muestra un cursor de carga congelado que nunca termina.
- **Derecha · VALIENTE (cálido):** un taller de ladrillo con el portón abierto a un patio al amanecer, vigas, polipasto, panel de herramientas, banco y estanterías. Coge bloques de una caja y los lanza a un palé real.
  - Los proyectos `#1`, `#2` y `#3` se derrumban con chispas; los bloques caen al suelo en sitios que no se pisan y él sale con una grieta kintsugi nueva.
  - A partir del `#4` (en «corregir» endereza un bloque torcido) cada torre es más firme y más dorada. En 33.6 s los bloques se sueldan en oro, y el `#10` termina con corona en «adivina quién aprendió».
  - El lado del que no se habla se oscurece («tú» = izquierda, «él» = derecha).

Siguen tres partes:
1. **El abismo (38.6–49.4 s).** El mismo vacío a ambos lados. A la izquierda, puente colgante roto y árboles muertos: el perfeccionista, en cuclillas en el borde, mide el hueco con una regla holográfica azul, amaga el primer paso y se echa atrás. A la derecha, él corre de perfil, salta y aterriza sobre una losa dorada (aterrizaje 42.25 s).
2. **+5 AÑOS (49.45 s).** Swoosh, reloj que gira y rótulo. A la izquierda, `MISMO SITIO`: la misma mesa y el botón `EMPEZAR` cubierto de telarañas, con él leyendo otro libro más. A la derecha, `OBRA REAL`: una estructura gigante de bloques dorados, imperfecta, con ventanas encendidas, corona, andamios, grúa y banderas. La cámara se aleja hasta que él queda diminuto a sus pies.
3. **Cierre ámbar (58.25–78.5 s).** Pantalla completa: él camina de perfil por un camino con juntas de oro hacia el sol del horizonte, con dolly continuo, farolas, hierba y lluvia de chispas doradas. Caen tres sellos dorados con golpe `CHING!`: `MOVERSE ✓`, `INTENTAR ✓` y `ATREVERSE ✓`.

- **subtítulos:** 42 bloques de 3 a 6 palabras (palabra clave en oro ámbar), cuadrados con el arranque real de la voz y dentro de los márgenes seguros (izq. ≥ 90, der. ≥ 150, arriba ≥ 190, abajo ≥ 300 px). Whisper no oye el «se» de «todos se reían»; se inserta a mano para que el subtítulo coincida con la voz.
- **entornos ricos con capas (regla 7):**
  - aula: ventanal con la ciudad de noche, pizarra con fórmulas y el boceto «MI IDEA», reloj, pósteres, estanterías, mesa del profesor con globo terráqueo, lámparas colgantes y pupitres vacíos en varias filas;
  - biblioteca: estanterías de techo a suelo, ventanal con luna, escalera, mesa de lectura, hologramas y telarañas (+5);
  - taller: muro de ladrillo, portón al patio, vigas, cadena, herramientas, banco, estanterías, escalera y cable;
  - abismo: acantilados con dos orillas (fría y dorada), puente roto, rocas, farolillos, bandera y niebla;
  - +5 y cierre: estructura gigante con andamio y grúa; camino con juntas de oro, bordillos, farolas, hierba, rocas, sol con rayos y bruma.
- **de perfil (regla 8):** la carrera del salto y la caminata final se ven de lado o a 3/4; nadie camina de espaldas a la cámara.
- **cero clipping (regla 9):**
  - en el aula, cada alumno se sienta en su silla con `pull`, con los pies al suelo (IK) y las manos sobre su pupitre;
  - los libros se apilan sobre la mesa real y el botón descansa en su pedestal;
  - cada bloque sale de la mano y aterriza en su hueco del palé;
  - los escombros de los derrumbes caen en sitios separados (≥ 0.62 m entre centros) y se desvanecen;
  - en el borde del abismo la regla sale de la mano;
  - revisado con recortes a resolución completa (pupitre, pila de libros, botón con telarañas, bloques en mano y en el palé, aterrizaje).
- **mezcla:** se valida en `audio.py` y sobre el MP4 en `qc.py`.
  - Los tres `CHING` caen justo en las palabras reales: 60.54 / 62.16 / 63.87 s. El prompt pedía 60.5 / 62.1 / 64.5 s; «Atreverse» llega antes en la voz y se respeta la voz.
  - La música sube en +5 AÑOS y en el cierre, y termina con un fade-out de 77.2 a 78.5 s.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–11.75 s | Aula: el alumno perfecto delante; él defiende su boceto y tres compañeros se ríen | «La persona menos brillante… se reían por hablar tanto». Risas (8.0 s) |
| 11.75–38.6 s | Split: biblioteca con planes y libros 0→10 / taller con proyectos #1–#10, tres derrumbes y torres cada vez más doradas | Derrumbes (22.55 / 24.75 / 27.35 s), páginas (30.6 s), bloques soldándose en oro (33.6 s) |
| 38.6–49.45 s | Abismo: regla azul y paso atrás / carrera de perfil, salto y aterrizaje dorado | Aterrizaje dorado (42.25 s) |
| 49.45–58.25 s | +5 AÑOS: `MISMO SITIO` con telarañas / `OBRA REAL` gigante | Swoosh (49.6 s); la música sube a ~−20 dB |
| 58.25–78.5 s | Pantalla completa ámbar: camina de perfil al horizonte; sellos `MOVERSE` / `INTENTAR` / `ATREVERSE` | 3 × CHING (60.54 / 62.16 / 63.87 s); fade-out 77.2–78.5 s |

Mezcla: MP4 −14.3 LUFS integrados, pico −2.1 dBFS; voz −14.4 LUFS. La voz queda entre 8.2 y 11.0 dB sobre la música en cada frase (tope por frase en el ducking). Música bajo la voz −27.5..−24.3 dB, pausas −21.3..−19.5 dB, último segundo −19.1 dB. Picos de los CHING en 60.55 / 62.19 / 63.88 s.

```bash
cd s4_e04
npm install
python3 audio.py                      # voz -14.5 LUFS, ducking, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 3,8.2,16.5,26.8,34,40.6,42.3,52,63.9,76 --safe
node render.cjs                       # -> output/s4_e04_torpe_te_pasa_encima_es.mp4
python3 qc.py                         # ffprobe + mezcla + golpes CHING + output/preview_s4_e04_es.jpg
```

## 40. Temporada 4 · E05: LAS HISTORIAS NO SON RECTAS — formato narrado cinematográfico (español, 100 % original) (`s4_e05/`)

Video vertical de exactamente 81.3 s (`output/s4_e05_historias_no_son_rectas_es.mp4`). Quinto episodio de la temporada 4: guion narrado (`voces_t4/s4_e05_voz.mp3`, 80.32 s), subtítulos editoriales sincronizados palabra a palabra y el estilo de siempre (stickman 2D de tinta kintsugi a 12 fps sobre escenas 3D a 30 fps, Noir Ámbar con contraste azul frío).

Cinco escenas, cada una con su propio decorado 3D:
1. **Valle nocturno con lluvia (0–17.2 s).** Camina de perfil por un camino mojado, con las manos cerradas sobre una chispa dorada en el pecho. Detrás hay unas gradas vacías bajo focos apagados. En «nadie lo ve / nadie aplaude» la cámara sube hasta el marcador LED colgado del techo: `0 APLAUSOS`.
2. **El libro gigante (17.2–37.7 s).** Un libro de cuero con esquinas de oro flota sobre un suelo brillante con anillos de luz y páginas sueltas.
   - La página izquierda, gris, escribe `FÁCIL — FIN` en «ninguna» (26.44 s).
   - En 27.66 s una página gruesa se curva y pasa de verdad (geometría deformable de 40 segmentos, con anverso y reverso). Debajo aparecen las páginas doradas: `CAPÍTULO 7 · LA TORMENTA`, `CAPÍTULO 12 · LAS CICATRICES` y `CAPÍTULO 20 · EL ASCENSO`, con un zigzag y «CONTINUARÁ…».
3. **La montaña en zigzag (37.7–51.95 s).** Vista lateral de una ladera de noche.
   - Una línea recta discontinua azul («una línea recta hacia arriba») se rompe en pedazos en «así» y deja ver el sendero real en zigzag, que se ilumina tramo a tramo.
   - Sube pisando cada tramo («subes», 42.81 s), resbala desde la primera cima y cae de rodillas en el pequeño valle («caes», 43.85 s).
   - Se sacude un polvo dorado («te sacudes», 45.36 s) y sube hasta una cima más alta («más alto que antes»), mientras todo el sendero arde en oro.
4. **Calle al alba, 06:00 (51.95–66.6 s).** Calle con fachadas, panadería encendida, persianas, balcones, bicicleta, banco y un reloj LED `06:00`.
   - El suelo mojado refleja de verdad: debajo del suelo semitransparente hay una copia espejada del decorado.
   - Él camina de perfil y en el agua se refleja su yo futuro dorado, con ondas en cada pisada.
   - En «mañana» (62.0 s) el oro sube desde el reflejo y le envuelve el cuerpo.
5. **Cima al amanecer (66.6–81.3 s).** Cima con mar de nubes doradas, montañas lejanas, mojón de piedras y sendero de oro. Camina de perfil hasta el borde y respira mirando el horizonte, con un dolly-out lento y continuo. Cierra con el rótulo `GUARDA ESTE VIDEO.`

- **subtítulos:** 40 bloques de 3 a 6 palabras (palabra clave en oro ámbar), cuadrados con el arranque real de la voz y dentro de los márgenes seguros (izq. ≥ 90, der. ≥ 150, arriba ≥ 190, abajo ≥ 300 px). Whisper oye «espere» y «quiere»; los subtítulos usan «ESPERES» y «QUIERES», que es lo que dice la voz. Los encuadres dejan los pies del personaje por encima de la banda de subtítulos.
- **entornos ricos con capas (regla 7):**
  - valle: gradas con asientos, pasillos, barandilla y techo, torres de focos, marcador LED, farolas, charcos, hierba, alambrada, lluvia y niebla;
  - libro: cubiertas de cuero, suelo brillante, anillos de luz, columnas de luz y páginas sueltas flotando;
  - montaña: ladera extruida, pared de fondo, tres capas de montañas lejanas, pinos, rocas, estrellas y bandera dorada en lo alto;
  - calle: fachadas con ventanas, panadería, balcones, macetas, bicicleta, banco, farolas, reloj y torre lejana con luz roja, todo reflejado en el suelo;
  - cima: rocas, hierba, mojón, mar de nubes, conos lejanos, sol con rayos y polvo dorado.
- **de perfil (regla 8):** todas las caminatas (valle, montaña, calle y cima) se ven de lado o a 3/4; nunca camina de espaldas a la cámara.
- **cero clipping (regla 9):** los pies se colocan con eventos de pisada sobre el perfil real del suelo (`walkPlan`/`listPlan` + IK de piernas).
  - En el zigzag cada pisada cae sobre su tramo, incluidos los rellanos de las cimas y del valle.
  - La rodilla y el pie se apoyan en el rellano del valle al caer.
  - En la calle el reflejo nace exactamente en los pies.
  - En la cima las rocas quedan fuera de la línea por la que camina.
  - Revisado con recortes a resolución completa: zigzag (42.5 / 44.3 / 48.5 s), suelo mojado (58 s) y cima (69.5 s).
- **mezcla:** se valida en `audio.py` y sobre el MP4 en `qc.py`.
  - SFX a −19.5..−21.5 dB: lluvia (0–16.8 s), página gruesa (27.66 s), caída (43.43 s; el golpe de rodillas suena en «caes», 43.85 s), sacudida de polvo (45.36 s), pasos en el agua desde 56.6 s y brisa cálida (69–81.3 s).
  - La música sube a ~−19 dB en las pausas emocionales y en el cierre (76–81.3 s), y termina con un fade-out de 79.8 a 81.3 s.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–17.2 s | Valle nocturno con lluvia: camina de perfil protegiendo la chispa; gradas vacías y marcador `0 APLAUSOS` | Lluvia (0–16.8 s) |
| 17.2–37.7 s | Libro gigante: `FÁCIL — FIN` (26.44 s) y la página que pasa a los capítulos dorados | Página gruesa (27.66 s) |
| 37.7–51.95 s | Montaña: la recta se rompe, el zigzag se enciende; sube, cae de rodillas, se sacude y sube más alto | Caída (43.85 s), polvo (45.36 s) |
| 51.95–66.6 s | Calle 06:00 con suelo mojado: el reflejo dorado del yo futuro sube y le envuelve | Pasos en el agua desde 56.6 s |
| 66.6–81.3 s | Cima ámbar con nubes de oro: respira mirando el horizonte, dolly-out; `GUARDA ESTE VIDEO.` | Brisa cálida (69–81.3 s); fade-out 79.8–81.3 s |

Mezcla: MP4 −13.9 LUFS integrados, pico real −1.9 dBFS; voz −14.5 LUFS. La voz queda entre 7.9 y 11.2 dB sobre la música en cada frase. Música bajo la voz −28.9..−24.3 dB; pausas emocionales −19.2..−18.2 dB. Picos de los SFX clave: página 28.14 s (la página suena mientras se curva desde 27.66 s), caída 43.86 s y polvo 45.37 s. El audio se codifica con `-aac_coder fast`: el codificador AAC por defecto metía un pico suelto de +1.1 dBFS en 50.0 s.

```bash
cd s4_e05
npm install
python3 audio.py                      # voz -14.5 LUFS, ducking, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 3,11,19,26.8,28.8,39,44.3,48.5,58,64.8,75
node render.cjs                       # -> output/s4_e05_historias_no_son_rectas_es.mp4
python3 qc.py                         # ffprobe + mezcla + SFX clave + output/preview_s4_e05_es.jpg
```

## 41. Temporada 4 · E06: EL CEMENTERIO DEL TALENTO — formato narrado cinematográfico (español, 100 % original) (`s4_e06/`)

Video vertical de exactamente 81.2 s (`output/s4_e06_cementerio_del_talento_es.mp4`). Sexto episodio de la temporada 4: guion narrado (`voces_t4/s4_e06_voz.mp3`, 80.17 s) sobre el instrumental 26 (segmento 10.0–91.2 s), subtítulos editoriales sincronizados palabra a palabra y el estilo de siempre (stickman 2D de tinta kintsugi a 12 fps sobre escenas 3D a 30 fps, Noir Ámbar con contraste azul frío).

Nueve decorados 3D en siete escenas:
1. **Sala de los monolitos (0–11.4 s).** Tres monolitos de piedra con letras azules frías (`TALENTO`, `EGO`, `ORGULLO`) entre columnas, arcos, cadenas, braseros apagados y niebla. Cada palabra recibe un golpe seco, un tajo de luz la cruza y el monolito se apaga. En «obsesión» (9.82 s) le estalla en el pecho una chispa dorada.
2. **Cementerio del talento (11.4–22.6 s).** Cementerio azul con niebla: filas de lápidas con estrellas apagadas y epitafios (`TALENTO DESPERDICIADO`), cruces, mausoleo, árboles secos, verja de hierro y faroles fríos. Camina de perfil dejando un rastro de gotas de oro.
3. **El ego y el escritorio (22.6–29.8 s).** En un teatro vacío, el EGO azul espera aplausos sobre su podio bajo un foco, frente a cuatro siluetas sentadas en sillas reales que aplauden en «aplaudan». Corte seco: él trabaja solo en un escritorio bajo un haz ámbar, sentado en su taburete, con el lápiz en la mano, un corcho con notas, estanterías y una ventana.
4. **El muro (29.8–40.25 s).** Un muro alto de bloques. El ORGULLO, de brazos cruzados, se queda abajo. En 31.1 s cae una piedra pesada de lo alto del muro. Un mentor con farol desenrolla una escalera de cuerda; él sube peldaño a peldaño (manos y pies en cada travesaño) y el mentor le da la mano para coronar.
5. **La calle y el taller a las 03:00 (40.25–57.0 s).** Calle mojada de noche con el neón `MOTIVACIÓN`, el cartel `PLAN PERFECTO`, farolas, cables y charcos. Pasa de perfil ante la ventana azul de una fiesta llena de siluetas bailando (52.6 s). Luego, bajo el rótulo `03:00`, trabaja en el taller con la lluvia de fondo: martillo sobre el yunque cada 0.5 s con chispas sincronizadas, y la fragua que prende en «siguen» (55.8 s).
6. **La cuesta DIFÍCIL (57.0–67.3 s).** Ladera extruida bajo la tormenta, con rocas, banderas al viento, acantilados lejanos y el cartel `DIFÍCIL`. Hay relámpagos en «dolería», «golpe», «mayoría» y «apaga». Las siluetas azules se paran y dan media vuelta; él enciende un fuego ámbar en el pecho («fuego», 63.32 s) y sigue subiendo.
7. **La campana del PROMEDIO (67.3–81.2 s).** Una campana de Gauss monumental y luminosa con 46 siluetas grises en el centro (`PROMEDIO`), líneas sigma y una cuadrícula. Él sube a un pico dorado más alto, que se eleva con cada pulso de subgrave, frente a un amanecer ámbar gigante, con un dolly-out continuo hasta el final.

- **subtítulos:** 51 bloques de 2 a 6 palabras (palabra clave en oro ámbar), cuadrados con el arranque real de la voz y dentro de los márgenes seguros (izq. ≥ 90, der. ≥ 150, arriba ≥ 190, abajo ≥ 300 px). Los encuadres de la sala, el teatro, el escritorio y el taller dejan los pies por encima de la banda de subtítulos.
- **entornos ricos con capas (regla 7):** cada decorado tiene suelo, primer plano, plano medio, fondo, niebla y partículas propias, como se describe arriba.
- **de perfil (regla 8):** las caminatas del cementerio, el muro, la calle, la cuesta y el pico se ven de lado o a 3/4; nunca camina de espaldas.
- **cero clipping (regla 9):**
  - Las pisadas caen sobre el perfil real de cada suelo (`walkPlan` con IK de piernas, incluidas la cuesta y el pico).
  - Sentado, la cadera se apoya en el taburete y las sillas reales (`pull` hacia cámara en los planos sentados).
  - Manos y pies van a cada peldaño de la escalera.
  - Las manos van al lápiz, al martillo y al yunque.
  - Revisado con recortes a resolución completa: público del teatro (23.2 s), escritorio (28 s), escalera (38.5 s) y taller (55.5 s).
- **mezcla:** se valida en `audio.py` y sobre el MP4 en `qc.py`.
  - SFX a −18.5..−21 dB: tres golpes secos en TALENTO, EGO y ORGULLO (1.15 / 3.05 / 4.93 s), viento frío del cementerio desde 12.94 s, aplausos huecos con eco (23.9 s), piedra pesada (31.1 s), lluvia intensa (52.6–57.2 s), fuego que prende (55.8 s) y pulso de subgrave (72–80 s).
  - Pasos a −28 dB en cada caminata y golpes de yunque suaves en el taller.
  - La música baja a −25..−27 dB bajo la voz, sube a −18.6..−22.1 dB en las pausas clave y crece desde 57.2 s hasta el cierre (−16.4 dB tras la voz). Termina con un fade-out de 79.8 a 81.2 s.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–11.4 s | Monolitos TALENTO / EGO / ORGULLO que se apagan; chispa de oro en el pecho (9.82 s) | 3 golpes secos (1.15 / 3.05 / 4.93 s) |
| 11.4–22.6 s | Cementerio azul de estrellas apagadas; camina de perfil dejando gotas de oro | Viento frío desde 12.94 s |
| 22.6–29.8 s | EGO en su podio esperando aplausos; corte al escritorio solitario bajo el haz ámbar | Aplausos huecos (23.9 s) |
| 29.8–40.25 s | Muro alto: ORGULLO de brazos cruzados; el mentor tiende la escalera y él sube | Piedra pesada (31.1 s) |
| 40.25–57.0 s | Calle mojada, ventana de la fiesta (52.6 s); taller 03:00, yunque y fragua | Lluvia (52.6–57.2 s), fuego (55.8 s) |
| 57.0–67.3 s | Cuesta DIFÍCIL en la tormenta: los demás se retiran; fuego en el pecho y sigue | Relámpagos visuales, música en ascenso |
| 67.3–81.2 s | Campana del PROMEDIO; el pico dorado frente al amanecer, dolly-out | Pulso de subgrave (72–80 s); fade-out 79.8–81.2 s |

Mezcla: MP4 −14.2 LUFS integrados, pico real −1.1 dBFS; voz −14.5 LUFS. La voz queda entre 8.2 y 8.8 dB sobre la música en cada frase. Música bajo la voz −29.0..−25.5 dB; pausas clave −22.1..−18.6 dB; último segundo −16.4 dB. Picos de los SFX clave: aplausos 24.48 s (el eco crece desde 23.9 s), piedra 31.10 s y fuego 55.80 s. Audio codificado con `-aac_coder fast`.

```bash
cd s4_e06
npm install
python3 audio.py                      # voz -14.5 LUFS, ducking, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 3,9.9,20.5,23.2,28,38.5,44,52.8,55.5,64,71,79
node render.cjs                       # -> output/s4_e06_cementerio_del_talento_es.mp4
python3 qc.py                         # ffprobe + mezcla + SFX clave + output/preview_s4_e06_es.jpg
```

## 42. Temporada 4 · E07: ACTÚA COMO QUIERES SER — formato narrado cinematográfico (español, 100 % original) (`s4_e07/`)

Video vertical de exactamente 74.5 s (`output/s4_e07_actua_como_quieres_ser_es.mp4`). Séptimo episodio de la temporada 4: guion narrado (`voces_t4/s4_e07_voz.mp3`, 73.48 s) sobre el instrumental 28 (tramo 0.0–74.5 s), subtítulos editoriales sincronizados palabra a palabra y el estilo de siempre (stickman 2D de tinta kintsugi a 12 fps sobre escenas 3D a 30 fps, Noir Ámbar con contraste azul frío).

El hilo conductor es **el holograma TÚ MAÑANA**: la misma figura, erguida y serena, dibujada en luz dorada punteada. Es una trama de puntos que recorta el trazo, con líneas de barrido y un brillo aditivo, y se vuelve sólida al fundirse.

Diez decorados 3D:
1. **Dormitorio de noche (0–10.6 s).** Azul frío. Él, encorvado (`TÚ HOY`), frente a su holograma (`TÚ MAÑANA`) a contraluz del ventanal con la ciudad. Se va irguiendo como él.
2. **El mismo dormitorio al alba (10.6–21.3 s).** Sentado al pie de la cama, medio dormido; detrás, su holograma sentado y despierto.
   - El despertador `06:00` de la mesita parpadea en rojo y él lo apaga de un toque (18.16 s).
   - Se levanta de inmediato, de perfil, a la vez que el holograma.
3. **Cuatro micro-escenas por corte seco:**
   - **Gimnasio (21.3 s).** Press de mancuernas bajo un foco cálido, frente al holograma, que va un instante por delante.
   - **Cocina (23.5 s).** Voltea el celular de la pantalla azul (99+): cae boca abajo y se apaga (24.36 s).
   - **Calle al atardecer (26.05 s).** Camina de perfil junto a una persona cálida y deja atrás pantallas azules (`♥ 99+`, `1 VIDEO MÁS`, `NOTIFICACIONES (37)`, `SCROLL`) y siluetas mirando el celular.
   - **Escritorio nocturno (28.75 s).** Trabaja con la lámpara ámbar mientras sus grietas kintsugi se encienden.
4. **El estudio de los bloques (33.5–41 s).** Una pantalla de teléfono gigante marca `$0 · 0 RESULTADOS · PROGRESO 0%`. Él se agacha a la pila y asienta cinco bloques dorados, uno sobre otro, cada 1.3 s. Cada bloque sale de la pila y aterriza exactamente sobre el anterior.
5. **Sala de mármol (41–51 s).** Entra de perfil (3/4) con los hombros erguidos por una gran puerta luminosa: columnas, arañas, cuadros y alfombra roja.
   - Una caja de mudanza se vuelca desde lo alto de una pila y cae delante de él (47.0 s).
   - No entra en pánico: respira, se agacha, la levanta y la deja en una consola.
6. **Galería del alba (51–62.1 s).** Ventanales con haces de luz. El holograma camina delante con sus mismos pasos y, paso a paso, se acerca hasta superponerse a él.
7. **El mirador al amanecer (62.1–74.5 s).** Balaustrada, olivos, la ciudad a sus pies y las montañas.
   - En «deje de ser un ensayo» (66.18 s) el holograma se solidifica dentro de él con un destello dorado kintsugi.
   - Sigue caminando de perfil hacia el sol, con un dolly-out continuo hasta el final.

- **subtítulos:** 52 bloques de 1 a 6 palabras (palabra clave en oro ámbar), cuadrados con el arranque real de la voz y dentro de los márgenes seguros. La voz dice «a las 6»: el subtítulo pone `A LAS SEIS,`. El reloj `06:00` es 3D, de formato 24 h, y queda entero dentro del cuadro.
- **entornos ricos con capas (regla 7):**
  - dormitorio: ventanal con ciudad, cortinas, cama, mesita con despertador, estantería, cuadros, armario, escritorio, planta, alfombra y lámpara de pie;
  - gimnasio: espejo, racks de mancuernas, barra en soporte, banco, kettlebells y cartel `DISCIPLINA`;
  - cocina: encimera, armarios, ventana de la mañana, nevera, lámpara colgante, taza y plato;
  - calle: fachadas, farolas, café con toldo y pantallas;
  - estudio: columnas de hormigón, pedestales y focos;
  - sala y galería de mármol;
  - mirador con ciudad, montañas, nubes y polvo dorado.
- **de perfil (regla 8):** todas las caminatas (calle, sala de mármol, galería y mirador) se ven de lado o a 3/4. La cámara nunca pasa por detrás.
- **cero clipping (regla 9):**
  - La mesita queda detrás de la cama, así el holograma sentado y de pie no la atraviesa.
  - Sentado en la cama y en el taburete, el plano se adelanta (`pull`) y los pies quedan en el suelo.
  - La mano va al despertador y al celular, y las manos van a cada bloque y a la caja.
  - Revisado con recortes a resolución completa: cama (13 s), bloques (36.8 s) y caja (48.2–50 s).
- **mezcla:** se valida en `audio.py` y sobre el MP4 en `qc.py`.
  - SFX a −18.5..−21 dB: alarma digital apagada de un toque (17.61–18.16 s), celular bloqueándose boca abajo (24.36 s), teclado/lápiz en silencio (29.0–33.2 s), pasos firmes en mármol (desde 41.3 s), la caja que cae (47.0 s) y resonancia dorada en la fusión (66.18 s).
  - Bloques que se asientan y pasos suaves, a −25..−28 dB.
  - La música sube en las pausas clave y se vuelve más cálida desde «Porque aquí está el secreto» (51.2 s). Termina con un fade-out de 73.2 a 74.5 s.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–10.6 s | Dormitorio de noche: `TÚ HOY` frente al holograma `TÚ MAÑANA` | — |
| 10.6–21.3 s | Alba: despertador `06:00`, lo apaga de un toque y se levanta con su holograma | Alarma + toque (18.16 s) |
| 21.3–33.5 s | Gimnasio, celular boca abajo, calle con persona cálida, escritorio nocturno | Celular (24.36 s), teclado (29.0 s) |
| 33.5–41 s | Pantalla gigante `$0`; cinco bloques dorados, uno tras otro | Bloques que se asientan |
| 41–51 s | Entra por la gran puerta de la sala de mármol; la caja cae y la recoge sereno | Pasos en mármol (41.3 s), caja (47.0 s) |
| 51–62.1 s | Galería del alba: el holograma se acerca paso a paso | Música más cálida desde 51.2 s |
| 62.1–74.5 s | Mirador: fusión dorada (66.18 s), camina hacia el sol, dolly-out | Resonancia dorada; fade-out 73.2–74.5 s |

Mezcla: MP4 −14.5 LUFS integrados, pico real −1.9 dBFS; voz −14.5 LUFS. La voz queda entre 8.2 y 9.5 dB sobre la música en cada frase. Música bajo la voz −27.9..−25.6 dB; pausas clave −20.6..−19.4 dB; último segundo −16.6 dB. Picos de los SFX clave: celular 24.36 s, caja 47.00 s y resonancia dorada 66.33 s. Audio codificado con `-aac_coder fast`.

```bash
cd s4_e07
npm install
python3 audio.py                      # voz -14.5 LUFS, ducking, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 5,13,18.2,22,24.2,27,31,38.6,44,49.4,56,67
node render.cjs                       # -> output/s4_e07_actua_como_quieres_ser_es.mp4
python3 qc.py                         # ffprobe + mezcla + SFX clave + output/preview_s4_e07_es.jpg
```

## 43. Temporada 4 · E08: NADIE VIENE A SALVARTE — formato narrado cinematográfico (español, 100 % original) (`s4_e08/`)

Video vertical de exactamente 78.8 s (`output/s4_e08_nadie_viene_a_salvarte_es.mp4`). Octavo episodio de la temporada 4: guion narrado (`voces_t4/s4_e08_voz.mp3`, 77.78 s) sobre el instrumental 30 (tramo 25.0–103.8 s), subtítulos editoriales sincronizados palabra a palabra y el estilo de siempre (stickman 2D de tinta kintsugi a 12 fps sobre escenas 3D a 30 fps, Noir Ámbar con contraste azul frío).

Un solo decorado en capas, una parada de autobús de madrugada bajo la lluvia:
- marquesina de chapa con cristal trasero, fluorescente y letrero LED `PRÓXIMO --:--`;
- panel `LÍNEA 0 · SIN SERVICIO`, poste `BUS` y papelera;
- banco de madera y el gran reloj de estación en el cristal;
- acera de losas mojadas con charcos que reflejan las farolas frías, bordillo y carretera vacía con su línea discontinua;
- valla y edificios oscuros con pocas ventanas;
- a la derecha, un camino de losas entre rocas y hierba que se abre al horizonte del alba.

Siete planos por fundido corto:
1. **La parada (0–7.6 s).** Sentado en el banco, mira la acera vacía. Con el golpe sub de «Nadie viene a salvarte» (5.3 s) el fluorescente parpadea y la cámara tiembla.
2. **Los espejismos (7.6–21.7 s).** Sobre la calzada aparecen en azul frío:
   - un dado y billetes `$ 1000` flotando (8.4 s);
   - una silueta punteada que le tiende la mano (12.1 s);
   - el letrero LED `LUNES PERFECTO` (17.4 s).
   
   Cada uno se deshace en humo azul que sube; el último, antes, parpadea y se apaga. Él levanta la cabeza con cada uno y la vuelve a bajar.
3. **El reloj (21.7–40.9 s).** Encorvado, codos en las rodillas, con el gran reloj detrás. De 27.7 a 39.7 s el minutero se acelera hasta girar sin piedad y luego frena.
4. **Primer plano (40.9–47.2 s).** La cabeza hundida, solo, bajo la lluvia.
5. **«Pero» (47.2–58 s).** La lluvia amaina, el cielo se aclara un poco y las grietas kintsugi de su pecho se encienden en ámbar. Al decir «significa» (53.1 s) se levanta del banco y se sacude el agua fría.
6. **Sus manos (58–67.1 s).** Primer plano de sus propias manos abiertas frente a la cara, con venas doradas que brillan, sobre un latido tranquilo.
7. **La linterna (67.1–78.8 s).** Se agacha y toma del asa la linterna que estaba apagada en el suelo. Al decir «Enciende» (70.3 s) un destello ámbar inunda la estación:
   - la lluvia se seca;
   - los charcos y el cielo pasan al alba;
   - el sol se abre a la derecha.
   
   Camina de perfil por el camino de piedra con la luz en la mano mientras la cámara hace un dolly-out continuo.

- **cero clipping (regla 9):**
  - Sentado, el plano se adelanta (`pull`) y los pies quedan apoyados en el suelo delante del banco (IK de piernas).
  - Al levantarse, los pies pasan a su sitio de pie; en el agachado, la mano derecha va al asa real de la linterna 3D, que desde ese instante se dibuja en su mano.
  - Bajo la marquesina no llueve.
  - Revisado con recortes a resolución completa: banco (3 s y 52 s), mano en la linterna (69 s) y la marcha (73.5 s).
- **regla 8:** la única caminata es de perfil o 3/4 hacia la derecha; nunca de espaldas.
- **mezcla:** se valida en `audio.py` y sobre el MP4 en `qc.py`.
  - SFX a −18.5..−21.5 dB: lluvia nocturna sobre chapa y asfalto (0–46 s), golpe sub-bass seco (5.3 s), tictac de reloj que se acelera (27.7–39.7 s), latido tranquilo (58.1–66.0 s) y el CLICK-WHOOSH cálido de la linterna (70.3 s).
  - El apoyo al levantarse y los pasos en el camino, a −27..−28 dB.
  - La música sube en las pausas clave (tras «salvarte», «faltan», «fácil», «esperarte» y «decisión») y desde «Pero» (47.4 s) crece en una rampa larga hasta la linterna y el cierre. Termina con un fade-out de 77.5 a 78.8 s.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–7.6 s | Parada nocturna bajo la lluvia; el fluorescente parpadea | Lluvia; golpe sub (5.3 s) |
| 7.6–21.7 s | Espejismos azules: suerte, persona mágica, `LUNES PERFECTO`; se deshacen en humo | Lluvia |
| 21.7–40.9 s | Encorvado; el gran reloj gira cada vez más rápido | Tictac acelerado (27.7–39.7 s) |
| 40.9–47.2 s | Primer plano, cabeza hundida | Lluvia; pausa tras «esperarte» |
| 47.2–58 s | La lluvia amaina, el pecho se enciende; se levanta (53.1 s) | Música en crecida desde 47.4 s |
| 58–67.1 s | Sus manos abiertas con venas doradas | Latido (58.1–66.0 s) |
| 67.1–78.8 s | Recoge y enciende la linterna (70.3 s); alba; camina de perfil, dolly-out | Click-whoosh; pasos; fade-out 77.5–78.8 s |

Mezcla: MP4 −13.2 LUFS integrados, pico real −0.9 dBFS; voz −14.5 LUFS. La voz queda entre 8.2 y 9.4 dB sobre la música en cada frase. Música bajo la voz −29.1..−25.4 dB; pausas clave −20.1..−19.8 dB; último segundo −15.4 dB. Picos de los SFX clave: golpe sub 5.44 s, apoyo al levantarse 53.46 s y linterna 70.30 s. Audio codificado con `-aac_coder fast`.

```bash
cd s4_e08
npm install
python3 audio.py                      # voz -14.5 LUFS, ducking, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 3,9.5,14,19,30,44,50,55,62,69,71.5,77
node render.cjs                       # -> output/s4_e08_nadie_viene_a_salvarte_es.mp4
python3 qc.py                         # ffprobe + mezcla + SFX clave + output/preview_s4_e08_es.jpg
```

## 44. Temporada 4 · E09: EL PRECIO DEL SILENCIO — formato narrado cinematográfico (español, 100 % original) (`s4_e09/`)

Video vertical de exactamente 79.6 s (`output/s4_e09_precio_del_silencio_es.mp4`). Noveno episodio de la temporada 4: guion narrado (`voces_t4/s4_e09_voz.mp3`, 78.63 s) sobre el instrumental 29 (tramo 0.0–79.6 s), subtítulos editoriales sincronizados palabra a palabra y el estilo de siempre (stickman 2D de tinta kintsugi a 12 fps sobre escenas 3D a 30 fps, Noir Ámbar con contraste azul frío).

El hilo conductor es **el medidor `FUEGO`**, un HUD en la zona segura superior: barra con degradado de llama que parpadea en rojo cuando está casi vacía. Va de la mano de la llama de su pecho, que crece o se apaga con él.

Tres decorados 3D en capas:
- **El salón azul-gris:** papel pintado, ventanas de noche con cortinas, cuadros, aparador, planta, alfombra, lámpara colgante fría, la mesa con platos, copas y vela, y cuatro sillas con las siluetas.
- **El dormitorio-escritorio nocturno:** escritorio con flexo apagado, corcho de bocetos, estantería, ventana con luz de luna, cama deshecha y calendario `MES 1`.
- **El taller de ladrillo:** dos grandes hojas correderas de madera, banco de trabajo con tablero de herramientas, estanterías, tablones, caballetes, bloques de piedra, bombillas colgantes, el calendario de pared y el pedestal de la obra.

Siete planos:
1. **La mesa (0–23.65 s).** Sentado en su taburete en la cabecera (`pull`), cuenta su plan con entusiasmo a cuatro siluetas azules. Con cada frase (10.5, 13.8, 17.4 y 20.9 s):
   - un chorro de chispas doradas sale de su pecho hacia la mesa;
   - se vuelve estrellas azules que mueren en un segundo, mientras las siluetas aplauden un instante;
   - el medidor cae `100% → 80% → 62% → 45% → 15%`.
2. **El escritorio (23.65–33.2 s).** Frente a la hoja en blanco, a la luz de la luna. Con «hambre» y el combustible vaciándose (28.1 s) el medidor cae a `5%` y parpadea, y él apoya la cabeza sobre la mesa.
3. **Las máscaras (33.2–44.35 s).** Dos de la mesa le sonríen con máscaras amables. Cuando se da la vuelta (41.3 s), sus grandes sombras en la pared se ríen en azul frío.
4. **Se levanta (44.35–46.7 s).** Deja el taburete.
5. **El taller (46.7–58.45 s).** Cierra la hoja corredera en silencio (`CLACK`, 47.6 s), camina de perfil al banco y voltea el celular boca abajo (50.9 s). Después se lleva la mano al pecho y las motas doradas entran en él.
6. **Seis meses (58.45–66.55 s).** Time-lapse en luz ámbar creciente:
   - el calendario pasa `MES 1 → MES 6`, con cada hoja levantándose;
   - él esculpe con martillo y cincel, entre chispas, una gran llama dorada facetada que crece pieza a pieza;
   - el medidor vuelve a `100%`.
7. **La obra (66.55–79.6 s).** A los 66.9 s abre las dos hojas de par en par y la luz ámbar se derrama hacia fuera. Los cuatro de la mesa quedan en silencio mirando la obra. Él se aparta, se gira y queda sereno de perfil junto a ella, con un dolly-out continuo.

- **cero clipping (regla 9):**
  - Sentados (taburete, sillas y escritorio), los planos se adelantan (`pull`) y los pies quedan en el suelo con IK de piernas.
  - Las siluetas de la mesa quedan detrás del tablero por profundidad real, y las de fuera quedan tras el muro hasta que se abren las puertas.
  - La cabeza descansa sobre la mesa; las manos van al asa de la hoja, al celular, a la obra y a los tiradores.
  - Revisado con recortes a resolución completa: mesa (12 s), escritorio (31 s), puerta (47.3 s) y máscaras (42.5 s).
- **regla 8:** las caminatas (con la hoja, hacia el banco y al apartarse) son de perfil.
- **mezcla:** se valida en `audio.py` y sobre el MP4 en `qc.py`.
  - SFX a −18.5..−21 dB: aplausos huecos con burbujas que se apagan rápido (11.1–22 s), combustible que se vacía (28.1 s), cierre seco de la puerta (47.6 s), hojas del calendario (58.6–66 s) y resonancia cálida majestuosa al revelar la obra (66.9 s).
  - Pasos suaves a −28 dB.
  - La música sube en las pausas clave y crece desde «Guarda toda esa energía» (58.8 s). Termina con un fade-out de 78.2 a 79.6 s.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–23.65 s | Mesa azul: cuenta el plan; chispas → estrellas azules; `FUEGO 100% → 15%` | Aplausos huecos (11.1–22 s) |
| 23.65–33.2 s | Escritorio nocturno, hoja en blanco; `FUEGO 5%`; cabeza sobre la mesa | Combustible vaciándose (28.1 s) |
| 33.2–46.7 s | Máscaras amables; las sombras se ríen al darse la vuelta; se levanta | Pausa tras «abandonas» |
| 46.7–58.45 s | Cierra la puerta del taller, celular boca abajo, guarda la luz | `CLACK` (47.6 s) |
| 58.45–66.55 s | Time-lapse `MES 1 → MES 6`, esculpe la obra dorada; `FUEGO 100%` | Hojas del calendario |
| 66.55–79.6 s | Abre las puertas: los de la mesa miran en silencio; sereno de perfil, dolly-out | Resonancia (66.9 s); fade-out 78.2–79.6 s |

Mezcla: MP4 −14.2 LUFS integrados, pico real −1.6 dBFS; voz −14.5 LUFS. La voz queda entre 8.1 y 9.8 dB sobre la música en cada frase. Música bajo la voz −26.6..−24.7 dB; pausas clave −21.8..−19.4 dB; último segundo −18.5 dB. Picos de los SFX clave: combustible 28.52 s, puerta 47.60 s y resonancia de la obra 67.35 s. Audio codificado con `-aac_coder fast`.

```bash
cd s4_e09
npm install
python3 audio.py                      # voz -14.5 LUFS, ducking, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 4,12,18,26,31,38,42.5,47.3,55,61,64.5,77
node render.cjs                       # -> output/s4_e09_precio_del_silencio_es.mp4
python3 qc.py                         # ffprobe + mezcla + SFX clave + output/preview_s4_e09_es.jpg
```

## 45. Temporada 4 · E10 (GRAN FINAL): EL DÍA QUE DECIDISTE NO RENDIRTE — formato narrado cinematográfico (español, 100 % original) (`s4_e10/`)

Video vertical de exactamente 81.3 s (`output/s4_e10_dia_no_rendirte_es.mp4`). Episodio final de la temporada 4: guion narrado (`voces_t4/s4_e10_voz.mp3`, 80.25 s) sobre el instrumental 27 (tramo 0.0–81.3 s), subtítulos editoriales sincronizados palabra a palabra y el estilo de siempre (stickman 2D de tinta kintsugi a 12 fps sobre escenas 3D a 30 fps, Noir Ámbar con contraste azul frío).

El hilo conductor son **las grietas**: doradas y tenues al principio (el que mira atrás ya es Kintsugi), oscuras en los recuerdos y bajo la lluvia, y llenándose de **oro líquido** en el clímax (40.1–47.9 s).

Cuatro decorados 3D en capas:
- **El puente monumental sobre el mar de nubes:**
  - tablero de losas con camino central;
  - tímpanos con arcos rebajados y dovelas, y pilas con tajamar que se hunden en las nubes;
  - pretil trasero con paneles y farolas cada 4 m, y bordillo bajo delante (nunca tapa los pies);
  - dos torres-puerta con ventanas encendidas y estandarte, y estatuas guardianas con lanza;
  - mar de nubes en capas a distintas alturas, cordilleras lejanas y cielo por escena (crepúsculo, tormenta, oro, amanecer).
- **El escritorio nocturno bajo la lluvia:** flexo apagado, corcho de bocetos, estantería, regueros de lluvia que corren por el cristal y la ciudad detrás.
- **El pasillo de las tres puertas:**
  - tres huecos reales con habitaciones cálidas detrás (301, 303, 305) y luz que se derrama en el suelo;
  - fluorescentes fríos, tuberías, extintor, banco de espera, cartel `SALIDA` y ventana con lluvia.
- **El dormitorio de noche:** la cama con almohadas, mesita con despertador `03:14`, ventanal con la luna y la ciudad, estantería, armario, escritorio, planta y alfombra.

Ocho planos:
1. **El puente al crepúsculo (0–11.75 s).** Camina despacio de perfil; se detiene y mira atrás por encima del hombro, sereno («noche», 8.1–10.7 s), y vuelve a mirar al frente.
2. **Recuerdo 1, el escritorio (11.75–16.2 s).** Sentado (`pull`) en luz azul fría, agotado. Con «pecho apretado» apoya la cabeza sobre la mesa.
3. **Recuerdo 2, las puertas (16.2–19.95 s).** Las tres puertas se cierran una tras otra (16.92, 17.72 y 18.5 s). Su luz cálida se apaga, la cámara tiembla un poco y él se encoge con cada golpe.
4. **Recuerdo 3, la cama (19.95–25.95 s).** Acostado boca arriba sobre la manta, mirando el techo bajo la luna.
5. **La tormenta en el puente (25.95–37.72 s).**
   - Pasos pesados de perfil bajo la lluvia.
   - Cae de rodillas sobre la piedra (31.6 s), con un golpe y un temblor de cámara.
   - Las grietas oscuras le cruzan el cuerpo con «te rompiste por dentro».
   - Con «volviste a intentarlo» apoya la mano en la piedra y se levanta (35.9–37.2 s).
6. **El clímax Kintsugi (37.72–51.17 s).**
   - Primer plano. A los 40.1 s entra un destello dorado y cada grieta se llena de oro líquido brillante.
   - Las motas de oro suben y la lluvia se seca (42.3–45.1 s).
   - El cielo pasa de tormenta azul a oro y el grading de frío a ámbar.
   - Se mira el brazo dorado y luego se yergue con orgullo tranquilo («fuerte», «sereno»).
7. **El corredor de fuego (51.17–61.32 s).**
   - Camina de perfil, con paso majestuoso, bajo cuatro arcos de brasas, entre braseros y ascuas en el suelo.
   - Lo ven en 3/4 por delante, nunca por detrás.
   - Las ascuas doradas suben; la luz del fuego titila y lo ilumina más.
   - Cruza el arco central a los 55.9 s, con el sonido de fuego y viento.
8. **El mirador del amanecer (61.32–81.3 s).**
   - Llega a la terraza redonda del extremo del puente: rosa de los vientos dorada en el suelo, balaustrada solo por detrás.
   - Delante, un amanecer cósmico ámbar gigantesco: sol enorme con rayos, mar de nubes doradas, cordilleras y polvo de oro.
   - Respira hondo (61.84 s) y mira el camino recorrido («Mira todo lo que ya sobreviviste»). Después gira de perfil hacia el horizonte, completamente dorado.
   - Dolly-out majestuoso y continuo hasta el final.
   - Cierre editorial `EL MEJOR CAPÍTULO / EMPIEZA HOY.` en la zona segura superior, desde «bajarte».

- **cero clipping (regla 9):**
  - Sentado en el taburete con `pull`, los pies en el suelo con IK y las manos sobre el tablero.
  - Acostado: el plano 2D gira −90° sobre la cadera y apoya en el colchón, con la cabeza en la almohada.
  - La rodilla y el pie se apoyan en la piedra con la altura calculada por la pose (`supportDepth`); la mano va a la piedra con IK.
  - Revisado con recortes a resolución completa en el escritorio (15.5 s), la cama (23 s), la rodilla (32.5 s), la mano en la piedra (35.7 s), al levantarse (36.6 s), en el corredor (53 y 57 s) y en el mirador (62.5 s).
- **reglas 3, 4 y 8:**
  - Rim-light azul hielo en los recuerdos nocturnos y la tormenta; rim dorado frente al sol.
  - Las farolas, los arcos y el pretil respetan la profundidad real.
  - Todas las caminatas son de perfil o en 3/4 por delante.
- **mezcla:** se valida en `audio.py` y sobre el MP4 en `qc.py`.
  - SFX a −19..−21.5 dB:
    - brisa de altura (0–11.6 s);
    - lluvia fina en el escritorio (11.75–16.35 s);
    - tres puertas que se cierran (16.92 / 17.72 / 18.5 s);
    - lluvia sobre el puente (26.05–44.45 s);
    - rodilla contra la piedra (31.6 s);
    - latido calmo con resonancia dorada del Kintsugi (40.1–49.3 s);
    - fuego y viento en el arco (55.3–58.5 s);
    - respiración profunda con brisa luminosa y polvo de oro en la cumbre (61.3–81.3 s).
  - Pasos suaves a −28 dB.
  - Piano íntimo bajo la voz; sube en las pausas clave (tras «todo», «esfuerzo», «igual», «traicionarte» y «bajarte») y crece en un crescendo largo desde «Pero escúchame bien» (38.1 s). Fade-out de 79.5 a 81.3 s.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–11.75 s | Puente sobre las nubes al crepúsculo; camina de perfil y mira atrás | Brisa de altura |
| 11.75–25.95 s | Recuerdos azules: escritorio bajo la lluvia, tres puertas que se cierran, cama mirando el techo | Lluvia fina; tres puertas (16.9–18.5 s) |
| 25.95–37.72 s | Tormenta en el puente: cae de rodillas, grietas oscuras, se levanta | Lluvia; rodilla (31.6 s) |
| 37.72–51.17 s | Primer plano: las grietas se llenan de oro líquido; la lluvia se seca | Latido y resonancia dorada; empieza el crescendo |
| 51.17–61.32 s | Corredor de arcos de brasas, de perfil | Fuego y viento en el arco (55.9 s) |
| 61.32–81.3 s | Mirador del amanecer cósmico: respira, mira atrás, perfil al horizonte; dolly-out; `EL MEJOR CAPÍTULO EMPIEZA HOY.` | Respiración y brisa luminosa; fade-out 79.5–81.3 s |

Mezcla: MP4 −12.8 LUFS integrados, pico real −1.6 dBFS; voz −14.5 LUFS. La voz queda entre 8.2 y 11.2 dB sobre la música en cada frase. Música bajo la voz −27.5..−25.0 dB; pausas clave −19.9..−19.0 dB; último segundo −18.1 dB. Picos de los SFX clave: primera puerta 16.98 s, rodilla 31.63 s y arco de brasas 56.47 s.

```bash
cd s4_e10
npm install
python3 audio.py                      # voz -14.5 LUFS, ducking, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 4,9.5,14,18,23,32.5,36.5,44,56,62.5,68,79
node render.cjs                       # -> output/s4_e10_dia_no_rendirte_es.mp4
python3 qc.py                         # ffprobe + mezcla + SFX clave + output/preview_s4_e10_es.jpg
```

## 46. Temporada 5 · E01: ¡DEJA DE PEDIR PERMISO! — estreno T5 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s5_e01/`)

- **Archivos:**
  - Vídeo: `output/s5_e01_deja_de_pedir_permiso_es.mp4` (49.5 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s5_e01_es.jpg`.
- **Voz:** `voces_t5/s5_e01_voz.mp3` (48.26 s) a −14 LUFS, compresión 3:1, pico real ≤ −0.8 dBFS.
- **Música:** «The Rebel Path» (cello), desde 155.42 s para que el regreso del tema caiga en el drop de 31.1 s.
  - Bajo la voz −23.4..−26.2 dB; la voz queda siempre 7.5–8.7 dB por encima.
  - Pausas y clímax −15.8..−17.3 dB.
  - Silencio seco a −40 dB entre 30.40 y 31.05 s (recoge el martillo).
  - Último segundo −12.1 dB.
- **Paleta punk:** carbón `#0A0A0C`, crema `#F4EFEA`, rojo `#EC1D16`, amarillo `#FFD600`, ámbar `#FF9E00`, cobalto `#2E6BFF`.
- **Tipografía póster (estilo @liesyoutell2):**
  - Inter Display Black en bloques de 2–4 palabras que golpean (escala 1.4 → 1 en 0.1 s), claves en rojo o amarillo, sin contorno negro sucio.
  - Serif itálica (Liberation Serif) entre comillas para las excusas; en la cápsula van en tarjetas crema con icono (aplausos, nube con flecha, sello verde APROBADO) que se acumulan.
  - Insignias `[ PERMISO ]`, `[ SIN EXCUSA ]` y `[ ADORNO EDUCADO ]` (tachada), inclinadas ±2° con microvibración.
  - La zona del texto cambia en cada plano y se elige sola para no tapar nunca una cabeza (regla 12), siempre dentro de la zona segura.
- **Decorados 3D:**
  - Taller industrial con neón cobalto, vigas en I, focos amarillos colgantes, banco de trabajo, bidones y palés.
  - La cápsula-molde de cemento y vidrio grueso, con grietas que se acumulan con cada golpe.
  - Calendario «TU VIDA» que arde.
  - Puerta de acero gigante con bisagras que salen volando.
  - Pasillo de jaulas con pasarela elevada: los grises miran desde arriba con ojos almendrados rojos y amarillos.
  - Ciudad nocturna de neón: asfalto mojado, charcos, farolas y cables.
- **Física y contactos (regla 9):**
  - El puño toca el vidrio en cada golpe.
  - La cara del martillo toca el vidrio exactamente en cada martillazo, con el swing dentro de la cápsula.
  - 46 fragmentos de vidrio y cemento en carriles que no se cruzan ni caen en la línea por la que camina.
  - La planta del pie se clava en la puerta en el instante de la patada; la puerta cae sobre su canto y queda plana, y él camina por encima.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–8.3 s | Plano detalle del puño contra el vidrio de la cápsula; plano medio entre barrotes; 3/4 a través del vidrio; tarjetas de excusas | Puñetazos en el vidrio |
| 8.3–10.0 s | Póster rojo ¡DESPIERTA!, grito y onda expansiva | Whoosh de póster |
| 10.0–19.47 s | Pasillo de jaulas: camina encorvado de perfil con el cartel `[ PERMISO ]`; contrapicado de los que miran; primer plano | Pasos |
| 19.47–23.8 s | Póster crema: reloj rojo que corre hacia atrás, reverencia | Reloj al revés |
| 23.8–27.4 s | Plano detalle: los ojos se encienden en amarillo | — |
| 27.4–30.4 s | Reloj de paletas 20 → 30 → 45 → 60 sobre el calendario que arde; ¡NADA! | Calendario ardiendo |
| 30.4–31.1 s | Silencio seco: recoge el martillo, chispas ámbar | Silencio (−40 dB) |
| 31.1–36.86 s | Drop: grietas de oro, martillazos; plano detalle del impacto | Subbajo y golpes |
| 36.86–38.75 s | ¡RÓMPELO!: estalla el molde, destello crema de 3 fotogramas, sale | Martillazo de cemento y vidrio |
| 38.75–42.95 s | ¡TÍRALA ABAJO!: patada frontal de perfil, cae la puerta, explosión de luz; camina por encima | Puerta derribada |
| 42.95–45.1 s | Póster amarillo/negro con ondas de sonido y el sello tachado | Ondas de ruido |
| 45.1–49.5 s | Travelling lateral por la ciudad de neón; clava el martillo; `SIN PERMISO` / `TOMA LO TUYO HOY` | Golpe final (48.3 s) |

Mezcla: MP4 −13.0 LUFS integrados, pico real −0.8 dBFS; voz −14.0 LUFS. La voz queda entre 8.0 y 8.3 dB sobre la música en cada frase. Picos de los SFX clave: martillazo 36.91 s, patada 39.48 s y golpe final 48.33 s.

```bash
cd s5_e01
npm install
python3 audio.py                      # voz -14 LUFS, música punk con silencio seco, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 1.3,6.5,9,14,21.5,25.5,28.8,32.3,36.95,39.5,44,48.8
node render.cjs                       # -> output/s5_e01_deja_de_pedir_permiso_es.mp4
python3 qc.py                         # ffprobe + mezcla + SFX clave + output/preview_s5_e01_es.jpg
```

## 47. Temporada 5 · E02: ¡SUELTA ESA PANTALLA! — T5 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s5_e02/`)

- **Archivos:**
  - Vídeo: `output/s5_e02_suelta_esa_pantalla_es.mp4` (47.4 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s5_e02_es.jpg`.
- **Voz:** `voces_t5/s5_e02_voz.mp3` (46.19 s) a −14 LUFS, pico real ≤ −0.8 dBFS.
- **Música:** «32 - Opr» [T5 Punk], desde 106.52 s para que el drop caiga en 31.38 s.
  - Bajo la voz −23..−25 dB; la voz queda siempre 7.9–8.3 dB por encima.
  - Pausas −17 dB.
  - Silencio seco a −40 dB entre 30.82 y 31.34 s (el puño se cierra sobre el cable).
  - Último segundo −12 dB.
- **Paleta:** negro `#07080D`, cian `#00E5FF`, magenta `#FF006E`, crema `#F4EFEA`, fuego `#FF5E00`, oro `#FFC300`.
- **Tipografía póster (estilo @liesyoutell2):**
  - Bloques de 2–4 palabras en mayúsculas ultra negras; claves en magenta, cian o naranja.
  - Serif itálica entre comillas para la excusa «no tienes tiempo».
  - Insignias `[ 03:00 HRS SCROLL ]`, `[ ❚❚ EN PAUSA ]` (parpadea sobre la cabeza), `[ 6" ]`, `[ 15 SEGUNDOS ]` y `[ EXCUSAS ]`.
  - El texto nunca tapa una cabeza y siempre queda dentro de la zona segura.
- **Decorados:**
  - Cuarto oscuro con rejilla de neón cian, sofá, 7 pantallas flotantes con feed animado y tres pantallas gigantes (entrenan / construyen / VIVEN).
  - Cables brillantes que lo atan al sofá.
  - Teléfono monumental de 6" que estalla en 40 fragmentos de vidrio cian con chispas naranjas.
  - Marco de pantalla gigante que él cruza de un salto, de perfil, hacia un amanecer naranja con camino, árboles y rocas.
  - Escenario con LED, truss, telones, 7 focos naranja/magenta/cian y público en silueta.
- **Pósters 2D:**
  - Ojo con el feed reflejado en la pupila.
  - Correa digital desde un teléfono gigante (magenta).
  - Balanza: el trofeo SUEÑOS sale volando y la tarjeta `00:15` la desploma (crema).
  - Máquina de excusas que imprime «No tengo tiempo.» y el ticket que arde (negro).
  - Puño con venas kintsugi.
  - SUDOR REAL / GOLPES REALES / RESULTADOS REALES (crema, magenta, naranja).
- **Cámara:** caminatas de perfil o 3/4, con la cámara de lado, nunca por detrás; temblor en cada golpe; dos planos detalle (ojo y puño).

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–2.6 s | Plano detalle del ojo con el feed en la pupila, zoom-out | Zumbido de pantallas |
| 2.6–13.62 s | Cuarto oscuro: hundido en el sofá entre pantallas; las tres pantallas gigantes; `[ ❚❚ EN PAUSA ]` | Zumbido, notificaciones |
| 13.62–15.5 s | Póster magenta: correa desde el teléfono, ¡TE ESTÁN DOMESTICANDO! | Whoosh, zap |
| 15.5–20.3 s | Teléfono monumental de 6" brillando en cian | Zumbido |
| 20.3–23.3 s | Póster crema: la balanza, SUEÑOS → `[00:15]` | Caída de la balanza |
| 23.3–26.5 s | La máquina imprime «No tengo tiempo.» con sello `[ EXCUSAS ]` | Impresora |
| 26.5–30.78 s | Negro: el ticket arde; ¡SÍ TIENES TIEMPO! | Fuego |
| 30.78–31.38 s | Silencio: el puño se cierra sobre el cable, venas naranjas | Silencio (−40 dB) |
| 31.38–35.75 s | Drop: estrella el teléfono (vidrio cian, chispas, temblor); corre y salta a través de la pantalla | Vidrio, marco roto |
| 35.75–38.2 s | Amanecer naranja: aterriza y camina de perfil | Pasos |
| 38.2–42.35 s | SUDOR REAL / GOLPES REALES / RESULTADOS REALES | Golpes |
| 42.35–47.4 s | Escenario con focos; brazos abiertos con aura kintsugi; `DEJA DE MIRAR` / `SÉ EL ESPECTÁCULO` | Golpe final (46.2 s) |

Mezcla: MP4 −12.5 LUFS integrados, pico real −0.8 dBFS; voz −14.0 LUFS. La voz queda 8.0 dB sobre la música en cada frase (música −23.2..−25.7 dB bajo la voz). Picos de los SFX clave: chispazo del puño 30.89 s (pegado al estallido del teléfono de 31.4 s), salto a través de la pantalla 35.65 s y golpe final 46.21 s.

```bash
cd s5_e02
npm install
python3 audio.py                      # voz -14 LUFS, música con silencio seco, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 1,7,11,14.5,17.5,22.6,25.5,28,31,31.6,35.4,37,38.8,40,41.5,46.8
node render.cjs                       # -> output/s5_e02_suelta_esa_pantalla_es.mp4
python3 qc.py                         # ffprobe + mezcla + SFX clave + output/preview_s5_e02_es.jpg
```

## 48. Temporada 5 · E03: ¡QUE TE DUELA, PERO NO TE RINDAS! — T5 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s5_e03/`)

- **Archivos:**
  - Vídeo: `output/s5_e03_que_te_duela_es.mp4` (46.2 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s5_e03_es.jpg`.
- **Voz:** `voces_t5/s5_e03_voz.mp3` (44.92 s) a −14 LUFS, con las respiraciones agitadas intactas y pico real ≤ −0.8 dBFS.
- **Música:** «33 - Turbo Killer» [T5 Punk], desde 19.60 s.
  - El intro contenido crece bajo la tormenta.
  - La entrada salvaje del tema (39.23 s del archivo) cae exacta en el drop de 19.63 s.
  - Bajo la voz −23.8..−29.3 dB; la voz queda siempre 8.2–9.1 dB por encima.
  - Pausas −15.6..−17 dB.
  - Silencio seco a −40 dB entre 19.00 y 19.58 s (plano detalle de los ojos ardiendo).
  - Último segundo −12 dB.
- **Paleta:** obsidiana `#09090B`, rojo sangre `#E51C23`, naranja forja `#FF6B00`, crema `#F6F1EA`, oro `#FFC300`, azul tormenta `#2855FF`.
- **Tipografía póster (estilo @liesyoutell2):**
  - Bloques de 1–4 palabras en mayúsculas ultra negras que golpean con micro-temblor; claves en rojo, azul o naranja.
  - Sello crema en serif itálica con «una excusa bonita».
  - Medidor `[ RESISTENCIA: 1% ]` rojo parpadeando que sube en la forja y estalla en `[ OVERDRIVE ]` dorado con el grito.
  - Insignia `[ SIN NEGOCIAR ]`.
  - El texto nunca tapa una cabeza y siempre queda dentro de la zona segura.
- **Decorados 3D:**
  - Pista industrial bajo tormenta azul: asfalto mojado con carriles y charcos, contenedores, valla de malla, farolas de sodio, bidones, tuberías y torre de focos.
  - Lluvia inclinada, salpicaduras y relámpagos.
  - Muro de acero de 91 placas remachadas con franja de peligro.
  - Cama gigante con la almohada boxeadora (guantes rojos, guiño a la referencia).
  - Forja con horno incandescente, yunque, cadenas, pilares con antorchas y suelo con canales de metal fundido.
  - Burbujas `[ PARA YA ]` `[ RÍNDETE ]` `[ NO PUEDES ]`… orbitando al héroe.
- **Pósters 2D:**
  - Flash crema ¡BIEN!.
  - Planos detalle de piernas con rayos, sien palpitando y manos en el asfalto.
  - Rojo ¡PERFECTO! con ondas.
  - Ojos ardiendo en naranja.
  - Diagonal naranja/negro con yunque y chispas.
  - Tarjeta FÁCIL = CUALQUIERA tachada en rojo y tarjeta negra CÓMODO = 0 VALOR partida en dos.
  - Crema/rojo ¡LEVÁNTATE!.
- **Física y cámara (reglas 7–9):**
  - Los que se rinden caminan de perfil con pisadas reales.
  - La carrera es de perfil con cámara lateral, y el puño toca el muro exactamente en el impacto (40.75 s).
  - Las placas del centro salen volando hacia el cielo de fuego (contraplano desde el otro lado, de frente 3/4) y caen en el suelo como escombros.
  - La cámara nunca queda detrás del muro; temblor en cada golpe.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–1.94 s | Tormenta: una rodilla en el asfalto mojado, jadeando; `[ RESISTENCIA: 1% ]` | Lluvia, trueno |
| 1.94–3.02 s | Flash crema ¡BIEN!, mirada feroz | Whoosh + golpe |
| 3.02–7.7 s | Planos detalle: piernas con rayos, sien palpitando, manos en el asfalto | Latidos |
| 7.7–9.62 s | Levanta la mirada; póster rojo ¡PERFECTO! con temblor brutal | Golpe |
| 9.62–19.0 s | Los demás dan media vuelta y caminan de perfil hacia la cama gigante; sello «una excusa bonita»; él se queda solo frente al muro | Lluvia, truenos, sello |
| 19.0–19.6 s | Silencio: sus ojos se encienden en naranja forja | Silencio (−40 dB) |
| 19.6–20.87 s | Drop: ¡QUE DUELA!, yunque y chispas | Yunque |
| 20.87–24.08 s | La forja: meteoros incandescentes lo golpean, las grietas kintsugi se encienden | Impactos |
| 24.08–29.28 s | FÁCIL = CUALQUIERA (tachado) → CÓMODO = 0 VALOR (partida) | Tachón, tarjeta rota |
| 29.28–37.49 s | Las burbujas de rendición lo rodean; se inclina y GRITA: onda dorada que las revienta; `[ OVERDRIVE ]` | Susurros, onda expansiva |
| 37.49–39.75 s | ¡LEVÁNTATE! (crema/rojo); se sacude polvo de oro | Remate, polvo |
| 39.75–41.73 s | Carrera de perfil, puñetazo: el muro se agrieta en rojo y revienta hacia el cielo de fuego | Muro de acero reventado |
| 41.73–46.2 s | De pie entre los escombros con aura dorada; `QUE DUELA TODO` / `MENOS RENDIRTE` | Golpe final (44.75 s) |

Mezcla: MP4 −11.7 LUFS integrados, pico real −0.8 dBFS; voz −14.0 LUFS. La voz queda 8.1–9.0 dB sobre la música en cada frase. Picos de los SFX clave: yunque del drop 19.63 s, muro reventado 40.82 s y golpe final 44.77 s.

```bash
cd s5_e03
npm install
python3 audio.py                      # voz -14 LUFS, música con silencio seco, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 1,2.5,9.2,11,17,19.3,20.2,22.3,28.6,36.3,41.3,45.5
node render.cjs                       # -> output/s5_e03_que_te_duela_es.mp4
python3 qc.py                         # ffprobe + mezcla + SFX clave + output/preview_s5_e03_es.jpg
```

## 49. Temporada 5 · E04: ¡EL TIEMPO TE ESTÁ PASANDO POR ENCIMA! — T5 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s5_e04/`)

- **Archivos:**
  - Vídeo: `output/s5_e04_tiempo_te_pasa_encima_es.mp4` (39.3 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s5_e04_es.jpg`.
- **Voz:** `voces_t5/s5_e04_voz.mp3` (38.06 s) a −14 LUFS, pico real ≤ −0.8 dBFS.
- **Música:** «34 - Future Club» [T5 Punk], desde 5.77 s.
  - El hueco propio del tema coincide con el silencio, y su entrada cae exacta en el drop de 23.68 s.
  - La voz queda siempre 8.2–9.7 dB por encima.
  - Pausas −15.7..−17.2 dB.
  - Silencio seco a −40 dB entre 22.90 y 23.62 s (la cara en silencio).
  - Último segundo −12 dB.
- **Paleta:** carbón `#090A0E`, amarillo `#FFE600`, rojo alarma `#FF1E27`, cobalto `#1E5BFF`, crema `#F4EFEA`.
- **Tipografía póster:**
  - Las 4 excusas en serif itálica sobre tarjetas de calendario crema.
  - Desde 5.2 s, mayúsculas ultra negras con claves en rojo, amarillo o cobalto.
  - Sello rojo gigante `[ ¡MENTIRA! ]` que rompe la crema.
  - Contador `[ 2024 ]` → `[ 2027 ]` e insignia `[ HOY ]`.
  - El texto nunca tapa una cabeza y siempre queda dentro de la zona segura.
- **Decorados 3D (interior de un reloj de arena monumental):**
  - Cristal cobalto de 16 facetas con costillas y aros de acero amarillo.
  - Suelo y dunas de arena gris; chorro de arena infinito desde el cuello del reloj.
  - Engranajes gigantes cobalto y amarillo girando.
  - Avalancha de 14 hojas de calendario (LUNES, MAÑANA, 2024, 2025, 2026) que caen revoloteando y lo entierran hasta las rodillas.
  - Faceta frontal hecha de 144 esquirlas triangulares, con grietas en telaraña amarilla y blanca.
  - Afuera, plataforma de 48 baldosas luminosas multicolor que se encienden en ola, columnas de color y horizonte rojo, amarillo y cobalto.
- **Pósters 2D:**
  - Crema con tarjetas que caen y un reloj rojo desbocado.
  - Amarillo/negro con despertador rojo gigante sonando.
  - Plano detalle: un grano de arena se evapora entre sus dedos.
  - Plano detalle en silencio de su cara decidida con venas kintsugi amarillas.
  - Rojo ¡EMPIEZA MAL! con un puñetazo torpe contra el cristal.
  - Tarjeta partida: `PLAN PERFECTO = 0` (gris, se agrieta) contra `PASO FEO HOY = x1000` (amarillo/cobalto).
- **Física y cámara (reglas 7–9):**
  - Carrera de perfil sobre una cinta de arena: los pies apoyados se deslizan con el suelo a la velocidad de la zancada, y la cámara es lateral.
  - La cámara se queda siempre dentro del reloj y nunca detrás del cristal.
  - El salto atraviesa el cristal de perfil (contraplano 3/4 desde fuera); las esquirlas y las chispas salen hacia la cámara con temblor y caen sobre la plataforma.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–5.15 s | Tarjetas de calendario con cada excusa; él las aparta con el dedo; reloj rojo girando | Tic-tac rápido, tarjetas |
| 5.15–5.95 s | Sello rojo ¡MENTIRA! con temblor; la crema se agrieta | Sello |
| 5.95–13.56 s | Dentro del reloj de arena: avalancha de hojas, la arena lo entierra hasta las rodillas; `[ 2024 ]` → `[ 2027 ]` | Avalancha de hojas |
| 13.56–15.31 s | Póster amarillo/negro: ¡EL RELOJ NO ESPERA A NADIE! | Alarma |
| 15.31–21.8 s | Corre de perfil contra la arena; los engranajes giran | Arena y engranajes |
| 21.8–22.9 s | Plano detalle: el grano se evapora entre sus dedos | Grano evaporado |
| 22.9–23.62 s | Silencio: su cara decidida, venas amarillas | Silencio (−40 dB) |
| 23.62–26.5 s | Frente al cristal; ¡EMPIEZA MAL!: primer puñetazo y grieta pequeña | Puñetazo al cristal |
| 26.5–29.18 s | ¡HAZLO TEMBLANDO!: puños temblorosos, el cristal se raja en telaraña | Grieta |
| 29.18–34.05 s | PASO FEO HOY = x1000 contra PLAN PERFECTO = 0 | — |
| 34.05–35.6 s | Salto de perfil a través del cristal: esquirlas y chispas hacia la cámara | Explosión de cristal |
| 35.6–39.3 s | Aterriza en la plataforma luminosa; `[ HOY ]`; `ROMPE EL CRISTAL` / `HOY MISMO` | Golpe final (38.2 s) |

**Mezcla (QC sobre el MP4):** voz −14.0 LUFS; música bajo la voz −24.0..−28.2 dB (la voz 8.3–9.1 dB por encima); mezcla −12.7 LUFS, pico real −2.2 dBFS (AAC «twoloop»: el codificador «fast» generaba picos de +0.9 dBFS).

```bash
cd s5_e04
npm install
python3 audio.py                      # voz -14 LUFS, música con silencio seco, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 2,5.4,7.5,12.6,14.2,17,22.3,23.2,25.7,28.6,32.2,38.7
node render.cjs                       # -> output/s5_e04_tiempo_te_pasa_encima_es.mp4
python3 qc.py                         # ffprobe + mezcla + SFX clave + output/preview_s5_e04_es.jpg
```


## 50. Temporada 5 · E05: ¡HAZ QUE SE TRAGUEN CADA DUDA! — T5 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s5_e05/`)

- **Archivos:**
  - Vídeo: `output/s5_e05_traguen_cada_duda_es.mp4` (43.8 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s5_e05_es.jpg`.
- **Voz:** `voces_t5/s5_e05_voz.mp3` (42.60 s) a −14 LUFS, pico real ≤ −0.8 dBFS.
- **Música:** «35 - Close Eyes (Instrumental)» [T5 Punk], en dos tramos empalmados.
  - **Tramo A** (archivo 7.93 s en adelante): el corte propio del tema coincide con el silencio seco, y su golpe salvaje cae exacto en el drop de 12.07 s.
  - **Tramo B** (desde 29.52 s del vídeo): la subida llena la pausa, y el segundo golpe cae exacto en el clímax de 30.23 s («¡Calla la boca!»).
  - La voz queda siempre 8.7–9.1 dB por encima.
  - Pausas −15.4..−17.4 dB.
  - Silencio seco a −40 dB entre 11.45 y 12.02 s.
  - Último segundo −12 dB.
- **Paleta:** negro escenario `#08070D`, violeta eléctrico `#8A2BE2`, lima ácido `#C8FF00`, rojo furia `#FF1F3D`, crema `#F4EFEA`, oro `#FFB703`.
- **Tipografía póster:**
  - Bloques de 2–4 palabras en mayúsculas ultra negras, con claves en lima, rojo o violeta.
  - Burlas en serif cursiva dentro de burbujas de comentario crema/gris con ícono rojo.
  - Medidor `[ COMBUSTIBLE: 100% ]` → `300%` → `[ OVERDRIVE · 1000% ]`.
  - Insignia `[ MODO ANIMAL ]`.
  - El texto nunca tapa una cabeza y siempre queda dentro de la zona segura.
- **Decorados 3D:**
  - **Sala underground:** pared de ladrillo con pintadas, tarima, columnas de amplis, truss con 7 focos y haces de luz violeta/lima/rojo que barren, humo y cables por el suelo.
  - **Burlas:** seis siluetas grises en semicírculo lo señalan riéndose.
  - **Caldera punk:** boca al rojo, aros violeta remachados, tuberías, manómetros y engranajes de colores que aceleran al máximo en el OVERDRIVE.
  - **El taller:** torre de 92 bloques luminosos (oro, violeta, lima, rojo) que crece nivel a nivel hasta un rascacielos.
- **Pósters 2D:**
  - Plano detalle de la media sonrisa rebelde con los ojos encendiéndose en lima.
  - Lima/negro con el bidón vertiendo fuego violeta/rojo.
  - Crema con la torre de comentarios tóxicos tachada con una X roja mientras él pasa de perfil hacia su taller.
  - Plano detalle `SHHH` con el dedo en los labios.
  - Negro/rojo/lima con él en la cima de su obra y aura kintsugi.
- **Física y cámara (reglas 7–9):**
  - La tarjeta «estás loco» va en su mano y sale en arco hasta la boca de la caldera.
  - La puerta gris se parte de una patada, y sus dos mitades vuelan girando al fuego.
  - Con la onda expansiva, las siluetas burlonas y las tarjetas de duda salen despedidas en parábola con gravedad.
  - Planos de perfil o 3/4, nunca desde atrás; temblor en cada golpe.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–9.26 s | Sala underground: él sostiene su idea luminosa; las siluetas lo señalan riéndose; burbujas «jajaja», «estás loco», «1 semana máximo» | Murmullo y risas |
| 9.26–12.07 s | Plano detalle: media sonrisa rebelde, ojos en lima ácido | Silencio seco (−40 dB) |
| 12.07–14.40 s | Drop: póster lima/negro, bidón que vierte fuego, ¡ÚSALO COMO GASOLINA! | Ignición |
| 14.40–23.65 s | Caldera: tira la tarjeta «estás loco» (flash crema), parte la puerta y la arroja; la máquina ruge en OVERDRIVE | Llamaradas, motor |
| 23.65–30.23 s | Torre de comentarios tóxicos; él pasa de perfil hacia su taller; X roja | X seca (28.0 s) |
| 30.23–31.40 s | Plano detalle SHHH, ojos lima | Shhh |
| 31.40–33.46 s | Trabaja como un animal: bloques luminosos; `[ MODO ANIMAL ]` | Bloques |
| 33.46–39.78 s | La obra crece hasta un rascacielos; la onda expansiva barre siluetas y dudas | Onda expansiva (36.5 s) |
| 39.78–43.8 s | En la cima con aura kintsugi; `CERO EXPLICACIONES` / `QUE SE TRAGUEN CADA DUDA` | Golpe final (42.6 s) |

**Mezcla (QC sobre el MP4):** voz −14.0 LUFS; música bajo la voz −24.6..−26.9 dB (la voz 8.4–9.2 dB por encima); mezcla −13.1 LUFS, pico real −1.9 dBFS; SFX clave en su sitio (ignición 12.14 s, onda 36.52 s, golpe final 42.61 s).

```bash
cd s5_e05
npm install
python3 audio.py                      # voz -14 LUFS, música empalmada con silencio seco, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 1,5,10.5,13,15,17.3,21.5,28.4,30.6,34.5,36.7,43.2
node render.cjs                       # -> output/s5_e05_traguen_cada_duda_es.mp4
python3 qc.py                         # ffprobe + mezcla + SFX clave + output/preview_s5_e05_es.jpg
```

## 51. Temporada 5 · E06: ¿«ESTUDIANDO»? ¡ESO ES COLOREAR, GENIO! — T5 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s5_e06/`)

- **Archivos:**
  - Vídeo: `output/s5_e06_eso_es_colorear_es.mp4` (65.3 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s5_e06_es.jpg`.
- **Voz:** `voces_t5/s5_e06_voz.mp3` (64.11 s) a −14 LUFS, pico real ≤ −0.8 dBFS.
- **Música:** «36 - Le Perv» [T5 Punk], en dos tramos empalmados (rejilla de 120 bpm intacta).
  - **Tramo A** (archivo 18.00 s en adelante): el synth-punk entra a tope desde el primer cuadro.
  - **Tramo B** (desde 38.92 s del vídeo): el final quieto del intro llena la pausa, y la entrada brutal del tema cae exacta en el drop de 40.00 s («Y no eres tonto»).
  - La voz queda siempre 8.2–9.0 dB por encima.
  - Pausas −15.9..−17.8 dB.
  - Silencio seco a −40 dB entre 23.80 y 25.00 s (tras «¡Ya!»).
  - Último segundo −12 dB.
- **Paleta:** carbón `#090A0E`, crema `#F5F0E8`, rojo `#EC1D16`, amarillo neón `#F9FF00`, turquesa `#00E5D1`, oro `#FFB703` (más rosa resaltador `#FF3EA5`).
- **Tipografía póster:**
  - Bloques de 2–4 palabras en mayúsculas ultra negras, con claves en rojo, amarillo o turquesa.
  - Sobre crema, las claves amarillas se marcan con una franja de resaltador.
  - Burlas en serif cursiva entre comillas: «estudiando», «Picasso», «genio».
  - Insignias `[ 3 HORAS = 0 ]`, `[ 3 HORAS SENTADO ]`, `[ EXAMEN ]` y `[ 25:00 · SIN CELULAR ]`.
  - Los subtítulos van arriba o abajo, nunca sobre las tarjetas centrales, la cabeza o las piernas (regla 12b).
- **Decorados 3D (cuarto de estudio nocturno):**
  - Ventana con la ciudad de noche, estante de libros, pósters `FOCUS` y `LUNES · EXAMEN`, reloj de pared a las 3 y alfombra.
  - Escritorio con flexo turquesa, latas, tazas y papeles.
  - Versión «aesthetic»: aro de luz turquesa, tarjeta de playlist lo-fi, apuntes de cinco colores, plantita y tira LED rosa/turquesa.
  - Puerta lateral al pasillo iluminado, con el cartel `NO MOLESTAR`.
  - Escritorio limpio: temporizador circular 25:00 que corre y una hoja que se llena con lo que recuerda.
- **Pósters 2D:**
  - Reloj crema/rojo girando a lo loco (`03:00 AM`).
  - Cortes secos LIBRO (crema) / CELULAR (negro, pantalla turquesa) en cada palabra, y la X negra sobre rojo de ¡ESO NO ES ESTUDIAR!.
  - `CAPÍTULO 4`: el resaltador cubre toda la página, que acaba enmarcada como «Picasso», y saltan los bloques [C][O][L][O][R][E][A][R].
  - Plano detalle de los ojos cerrados con el anillo rojo de cuenta atrás 3·2·1.
  - Crema vacía con «…» durante el silencio, y la cabeza vacía con ojos en blanco y hojas en blanco que se van.
  - LEER ≠ APRENDER (ojo sobre el libro contra cerebro encendido) y la tarjeta `PREGUNTA 1 · ¿Qué sabes?`.
  - El cerebro con engranajes que se encienden en el drop, notas musicales que cruzan, aceleran en «funciona» y se apagan con «zzz» en «nunca lo obligas».
  - El mismo cerebro en llamas sobre rojo: ¡PONLO A TRABAJAR!.
  - La hoja de lo que recuerda, con los huecos marcados en rojo y `ESTUDIA ESTO`.
  - Cierre negro/rojo: sentado de verdad, libro abierto, temporizador corriendo y el celular saliendo del cuadro.
- **Física y cámara (reglas 7–9):**
  - El celular va en su mano; el resaltador se levanta y se estampa contra la mesa con chispas amarillas.
  - El examen cae girando y barre el escritorio bonito: aro, playlist, apuntes, plantita y celular salen en parábola con gravedad.
  - Camina de perfil hacia la puerta, lanza el celular al pasillo y la puerta se cierra de golpe.
  - Al estar sentado, su plano se adelanta para que el escritorio no lo atraviese.
  - Planos de perfil o 3/4, nunca desde atrás; temblor en cada golpe.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–3.5 s | Póster crema: reloj rojo girando a lo loco, `03:00 AM` | Reloj acelerado |
| 3.5–6.6 s | Cuarto nocturno: encorvado con el celular, libro abierto que ni mira; `[ 3 HORAS = 0 ]` | Sello, golpe en «fraude» |
| 6.6–12.95 s | LIBRO / CELULAR corte a corte; X negra sobre rojo | Golpes secos en cada palabra |
| 12.95–18.84 s | Página subrayada entera, enmarcada «Picasso»; bloques COLOREAR | Resaltador frenético, pops de letras |
| 18.84–20.5 s | Levanta el marcador y lo estampa contra la mesa (flash amarillo) | Golpe del marcador |
| 20.5–23.8 s | Plano detalle: ojos cerrados, anillo rojo 3·2·1 | Tic-tac rápido |
| 23.8–25.0 s | Crema vacía, «…» | Silencio seco (−40 dB) |
| 25.0–29.73 s | Cabeza vacía y hojas en blanco; LEER ≠ APRENDER | Hojas |
| 29.73–37.95 s | Escritorio «aesthetic»; el examen cae y lo barre todo | Caída del examen (33.0 s) |
| 37.95–40.0 s | `PREGUNTA 1 · ¿Qué sabes?` | — |
| 40.0–49.85 s | Drop: cerebro con engranajes; se apaga; en llamas ¡PONLO A TRABAJAR! | Engranajes, llamarada |
| 49.85–51.0 s | Lanza el celular al pasillo; la puerta se cierra | Puerta (50.5 s) |
| 51.0–54.78 s | Escritorio limpio: 25:00, cierra el libro y escribe | Temporizador, lápiz |
| 54.78–57.4 s | La hoja de lo que recuerda, huecos en rojo, `ESTUDIA ESTO` | — |
| 57.4–65.3 s | Sentado de verdad; `LIBRO ABIERTO` / `CELULAR AFUERA · ¡YA!` | Golpe final (64.25 s) |

**Mezcla (QC sobre el MP4):** voz −14.0 LUFS; música bajo la voz −24.9..−26.7 dB (la voz 8.2–9.0 dB por encima); mezcla −13.2 LUFS, pico real −2.9 dBFS (limitador con sobremuestreo 4x para que el AAC no rebase); SFX clave en su sitio (marcador 19.33 s, examen 33.01 s, golpe final 64.27 s).

```bash
cd s5_e06
npm install
python3 audio.py                      # voz -14 LUFS, música empalmada con silencio seco, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 1.5,4.6,9.4,15.5,19.6,22.6,26,31,33.4,44.5,50.3,62
node render.cjs                       # -> output/s5_e06_eso_es_colorear_es.mp4
python3 qc.py                         # ffprobe + mezcla + SFX clave + output/preview_s5_e06_es.jpg
```

## 52. Temporada 5 · E07: ¿«TALENTO»? ¡EL HAMBRE APLASTA AL TALENTO! — T5 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s5_e07/`)

- **Archivos:**
  - Vídeo: `output/s5_e07_hambre_aplasta_talento_es.mp4` (68.6 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s5_e07_es.jpg`.
- **Voz:** `voces_t5/s5_e07_voz.mp3` (67.46 s) a −14 LUFS, pico real ≤ −0.8 dBFS.
- **Música:** «37 - V Theme» [T5 Punk], en dos tramos empalmados.
  - **Tramo A** (archivo 8.98 s en adelante): el golpe industrial cae en el primer cuadro.
  - **Tramo B** (desde 47.9 s del vídeo): el mismo golpe vuelve a caer exacto en el drop de 48.74 s («Lo que te falta…»).
  - La voz queda siempre 8.1–9.4 dB por encima; pausas −16.0..−17.3 dB; último segundo −12 dB.
  - Silencio seco entre 48.00 y 48.70 s.
- **Paleta:** carbón `#09090C`, rojo sangre `#E51C23`, crema `#F5F0E8`, naranja brasa `#FF6B00`, azul acero `#2B6CFF`, oro `#FFC300`.
- **Tipografía póster:**
  - Bloques de 2–4 palabras en mayúsculas ultra negras, con claves en rojo o naranja.
  - Burlas en serif cursiva entre comillas: «talento», «dotada», «natural».
  - Insignias `[ APLAUSOS: 0 ]` y `[ NADIE TE ELIGIÓ ]`.
  - Los subtítulos van arriba o abajo, nunca sobre la cabeza, las piernas, el contador, el marcador ni las tarjetas `1 vs 1,000` (regla 12b).
- **Decorados 3D (estadio nocturno):**
  - Pista de tartán con calles, césped oscuro y vallas publicitarias (`1,000 HORAS`, `SIN EXCUSAS`, `DÍA 1`, `ENTRENA`).
  - Gradas de asientos azules vacías, cinco torres de focos y marcador LED.
  - La corona dorada de «talento» en la pista, bajo un cañón de luz roja.
  - Cierre: el bloque dorado `1,000 HORAS` con las letras grises rotas de TALENTO tiradas a sus pies.
- **Pósters 2D:**
  - El bebé stickman con coronita que llora, intenta pararse y se cae de cara.
  - Papel tapiz rojo `NADIE NACE BUENO` mientras él ruge en tinta negra.
  - Fiesta roja que se pierde contra el gimnasio crema: él solo, bajo la lámpara, levantando la barra.
  - La etiqueta `$???` que arde; plano detalle de los ojos en llamas (¡HAMBRE!).
  - La bota naranja que aplasta la corona gris (¡AL TALENTO!).
  - Velocímetro al rojo con `INTENTO 1·2·3` que cae en el tercer intento.
  - Gráfica punteada hacia la bandera `LO QUE QUIERES` con `TÚ PARASTE AQUÍ`.
  - Silencio gris; en el drop, el stickman que se levanta y las casillas de ENTRENAMIENTO que se llenan letra a letra.
  - Cuadrícula de 100 días con `DÍA N`, y la tarjeta gris `ELLOS: TALENTO 1` aplastada por `TÚ: HORAS 1,000`.
- **Física y cámara (reglas 7–9):**
  - Camina de perfil hacia la corona, carga la pierna y la patea: las piezas salen en parábola con gravedad y rebotan.
  - Corre de perfil por la pista con el contador de horas encima; jadea con las manos en las rodillas bajo el foco.
  - La carrera: el corredor gris con corona sale con ventaja y él lo alcanza y lo pasa con estela de fuego (marcador 1-0 → 10-0).
  - Planos de perfil o 3/4 que siguen al corredor, nunca desde atrás; temblor en cada golpe.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–5.0 s | Estadio nocturno en rojo: patea la corona de «talento» | Golpe industrial, patada (1.25 s) |
| 5.0–10.45 s | Póster: el bebé con corona llora y se cae de cara | Llanto |
| 10.45–12.3 s | Papel tapiz rojo NADIE NACE BUENO | Golpe |
| 12.3–16.62 s | Corre por la pista; contador 523 → 1,000 HORAS | Contador, zancadas |
| 16.62–19.85 s | Fiesta roja / gimnasio crema vacío | Eco del gimnasio |
| 19.85–22.06 s | Jadea bajo el foco del estadio; `[ APLAUSOS: 0 ]` | Un aplauso solo |
| 22.06–27.3 s | La etiqueta `$???` arde; los ojos en llamas, ¡HAMBRE! | Etiqueta ardiendo |
| 27.3–35.0 s | La carrera: lo alcanza y lo pasa con fuego; 1-0 → 10-0; `[ NADIE TE ELIGIÓ ]` | Zancadas, adelanta |
| 35.0–37.5 s | La bota aplasta la corona: ¡AL TALENTO! | Aplasta (35.56 s) |
| 37.5–41.45 s | Velocímetro, INTENTO 1·2·3 tachado | Velocímetro |
| 41.45–48.0 s | Gráfica: TÚ PARASTE AQUÍ → LO QUE QUIERES | — |
| 48.0–48.74 s | Silencio gris | Silencio seco |
| 48.74–52.5 s | Drop: se levanta; ENTRENAMIENTO letra a letra | Drop industrial, letras |
| 52.5–57.9 s | Cuadrícula de 100 días, DÍA N | Casillas |
| 57.9–62.4 s | ELLOS 1 vs TÚ 1,000 | «Mil» aplasta (61.3 s) |
| 62.4–68.6 s | Sobre el bloque dorado 1,000 HORAS; `DÍA 1 EMPIEZA HOY` / `SAL A SUPERARLOS` | Golpe final (67.5 s) |

**Mezcla (QC sobre el MP4):** voz −14.0 LUFS; música bajo la voz −24.3..−27.1 dB (la voz 8.1–9.4 dB por encima); mezcla −13.4 LUFS, pico real −2.8 dBFS; SFX clave en su sitio (patada 1.29 s, drop 48.75 s, golpe final 67.52 s). Vídeo a ≤ 10.5 Mb/s (79.7 MB).

```bash
cd s5_e07
npm install
python3 audio.py                      # voz -14 LUFS, música empalmada con silencio seco, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 1.6,6.5,11.2,14.0,17.5,21.0,26.3,31.5,36.0,45.0,55.0,66.5
node render.cjs                       # -> output/s5_e07_hambre_aplasta_talento_es.mp4
python3 qc.py                         # ffprobe + mezcla + SFX clave + output/preview_s5_e07_es.jpg
```


## 53. Temporada 5 · E08: ¿«SIN MOTIVACIÓN»? ¡ERES ADICTO A VER VIDEOS! — T5 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s5_e08/`)

- **Archivos:**
  - Vídeo: `output/s5_e08_sin_motivacion_videos_es.mp4` (64.7 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s5_e08_es.jpg`.
- **Voz:** `voces_t5/s5_e08_voz.mp3` (63.50 s) a −14 LUFS, pico real ≤ −0.8 dBFS.
- **Música:** «38 - Andromeda» [T5 Punk], en dos tramos empalmados.
  - **Tramo A** (archivo 15.03 s en adelante): la batería del rock-synth entra a tope en el primer cuadro.
  - **Tramo B** (desde 27.80 s del vídeo): tras el silencio seco de 27.90–28.50 s, el puente quieto del tema suena bajo «Exacto.», y la entrada brutal cae exacta en el drop de 29.89 s.
  - La voz queda siempre 7.8–9.1 dB por encima de la música; pausas −17.2..−15.8 dB; silencio seco a −40 dB; último segundo −12.2 dB.
- **Paleta:** negro profundo `#08080E`, fucsia eléctrico `#FF007F`, amarillo ácido `#F5FF00`, cian neón `#00E5FF`, crema `#F4EFEA`, oro kintsugi `#FFB703`.
- **Tipografía póster:**
  - Bloques de 2–4 palabras en mayúsculas ultra negras, con claves en fucsia, amarillo o cian.
  - Burlas en serif cursiva entre comillas: «genio», «mañana la rompo», «te iban a cambiar la vida».
  - Marcadores `[ HECHO: 0 ]`, `[ GANAS: 0 ]` y `[ 147 = 0 ]`.
  - Los subtítulos van arriba o abajo, nunca sobre la cabeza, las piernas, el temporizador, la balanza ni el título final (regla 12b).
- **Decorados 3D:**
  - **Cuarto a las 02:00:** cama con manta revuelta, tira LED fucsia, luz cian bajo la cama, reloj digital `02:00` en la pared, ventana con la ciudad de noche, pósters irónicos `DREAM BIG` / `NO PAIN NO GAIN`, mesita con lámpara cian y latas, estantería, escritorio con el portátil en `MOTIVACIÓN ▶`, colchoneta y mancuernas sin usar.
  - **Cuesta al amanecer bajo la lluvia (05:30):** carretera mojada en subida, guardarraíl, farolas frías, reloj de parada `05:30`, árboles oscuros, la ciudad dormida abajo, niebla y lluvia inclinada.
  - **Cierre:** la misma cresta con el sol saliendo en oro.
- **Pósters 2D:**
  - Calendario crema con todos los días pasados sellados `SIN GANAS`; él se encoge de hombros.
  - ¡CERO HECHO! en fucsia, con papel tapiz `0 HECHO` y la cubeta de palomitas de `ENTRETENIMIENTO`.
  - Balanza de «Guardados»: los videos caen al platillo, el contador vuela 20 → 50 → 147 y `APLICADOS: 0` no pesa nada.
  - `EXACTO.`: negro seco, la mirada fija.
  - Monitor amarillo ácido: el pulso sube a `SUBIDÓN` y se aplana en `0 PASOS`, mientras él corre en una caminadora sin moverse.
  - 3 · 2 · 1 a pantalla completa en fucsia, cian y amarillo ácido.
- **Física y cámara (reglas 7–9):**
  - Sentado al borde de la cama (plano adelantado, sin atravesar el colchón), con el celular en la mano; cada «siguiente» es un swipe que saca un holograma y lanza el anterior.
  - Cuesta arriba de perfil contra el viento: cada pisada enciende una grieta kintsugi oro/fucsia en el asfalto, con chispas.
  - Suelta el celular, que cae boca abajo, y arranca sentadillas torpes (HORRIBLE); desde los 52 s se vuelven limpias y se enciende en oro (ACCIÓN → GANAS).
  - ¡MUÉVETE!: sale disparado de perfil por la cresta hacia el sol.
  - Planos de perfil o 3/4, nunca desde atrás; temblor en cada golpe.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–5.1 s | Calendario `SIN GANAS`; se encoge de hombros | Sellos |
| 5.1–13.22 s | Cuarto 02:00: en la cama con el celular, hologramas en cada swipe, `[ HECHO: 0 ]` | Swipes (6.7–12.1 s) |
| 13.22–18.5 s | ¡CERO HECHO! fucsia, palomitas de ENTRETENIMIENTO | Golpe (13.27 s) |
| 18.5–28.45 s | Balanza de Guardados 20 → 50 → 147; `APLICADOS: 0` | Notificaciones, chicharra |
| 28.45–29.89 s | `EXACTO.` | Silencio seco (27.90–28.50 s) |
| 29.89–36.45 s | Drop: monitor SUBIDÓN → 0 PASOS, caminadora | Drop, pitidos y línea plana |
| 36.45–45.72 s | Cuesta bajo la lluvia, 05:30, grietas kintsugi; `[ GANAS: 0 ]` | Lluvia, pisadas, golpe en «ganan» |
| 45.72–57.72 s | Temporizador 05:00; suelta el celular; sentadillas HORRIBLE → ACCIÓN → GANAS | Campanilla, sentadillas, destello dorado |
| 57.72–59.62 s | 3 · 2 · 1 a pantalla completa | Tres golpes secos |
| 59.62–64.7 s | Carrera hacia el sol; `REGLA DE 5 MINUTOS` / `¡MUÉVETE HOY!` | Explosión (59.65 s), golpe final (63.45 s) |

**Mezcla (QC sobre el MP4):** −12.7 LUFS integrados, pico −2.3 dBFS, voz (stem) −14.0 LUFS; música bajo la voz −27.9..−24.6 dB; SFX clave en 13.35 / 29.91 / 59.73 / 63.47 s (eventos 13.27 / 29.89 / 59.65 / 63.45). Tamaño 86.7 MB.

```bash
cd s5_e08
npm install
python3 audio.py                      # voz -14 LUFS, música empalmada con silencio seco, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 1.5,9.5,14,21,25.5,28.9,33,37.5,43,50.5,57,62
node render.cjs                       # -> output/s5_e08_sin_motivacion_videos_es.mp4
python3 qc.py                         # ffprobe + mezcla + SFX clave + output/preview_s5_e08_es.jpg
```

## 54. Temporada 5 · E09: ¿«ESTOY PLANEANDO»? ¡ESTÁS JUGANDO A LA OFICINA! — T5 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s5_e09/`)

- **Archivos:**
  - Vídeo: `output/s5_e09_jugando_a_la_oficina_es.mp4` (68.9 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s5_e09_es.jpg`.
- **Voz:** `voces_t5/s5_e09_voz.mp3` (67.73 s) a −14 LUFS, pico real ≤ −0.8 dBFS.
- **Música:** «39 - Roller Mobster» [T5 Punk], un solo tramo desde el segundo 14.79 del archivo.
  - El synthwave agresivo entra a tope en el primer cuadro.
  - Silencio seco de 30.25 a 30.98 s: la pared de papel se agrieta en naranja.
  - La entrada brutal del tema (45.80 s del archivo) cae exacta en el drop de ¡DESPIERTA! (31.01 s).
  - La voz queda siempre 7.8–9.5 dB por encima de la música; pausas −17.4..−15.6 dB; silencio seco a −40 dB; último segundo −12.0 dB.
- **Paleta:** carbón `#08090E`, azul cobalto eléctrico `#1B5CFF`, naranja peligro `#FF5500`, lima neón `#B8FF00`, crema `#F4EFEA`, oro kintsugi `#FFC300`.
- **Tipografía póster:**
  - Bloques de 2–4 palabras en mayúsculas ultra negras, con claves en naranja, lima o cobalto.
  - Burlas en serif cursiva entre comillas: «planeando», «maestro», «genio», «estoy investigando».
  - Marcadores `[ BORRADORES: 0 ]`, `[ MIEDO AL RIDÍCULO ]` y `[ JUGANDO A LA OFICINA ]`.
  - Contadores: `#1 → #10 PUBLICADO` y `+2 AÑOS DE VENTAJA`, `INTENTO #1 → #100`, `TUTORIALES ABIERTOS: 10 → 0`, reloj `48:00:00`, `VERSIÓN 1 · FEA` y `ROUND 1`.
  - Los subtítulos van arriba o abajo, nunca sobre la cabeza, los contadores ni el título final (regla 12b).
- **Decorados 3D:**
  - **Oficina cobalto:**
    - Pizarra gigante `PLAN MAESTRO v14`, con flechas y post-its, y calendario `6 MESES`.
    - Ventana a la ciudad, fluorescentes y estantería de carpetas de colores.
    - Escritorio con la hoja en blanco, el portátil en un tutorial y libretas nuevas sin abrir; silla y planta.
    - La pared de papel crema «Estoy investigando...», donde se esconde.
  - **Pista industrial:** hormigón, líneas lima con marcas de metros, vigas de acero, lámparas de sodio, contenedores y el cartel `PUBLICA · FALLA · REPITE`.
  - **Escalera monumental:**
    - El peldaño #1 es tosco, chueco y humeante.
    - Los demás pasan del gris al oro: `#10`, `#50`, `#100`.
    - Columnas con focos.
  - **Ring de boxeo:** lona `48 H · VERSIÓN 1`, cuerdas cobalto/naranja/lima, tres reflectores de color, público en sombra y humo.
- **Pósters 2D:**
  - La pila: TUTORIAL, LIBRETA y CALENDARIO caen uno tras otro mientras él la señala orgulloso.
  - Fondo cobalto: escritorio de juguete, corbata de papel, la torre de bloques `IMPERIO` que se tambalea, el sello `[ JUGANDO A LA OFICINA ]` y la corona de papel con «genio».
  - La biblioteca holográfica de todo el conocimiento (`INFO: 100%`) se encoge hasta caber en el celular.
  - ¡DESPIERTA! en naranja, con el despertador gigante que salta.
  - Tres «A» casi iguales bajo la lupa (`v1`, `v2`, `v37`) y `PUBLICADOS: 0`.
  - El bloque lima tosco `FEO PUBLICADO = REAL` aplasta en pedazos al bloque gris `PERFECTO EN TU CABEZA = 0`; él sube encima.
- **Física y cámara (reglas 7–9):**
  - Detrás de la pared de papel solo asoman sus ojos, sin atravesarla.
  - El novato lima corre de perfil por la pista, tropieza dos veces, se levanta y sigue.
  - El héroe pisa firme el peldaño #1 (humo y chispas naranjas) y sube de perfil: cada peldaño se enciende y las venas kintsugi crecen.
  - Las diez ventanas de tutoriales giran a su alrededor, siempre delante de él, y se cierran una a una a manotazos.
  - En el ring: primer plano de la guardia, la campana, el golpe con «subido» y los brazos en alto.
  - Planos de perfil o 3/4, nunca desde atrás; temblor en cada golpe.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–6.3 s | Oficina: pizarra `PLAN MAESTRO v14`, `[ BORRADORES: 0 ]` | Sello (4.60 s) |
| 6.3–13.7 s | La pila de TUTORIAL / LIBRETA / CALENDARIO | Cortes secos en cada objeto |
| 13.7–18.45 s | Escritorio de juguete, torre `IMPERIO`, `[ JUGANDO A LA OFICINA ]` | Sello (16.52 s) |
| 18.45–22.9 s | Biblioteca holográfica → celular, `INFO: 100%` | Barrido |
| 22.9–31.01 s | Escondido tras «Estoy investigando...»; `[ MIEDO AL RIDÍCULO ]`; la grieta naranja | Hojas, silencio seco (30.25–30.98 s), grieta |
| 31.01–32.35 s | ¡DESPIERTA! naranja con el despertador | Drop, alarma |
| 32.35–38.0 s | El novato en la pista: `#1 → #10 PUBLICADO`, tropiezos, `+2 AÑOS DE VENTAJA` | Zancadas y tropiezos |
| 38.0–40.95 s | Tres «A» bajo la lupa, `PUBLICADOS: 0` | Clics de tipografía |
| 40.95–44.35 s | FEO PUBLICADO aplasta a PERFECTO EN TU CABEZA | Bloque (42.14 s) |
| 44.35–53.35 s | Escalera: peldaño #1 humeante → `INTENTO #100` en oro | Pasos en cada peldaño |
| 53.35–59.6 s | Las diez ventanas se cierran; `48:00:00`, `VERSIÓN 1 · FEA` | Ventanas, temporizador |
| 59.6–62.4 s | Ring: primer plano de la guardia, `ROUND 1` | Campana (61.0 s) |
| 62.4–68.9 s | El golpe y los brazos en alto; `48 HORAS · VERSIÓN 1` / `¡SUBE AL RING HOY!` | Golpe (63.76 s), golpe final (67.95 s) |

**Mezcla (QC sobre el MP4):** −13.2 LUFS integrados, pico −3.0 dBFS, voz (stem) −14.0 LUFS; música bajo la voz −27.7..−23.8 dB; SFX clave en 31.09 / 42.15 / 61.34 / 67.97 s (eventos 31.01 / 42.14 / 61.0 / 67.95). Tamaño 91.2 MB.

```bash
cd s5_e09
npm install
python3 audio.py                      # voz -14 LUFS, música con silencio seco, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 2,9,16,20.5,26,30.6,34.5,39.5,42.6,49,56,61.2,64.5
node render.cjs                       # -> output/s5_e09_jugando_a_la_oficina_es.mp4
python3 qc.py                         # ffprobe + mezcla + SFX clave + output/preview_s5_e09_es.jpg
```

## 55. Temporada 5 · E10: ¿«NO TENGO TIEMPO»? ¡ABRE TIEMPO EN PANTALLA! — GRAN FINAL T5 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s5_e10/`)

- **Archivos:**
  - Vídeo: `output/s5_e10_tiempo_en_pantalla_es.mp4` (67.4 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s5_e10_es.jpg`.
- **Voz:** `voces_t5/s5_e10_voz.mp3` (66.09 s) a −14 LUFS, pico real ≤ −0.8 dBFS.
- **Música:** «40 - Humans Are Such Easy Prey - Perturbator» [T5 Punk], en dos tramos.
  - Tensión cyberpunk desde el primer cuadro (desde el segundo 32.03 del archivo).
  - Silencio seco de 11.98 a 12.60 s: la pantalla de Tiempo en Pantalla se queda cargando `?:??`.
  - La entrada brutal del tema (44.66 s del archivo) cae exacta en el golpe nuclear `4 HRS / DÍA` (12.63 s).
  - Segundo tramo desde el segundo 1.99 del archivo a partir de 42.2 s: la elevación heroica vuelve a entrar en 42.67 s, con «una hora sagrada».
  - La voz queda siempre 7.8–9.0 dB por encima de la música; pausas −16.3..−15.8 dB; silencio seco a −40 dB; último segundo −11.9 dB.
- **Paleta:** negro total `#07070B`, rojo alarma `#FF1E27`, amarillo eléctrico `#FFE600`, violeta neón `#9D4EDD`, papel crema `#F5F0E8` y oro kintsugi `#FFB703`.
- **Tipografía póster:**
  - Bloques de 2–4 palabras en mayúsculas ultra negras, con claves en rojo, amarillo o violeta.
  - Burlas en serif cursiva entre comillas: «No tengo tiempo...», «ocupadísimo» (tachado en rojo), «no encuentras».
  - Marcadores `[ ¡POBRECITO! ]`, `[ RESPETO: 0 ]` y `[ PRUEBA EN VIVO ]`.
  - Contadores: `4 HRS / DÍA → 1,460 HRS / AÑO → 60 DÍAS ENTEROS`, la lista de la hora sagrada (`01:00 · HORA SAGRADA`, `✓ SIN CELULAR`, `✓ SIN RUIDO`, `✓ SIN NEGOCIAR`) y `n / 365 HORAS`.
  - Título final: `1 HORA SAGRADA AL DÍA` / `CIERRA ESTA APP · CONSTRUYE`, en amarillo sobre barra roja.
  - Los subtítulos van arriba o abajo, nunca sobre la cabeza, los contadores ni el título final (regla 12b).
- **Decorados 3D:**
  - **Departamento de noche:** ventana a la ciudad, neón, sofá, televisor encendido y el reloj `23:47`.
  - **Celular 3D en primer plano:** la interfaz cambia en vivo (inicio → Ajustes → TIEMPO EN PANTALLA cargando → feed → la app se cierra en `HORA SAGRADA 1:00:00`). Un dedo 2D toca la pantalla sin taparla.
  - **Vacío del algoritmo:**
    - Suelo de rejilla, plataforma con anillo y el ojo gigante con iris pulsante, cables y columnas de datos.
    - 60 hojas de calendario que vuelan en llamas.
    - Tres pantallas enormes (series, chismes, peleas) y el cofre `[ 00:00 — TU FUTURO ]`.
  - **Campo de la hora sagrada:**
    - Reloj monumental `01:00`, escritorio con `PLAN · DÍA 1`, taburete y la caja negra `MODO AVIÓN` con candado y resplandor rojo.
    - 365 bloques que levantan tres monumentos: FÍSICO (115), NEGOCIO (126) y HABILIDAD (124).
    - Farolas y montañas al fondo.
  - **Azotea al amanecer:** barandilla, tanque, antena, 70 torres con ventanas encendidas y el disco del sol.
- **Pósters 2D:**
  - Crema: los cuatro sellos `TRABAJO`, `CANSANCIO`, `TRÁFICO` y `EL UNIVERSO` caen sobre él, teatralmente dramático.
  - Rojo nuclear: cinta de peligro, barras y `4 HRS / DÍA`.
  - Amarillo: las pantallas estallan en vidrios y él queda en pose de victoria entre las grietas.
- **Física y cámara (reglas 7–9):**
  - El celular queda delante del actor; la mano que toca nunca atraviesa la pantalla.
  - Hipnotizado frente al ojo y las pantallas, sin cruzar la plataforma.
  - Sentado de verdad en el taburete, con los brazos sobre el escritorio.
  - Camina de perfil entre los monumentos mientras los bloques suben uno a uno.
  - Planos de perfil o 3/4, nunca desde atrás; temblor en cada golpe.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–6.6 s | Póster crema: cuatro sellos, «No tengo tiempo...», `[ ¡POBRECITO! ]` | Sellos (2.92 / 3.6 / 4.24 / 4.88 s) |
| 6.6–12.63 s | Departamento: `[ PRUEBA EN VIVO ]`, saca el celular → Ajustes → Tiempo en Pantalla cargando | Toques, alarma, silencio seco (11.98–12.60 s) |
| 12.63–14.58 s | Póster rojo nuclear `4 HRS / DÍA` | Drop, contador |
| 14.58–25.1 s | El ojo del algoritmo: `1,460 HRS / AÑO → 60 DÍAS ENTEROS`, 60 hojas en llamas, «ocupadísimo» tachado | Hojas en fuego, algoritmo, tachón (23.39 s) |
| 25.1–39.76 s | Las tres pantallas y el cofre `[ 00:00 — TU FUTURO ]`; `[ RESPETO: 0 ]` | Mentirte, pantallas, latido |
| 39.76–42.66 s | Póster amarillo: los vidrios estallan, pose de victoria | Cristales (39.96 s) |
| 42.66–48.3 s | Reloj `01:00`, caja `MODO AVIÓN`, lista `✓ SIN CELULAR / RUIDO / NEGOCIAR` | Reloj, candado |
| 48.3–55.45 s | 365 bloques: FÍSICO / NEGOCIO / HABILIDAD, `n / 365 HORAS` | Bloques (48.75 s, 16 golpes) |
| 55.45–62.2 s | El feed se cierra: `HORA SAGRADA 1:00:00` | App cerrada (59.94 s) |
| 62.2–67.4 s | Azotea al amanecer; `1 HORA SAGRADA AL DÍA` / `CIERRA ESTA APP · CONSTRUYE` | Golpe final (66.2 s) |

**Mezcla (QC sobre el MP4):** −13.6 LUFS integrados, pico −3.1 dBFS, voz (stem) −14.0 LUFS; música bajo la voz −28.4..−23.9 dB; SFX clave en 12.64 / 40.03 / 59.97 / 66.22 s (eventos 12.63 / 39.96 / 59.94 / 66.2). Tamaño 86.0 MB.

```bash
cd s5_e10
npm install
python3 audio.py                      # voz -14 LUFS, música con silencio seco, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 3.5,9.3,13.2,18,23.8,28.5,32.5,36.6,40.5,45,52.2,60.1,64.5
node render.cjs                       # -> output/s5_e10_tiempo_en_pantalla_es.mp4
python3 qc.py                         # ffprobe + mezcla + SFX clave + output/preview_s5_e10_es.jpg
```

## 56. Temporada 6 · E01: ¿«INSOMNIO»? ¡AUTOSABOTAJE A LAS 2 AM! — T6 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s6_e01/`)

- **Archivos:**
  - Vídeo: `output/s6_e01_autosabotaje_2am_es.mp4` (70.7 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s6_e01_es.jpg`.
- **Voz:** `voces_t6/s6_e01_voz.mp3` a −14 LUFS, pico real ≤ −0.8 dBFS.
- **Música:** «41 - Hydrogen - MOON» [T6 Punk], en dos tramos.
  - Pulso nocturno hipnótico desde el primer cuadro; la entrada del tema (15.29 s del archivo) cae en 7.80 s, con los relojes en staccato.
  - Silencio seco de 26.55 a 27.10 s, justo antes de «Exacto.».
  - Segundo tramo desde 39.75 s: la entrada vuelve a caer como DROP en 43.88 s, sobre «un cerebro sin dormir».
  - La voz queda siempre 8.3–10.0 dB por encima de la música; pausas −17/−16 dB; silencio seco a −40 dB; último segundo −12.7 dB.
- **Paleta:** negro medianoche `#07070D`, violeta eléctrico `#9D4EDD`, rojo alarma `#FF1E27`, cian pantalla `#00E5FF`, papel crema `#F5F0E8` y oro kintsugi `#FFB703`.
- **Tipografía póster:**
  - Bloques de 2–4 palabras en mayúsculas ultra negras, con claves en rojo, amarillo o cian.
  - Sello `«¿INSOMNIO?»` en serif cursiva roja; «insomnio» tachado antes de `¡ES AUTO / SABOTAJE!`.
  - Marcadores `[ BRILLO: 100% ]`, `[ ENERGÍA: 0 ]`, `[ DISCIPLINA: 0 ]`, `[ ✈ MODO AVIÓN ]` y `[ PANTALLAS: 0 ]`.
  - Relojes limpios `23:59 → 00:00 → 01:30 → 02:40`, regla `10 CM`, tres cafés, batería `30%`, cuadrícula `7 NOCHES ✓✓✓✓✓✓✓` y batería `30 → 100%`.
  - Título final: `CARGADOR LEJOS` / `RECUPERA TUS NOCHES`, en amarillo sobre barra roja.
  - Los subtítulos van arriba o abajo, nunca sobre la cabeza, las tarjetas ni el título final (regla 12b).
- **Decorados 3D:**
  - **Cuarto a las 2 AM:**
    - Ventana a la ciudad (el cielo cambia en cada noche), cortinas y tiras LED violeta y cian.
    - Cama con edredón violeta, cabecero acolchado y almohada; buró con reloj `02:00` y lámpara.
    - Escritorio, silla, estante, pósters, alfombra y la mesa del cargador en la otra esquina.
  - **Celular-casino:** vibra junto a la almohada, con holograma de tragamonedas (rodillos que se detienen, focos intermitentes, palanca).
  - **Calle del día siguiente:** acera, edificios, café `☕ CAFÉ 24H`, parada de autobús, semáforo, farolas y cinco despertadores rojos que suenan en cadena.
  - **Vacío del cerebro:** suelo de rejilla, plataforma con anillo, cerebro gigante con circunvoluciones, cortocircuitos en 2D y los letreros `MALAS DECISIONES`, `COMIDA BASURA` y `ME RINDO`.
  - **Azotea al amanecer:** barandilla, torres con ventanas encendidas y el disco del sol.
- **Pósters 2D:**
  - Crema: los relojes en staccato y él sentado en la cama con el celular.
  - Rojo alarma: cintas de peligro, batería que se vacía y `¡ES AUTO / SABOTAJE!` con temblor.
  - Negro: `EXACTO.` con subrayado rojo.
  - Violeta y crema: arranca el cable del celular y se le encienden las grietas kintsugi (`¡RECUPERA / TUS NOCHES!`).
- **Física y cámara (reglas 7–9):**
  - Sentado de verdad en la cama; acostado sobre el colchón, nunca atravesándolo.
  - Camina de perfil como zombi entre las alarmas, y de perfil hasta el cargador, donde la mano conecta el celular con IK.
  - Lee sentado con el libro entre las dos manos y luego mira al techo.
  - Planos de perfil o 3/4, nunca desde atrás; dos primerísimos planos (cara iluminada y cerebro); temblor en cada golpe.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–7.78 s | Primerísimo plano de la cara al 100 % de brillo, sello `«¿INSOMNIO?»`, reloj `02:00` | Notificaciones, sello (2.22 s) |
| 7.78–15.95 s | Póster crema: relojes `00:00 → 01:30 → 02:40` | Relojes en staccato |
| 15.95–19.0 s | Póster rojo: `¡ES AUTO / SABOTAJE!`, batería que se vacía | Golpe (15.97 s) |
| 19.0–27.1 s | Acostado junto al celular-casino: regla `10 CM`, tragamonedas | Vibración, casino, silencio seco (26.55–27.10 s) |
| 27.1–28.2 s | Póster negro `EXACTO.` | Golpe (27.11 s) |
| 28.2–39.75 s | La calle: camina de perfil como zombi, 5 alarmas, 3 cafés, batería `30%` | Alarmas, cafés, batería |
| 39.75–48.7 s | El cerebro en cortocircuito; DROP en 43.88 s; se arrodilla con «me rindo» | Cortocircuito, drop, chispazos |
| 48.7–50.85 s | Póster violeta: arranca el cable, grietas de oro (`¡RECUPERA / TUS NOCHES!`) | Recupera (48.73 s) |
| 50.85–64.45 s | Protocolo: cargador lejos, `✈ MODO AVIÓN`, libro, el techo, `7 NOCHES` y amanecer | Enchufe, modo avión, página, siete noches |
| 64.45–70.7 s | Azotea al amanecer; batería `30 → 100%`; `CARGADOR LEJOS` / `RECUPERA TUS NOCHES` | Golpe final (69.5 s) |

**Mezcla (QC sobre el MP4):** −13.5 LUFS integrados, pico −2.8 dBFS, voz (stem) −14.0 LUFS; música bajo la voz −28.3..−24.5 dB; SFX clave en 16.08 / 27.46 / 43.90 / 69.53 s (eventos 15.97 / 27.11 / 43.88 / 69.5). Tamaño 89.7 MB.

```bash
cd s6_e01
npm install
python3 audio.py                      # voz -14 LUFS, música con silencio seco y drop, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 1.8,6.5,12.9,18,23.8,32.2,42.5,45.6,49.6,54.3,61,68
node render.cjs                       # -> output/s6_e01_autosabotaje_2am_es.mp4
python3 qc.py                         # ffprobe + mezcla + SFX clave + output/preview_s6_e01_es.jpg
```

## 57. Temporada 6 · E02: ¿«MALA SUERTE»? ¡ES MATEMÁTICA! — T6 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s6_e02/`)

- **Archivos:**
  - Vídeo: `output/s6_e02_mala_suerte_matematica_es.mp4` (72.6 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s6_e02_es.jpg`.
- **Voz:** `voces_t6/s6_e02_voz.mp3` a −14 LUFS, pico real ≤ −0.8 dBFS.
- **Música:** «42 - Hang Em All - Carpenter Brut» [T6 Punk], en un solo tramo.
  - Arranca en 54.80 s del archivo, así que la entrada del tema (85.71 s) cae exactamente en el DROP de 30.91 s.
  - Silencio seco de 30.12 a 30.85 s, justo después de «repetidos».
  - La voz queda siempre 8.1–8.9 dB por encima de la música; pausas −17/−16 dB; silencio seco a −40 dB; último segundo −12.0 dB.
- **Paleta:** carbón `#08090D`, verde esmeralda `#00FF85` (y su sombra `#00A85A`), rojo `#FF1E27`, oro `#FFB703` y papel crema `#F5F0E8`.
- **Tipografía póster:**
  - Bloques de 2–4 palabras en mayúsculas ultra negras, con claves en rojo, verde u oro.
  - Sello `«¿MALA SUERTE?»` en serif cursiva roja; «mala suerte» tachada antes de `MATEMÁTICA.`.
  - Fórmula `0 ESFUERZO = 0 RESULTADOS`; ticket `FACTURA DE TUS HÁBITOS` con `TOTAL: 0`.
  - Marcadores `[ SALDO: -$$$ ]`, `[ PUERTAS: CERRADAS ]` y `[ FLOJOS: 0 INTENTOS ]`; contador `10,000 INTENTOS`; sello `RECHAZADO` en cada portazo.
  - Título final: `3 CAMBIOS · 30 DÍAS` / `SÉ TU PROPIA SUERTE`, en carbón sobre barra verde.
  - Los subtítulos van arriba o abajo, nunca sobre la cabeza, las tarjetas ni el título final (regla 12b).
- **Decorados 3D:**
  - **El cuarto del bucle:**
    - Ventana a la ciudad y letrero `↻ OTRA VEZ`.
    - Mesa redonda con sus amigos grises que solo se quejan; sofá con el cojín hundido y la tele encendida.
    - Barra con taburetes, botellas y el letrero `VIERNES ✦ 2x1`; calendario que pasa de DOMINGO a LUNES; planta, lámpara, estante y alfombra.
  - **La caja registradora:** suelo de rejilla, pantalla `TOTAL 0` y un ticket de papel que se imprime línea a línea y cae colgando.
  - **El pasillo infinito:** 30 puertas numeradas con luces que se vuelven rojas, paneles del techo, neones dorados y cuatro puertas que cruzan el camino (#27, #84, #99 y #100, la única que se abre en verde).
  - **La avenida:** acera, asfalto mojado, edificios con ventanas, kiosco de LOTERÍA, farolas, árboles con luces y letreros `GIMNASIO 24H`, `ESCUELA DE OFICIOS` y `BIBLIOTECA`.
- **Pósters 2D:**
  - Crema: el dado gigante cae y queda en 1; él culpa al universo.
  - Verde: `MATEMÁTICA.`, la fórmula del cero y la maceta vacía que riega.
  - Crema: `3 CAMBIOS × 30 DÍAS`, tres tarjetas que se marcan en verde y la tira de 30 días que se llena.
- **Física y cámara (reglas 7–9):**
  - Sentado de verdad en la silla, en el sofá y apoyado en la barra con la mano por IK; los billetes se queman en su mano.
  - Corre de perfil por el pasillo; toca cada puerta, retrocede con el portazo y las grietas de oro crecen con cada rechazo.
  - Puñetazo a la #99 en plano cerrado; la #100 estalla en luz verde.
  - Rompe el boleto de lotería con las dos manos y se va caminando de perfil por la avenida.
  - Planos de perfil o 3/4, nunca desde atrás; temblor en cada golpe.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–5.4 s | Póster crema: dado que cae en 1, sello `«¿MALA SUERTE?»`, culpa al universo | Dado, sello |
| 5.4–20.25 s | El cuarto: amigos que se quejan, sofá, barra del viernes, DOMINGO → LUNES | Quejas, sofá, billetes, domingo |
| 20.25–26.2 s | Póster verde: `MATEMÁTICA.`, `0 ESFUERZO = 0 RESULTADOS`, la maceta vacía | Golpe (20.30 s), fórmula |
| 26.2–30.91 s | La caja: el ticket `FACTURA DE TUS HÁBITOS`, `TOTAL: 0`; silencio seco (30.12–30.85 s) | Impresora |
| 30.91–53.95 s | DROP: pasillo infinito, corre, aparta el boleto del cielo, portazos #27 y #84, puñetazo a la #99, la #100 se abre | Portazos, intentos, puño, rechazo, puerta (52.26 s) |
| 53.95–64.7 s | Póster crema: `3 CAMBIOS × 30 DÍAS` y las tres tarjetas | Protocolo, tarjetas |
| 64.7–72.6 s | La avenida: rompe el boleto y camina; `SÉ TU PROPIA SUERTE` | Boleto, golpe final (71.25 s) |

**Mezcla (QC sobre el MP4):** −13.3 LUFS integrados, pico −2.7 dBFS, voz (stem) −14.0 LUFS; la voz queda 8.1–8.9 dB por encima de la música, que va a −27.8..−24.5 dB bajo la voz; SFX clave en 20.30 / 30.91 / 52.70 / 71.27 s (eventos 20.3 / 30.91 / 52.68 / 71.25). Tamaño 97.8 MB.

```bash
cd s6_e02
npm install
python3 audio.py                      # voz -14 LUFS, música con silencio seco y drop, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 1.8,7.6,10.3,12.9,22,29.9,31.6,37,45.6,52.9,58,70
node render.cjs                       # -> output/s6_e02_mala_suerte_matematica_es.mp4
python3 qc.py                         # ffprobe + mezcla + SFX clave + output/preview_s6_e02_es.jpg
```


## 58. Temporada 6 · E03: ¿«SOBREPENSANDO»? ¡ESTÁS HUYENDO! — T6 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s6_e03/`)

- **Archivos:**
  - Vídeo: `output/s6_e03_sobrepensando_huyendo_es.mp4` (68.4 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s6_e03_es.jpg`.
- **Voz:** `voces_t6/s6_e03_voz.mp3` a −14 LUFS, pico real ≤ −0.8 dBFS.
- **Música:** «43 - Riot - Dance With The Dead» [T6 Punk], en un solo tramo.
  - Arranca en 62.705 s del archivo, así que la entrada salvaje del tema (99.735 s) cae exactamente en el DROP de 37.03 s.
  - Silencio seco de 25.15 a 26.05 s; el golpe de «¡NI UNA!» entra con la voz.
  - La voz queda siempre 8.2–9.4 dB por encima de la música; pausas −17/−16 dB; silencio seco a −40 dB; último segundo −12.0 dB.
- **Paleta:** negro carbón `#08090E`, naranja eléctrico `#FF5E00`, azul eléctrico `#2563EB`, amarillo neón `#FFE600`, papel crema `#F5F0E8` y oro kintsugi `#FFB703`.
- **Tipografía póster:**
  - Bloques de 2–4 palabras en mayúsculas ultra negras, con claves en naranja, amarillo o azul.
  - Sello `«MUY ANALÍTICO»` en serif cursiva, tachado en naranja.
  - Las cuatro preguntas del miedo en serif cursiva, saltando alrededor del disco.
  - Póster `¡NI UNA!` monumental, sello `¡ES HUIR!` y carteles `METEORITO`, `RIDÍCULO`, `FIN DEL MUNDO` y `DESPIDO`.
  - Bloques limpios `5 MIN ACCIÓN` > `5 MESES PENSANDO`, sin subtítulos encima.
  - Temporizador `10:00` y libreta: `PEOR ESCENARIO REAL:`, `MIEDO` tachado, `PASO #1:` y el sello `HAZLO HOY`.
  - Título final: `LA ACCIÓN MATA LA ANSIEDAD` en crema y `MUÉVETE YA` en amarillo sobre barra naranja.
  - Los subtítulos van arriba o abajo, nunca sobre la cabeza, las tarjetas ni el título final (regla 12b).
- **Decorados 3D:**
  - **La cabeza-laberinto:** sala azul eléctrico con tres anillos de muros con canto neón, flechas y signos `?` que giran alrededor de él, y pared con líneas naranjas y azules.
  - **El marco de luz:** en el muro de la cabeza; al otro lado, el horizonte del amanecer (camino, colinas, árboles y sol).
  - **El disco rayado:** tocadiscos gigante dentro del cráneo, con vinilo `MIEDO · LADO B · 33 RPM` que gira, brazo cromado con aguja que salta, bocinas y cables.
  - **La ducha:** azulejos, regadera con chorro de agua, vapor, mampara, toallero, repisa, espejo empañado y el odómetro LED `AVANCE REAL 0.0 mm`.
  - **El interrogatorio:** cuarto de concreto, mesa de metal, dos sillas y lámpara que se balancea y se apaga en el silencio.
    - También: espejo-ventana, cámara de seguridad y el calendario `3 SEMANAS` que se llena de cruces.
  - **El cráter:** hoyo azul y negro con grietas naranjas, rocas, tormenta mental al fondo y tres nubes (`¿Y SI FALLA?`, `RIDÍCULO`, `NO ESTOY LISTO`).
- **Pósters 2D:**
  - Naranja: `¡NI UNA!` con grietas.
  - Crema: la rueda de hámster con él corriendo de corbata y las catástrofes que flotan sin tocarlo.
  - Negro: el temporizador neón y el primerísimo plano del lápiz que tacha el miedo y marca `PASO #1`.
  - La mente negocia («mejor mañana…») y se tacha.
- **Física y cámara (reglas 7–9):**
  - Congelado y temblando en el centro del laberinto.
  - Corre en el sitio sobre el vinilo que gira y tropieza cuando raya la aguja.
  - Pelea con espada contra sombras que se deshacen; la espada sigue a la mano.
  - Sentado de verdad en la silla del interrogatorio.
  - Salta fuera del cráter en parábola, aterriza y revienta cada nube con un gancho; las grietas kintsugi se encienden con el DROP.
  - Sale de perfil por el marco de luz.
  - Primerísimos planos de la aguja sobre el surco, de su cara y del lápiz; temblor en cada golpe.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–6.25 s | Cabeza-laberinto: congelado entre flechas y `?`; sello `«MUY ANALÍTICO»` tachado | Sello, tachón |
| 6.25–13.3 s | Primerísimo plano de la aguja; corre sobre el disco; las cuatro preguntas | Crujido del vinilo, aguja que raya (9 s), preguntas |
| 13.3–19.62 s | La ducha: espadazos contra sombras; `AVANCE REAL 0.0 mm` | Espadazos, odómetro |
| 19.62–25.85 s | Interrogatorio: lámpara, `3 SEMANAS`; silencio seco (25.15–26.05 s) | Golpe de «¡Rápido!», zumbido de la lámpara |
| 25.85–27.2 s | Póster naranja `¡NI UNA!` | Golpe seco (25.86 s) |
| 27.2–37.03 s | Póster crema: rueda de hámster, corbata, `¡ES HUIR!`, cien catástrofes | Rueda, catástrofes |
| 37.03–49.55 s | DROP: salta fuera del cráter, revienta las nubes; `5 MIN ACCIÓN > 5 MESES PENSANDO` | Drop, puñetazos, bloques |
| 49.55–61.45 s | Temporizador `10:00`, libreta: `MIEDO` tachado, `PASO #1`, «mejor mañana…» tachado | Temporizador (50 s), lápiz, tachón, sello |
| 61.45–68.4 s | Sale de perfil por el marco de luz; `LA ACCIÓN MATA LA ANSIEDAD` / `MUÉVETE YA` | Marco de luz, golpe final (66.68 s) |

**Mezcla (QC sobre el MP4):** −13.6 LUFS integrados, pico −1.7 dBFS, voz (stem) −14.0 LUFS; música bajo la voz −26.6..−25.4 dB; SFX clave en 25.86 / 37.04 / 41.45 / 66.71 s (eventos 25.87 / 37.03 / 41.44 / 66.68). Tamaño 91.8 MB.

```bash
cd s6_e03
npm install
python3 audio.py                      # voz -14 LUFS, música con silencio seco y drop, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 1.8,7.4,10.8,15.6,22.2,26.5,30.8,37.6,42,46.5,55.5,66
node render.cjs                       # -> output/s6_e03_sobrepensando_huyendo_es.mp4
python3 qc.py                         # ffprobe + mezcla + SFX clave + output/preview_s6_e03_es.jpg
```

## 59. Temporada 6 · E04: ¿«QUÉ DIRÁN»? ¡A NADIE LE IMPORTAS TANTO! — T6 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s6_e04/`)

- **Archivos:**
  - Vídeo: `output/s6_e04_que_diran_15_segundos_es.mp4` (65.4 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s6_e04_es.jpg`.
- **Voz:** `voces_t6/s6_e04_voz.mp3` a −14 LUFS, pico real ≤ −0.8 dBFS.
- **Música:** «44 - Overdrive - Lazerhawk» [T6 Punk], en un solo tramo.
  - Arranca en 101.809 s del archivo, así que el pico del tema (150.049 s) cae exactamente en la explosión del botón (48.24 s).
  - Silencio seco de 24.93 a 25.33 s; «¡Quince segundos!» entra con la voz.
  - La voz queda siempre 8.1–9.0 dB por encima de la música (−24.1..−26.0 dB); pausas −17 dB; silencio seco a −39 dB; último segundo −12.0 dB.
- **Paleta:** negro `#08070D`, magenta `#FF007F`, lima `#C8FF00`, crema `#F5F0E8`, rojo `#EC1D16` y oro `#FFB703`.
- **Tipografía póster:**
  - Bloques de 2–4 palabras en mayúsculas ultra negras, con claves en magenta o lima.
  - `¡NO / EN / TI!` gigante en lima sobre magenta.
  - Cronómetro `00:15 → 00:00` que el dedo desliza hacia arriba; debajo, el feed sigue como si nada y la tarjeta fantasma «tu video · visto hace 15 s».
  - Balanza crema: `TU FUTURO ENTERO` contra `15 segundos de opinión`; sello `¡NEGOCIO PATÉTICO!`.
- **Entornos 3D (reglas extra: ricos y en capas):**
  - **El estadio de cartón:** alfombra roja con cordones, la nube-podio de la diva, tres gradas de cartón con público pintado y flashes, jumbotron `★ CELEBRIDAD ★`, paparazzi de cartón, torres de focos, andamios y pared de ladrillo detrás. Al reventar la nube, todo cae plano: `[ ESTADIO: 100% CARTÓN ]`.
  - **La calle:** acera con cinco tiendas (PIZZA, BANCO, TACOS, FLORES, CAFÉ) con vitrinas iluminadas y neones, farolas, banco, papelera, boca de riego, parada `NADIE TE MIRA` y la lupa dorada gigante; los transeúntes pasan con sus burbujas (deudas, la ex, la cena) sin mirarlo.
  - **El teléfono gigante:** él graba sobre la pantalla con interfaz viva (`SUBIENDO… → ¡PUBLICADO!`), aro de luz, trípode, escritorio con monitor `▶ EDITANDO`, pósters `SÍGUEME` / `1M`, el cohete `PROYECTO` que despega y el plátano del ridículo.
  - **El edificio:** abajo, sofás, tele y neón `JA JA JA` con los que se burlan; arriba, la planta `EN OBRA` con estructura dorada, bloques y planos. Escalera de 12 peldaños con barandilla.
  - **El botón PUBLICAR:** suelo de rejilla synthwave, pilares, LED `PUBLICAR`, arco de truss, pedestal con tapa roja, ondas expansivas y el cronómetro 3D de `15s`.
- **Física y cámara (reglas 7–9):**
  - Diva con gafas en la nube; la nube revienta, cae en parábola y aterriza sobre la alfombra.
  - Camina por la calle a un carril distinto del de los transeúntes; la lupa lo sigue.
  - Graba, el cohete despega, da dos pasos, resbala con el plátano y queda sentado sobre la pantalla.
  - Encorvado ante los que se burlan, se gira en «abajo» y sube la escalera peldaño a peldaño.
  - Pulsa el botón con la mano sobre la tapa (IK), marca la lista del reto, revienta el cronómetro de un gancho y levanta los brazos.
  - Sale de perfil por la alfombra del estadio vacío; la cámara sigue de lado.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–6.62 s | Estadio de cartón: la diva con gafas en la nube; la nube revienta, cae y las gradas se desploman: `[ ESTADIO: 100% CARTÓN ]` | Flashes, nube que revienta, cartón que cae |
| 6.62–17.55 s | La calle: la lupa dorada, los transeúntes con sus burbujas (`[ DEUDAS ]`, la ex, la cena) que no lo miran | Lupa, calle, burbujas |
| 17.55–19.2 s | Póster magenta `¡NO / EN / TI!` | Golpe seco (17.6 s) |
| 19.2–25.33 s | El teléfono gigante: graba, `¡PUBLICADO!`, el cohete despega, resbala con el plátano; silencio seco (24.93–25.33 s) | Publicar, cohete, resbalón |
| 25.33–29.0 s | Cronómetro `00:15 → 00:00`; el swipe (27 s) y el feed que sigue; «tu video · visto hace 15 s» | Cronómetro, swipe |
| 29.0–40.6 s | Póster crema: la balanza `TU FUTURO ENTERO` contra `15 segundos de opinión`; `¡NEGOCIO PATÉTICO!` | Balanza, golpe de «patético» |
| 40.6–48.24 s | El edificio: los que se burlan abajo (`JA JA JA`); él sube la escalera a la planta `EN OBRA` | Risas, martillos, escalera |
| 48.24–59.8 s | DROP: pulsa PUBLICAR, ondas; `RETO DE HOY` con cuatro marcas; revienta el cronómetro de 15 s; `IMPARABLE` | Botón explosivo, reto, confeti, imparable |
| 59.8–65.4 s | Sale de perfil por la alfombra del estadio vacío; `SOBREVIVE 15 SEGUNDOS` / `QUE HABLEN LO QUE QUIERAN` | Pasos, golpe final (63.9 s) |

**Mezcla (QC sobre el MP4):** −12.8 LUFS integrados, pico −3.5 dBFS, voz (stem) −14.0 LUFS; música bajo la voz −26.0..−24.0 dB; la voz 8.2–8.9 dB por encima; SFX clave en 17.59 / 48.64 / 57.32 / 64.15 s (eventos 17.6 / 48.24 / 57.22 / 63.9; en el botón y el golpe final el pico cae en la cola de la explosión). Tamaño 88.0 MB.

```bash
cd s6_e04
npm install
python3 audio.py                      # voz -14 LUFS, música con silencio seco y drop, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 1.8,5.6,8,14.4,18.2,22.6,26.2,34.5,42.6,48.5,53,63
node render.cjs                       # -> output/s6_e04_que_diran_15_segundos_es.mp4
python3 qc.py                         # ffprobe + mezcla + SFX clave + output/preview_s6_e04_es.jpg
```

## 60. Temporada 6 · E05: ¿«SIN DINERO»? ¡TIENES INTERNET Y EXCUSAS! — T6 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s6_e05/`)

- **Archivos:**
  - Vídeo: `output/s6_e05_sin_dinero_excusas_es.mp4` (63.7 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s6_e05_es.jpg`.
- **Voz:** `voces_t6/s6_e05_voz.mp3` a −14 LUFS, pico real ≤ −0.8 dBFS.
- **Música:** «45 - In The Face Of Evil - Magic Sword» [T6 Punk], en un solo tramo.
  - Arranca en 18.28 s del archivo, así que la entrada fuerte del tema (54.04 s) cae exactamente en el drop de la forja (35.76 s).
  - Silencio seco de 34.70 a 35.70 s (−40 dB); «nadie» entra con la voz.
  - La voz queda siempre 8.2–9.0 dB por encima de la música (−24.3..−26.7 dB); pausas −17/−16 dB; último segundo −12.1 dB.
- **Paleta:** carbón `#08090E`, oro eléctrico `#FFD000`, turquesa neón `#00F0FF`, rojo señal `#EC1D16` y crema `#F5F0E8`.
- **Tipografía póster:**
  - Póster crema: el estado de cuenta que sale de la ranura del banco (`LIBRO $0` y `HERRAMIENTA $0` tachados, `SUSCRIPCIONES −$45`, `COMIDA A DOMICILIO`, `FIESTAS`, `IMPRESIONAR`) con sello `SALDO: $0.00`.
  - Póster negro/rojo: `¡NO TE FALTA` / `CAPITAL,` tachado / `TE FALTA` / `PRIORIDAD!`.
  - Póster oro: `PROTOCOLO $0` con tres tarjetas (`[$0 · 1 HABILIDAD]`, `[2 HRS × 30 DÍAS]` con la cuadrícula de 30 días que se llena y sello `GRATIS`, `[50 MENSAJES]`).
- **Entornos 3D (reglas extra: ricos y en capas):**
  - **La bóveda:** suelo de mármol en damero, columnas, puerta redonda de bóveda con pernos y volante, neón `★ BANCO ★`, paredes de cajas de seguridad, reserva de oro tras barrotes, escritorio del gerente con lámpara verde, cordón de terciopelo y el cofre `CAPITAL` con candado.
  - **La azotea:** parapeto, depósito de agua, aires acondicionados, antena con baliza, guirnalda de bombillas y plantas; el teléfono gigante con su interfaz y la red de 90 nodos turquesa que se expande hasta eclipsar la `OFICINA 2005`, que se apaga.
  - **La sala de espera:** linóleo, fluorescentes que parpadean, puerta `INVERSORES` con cartel `CERRADO`, LED `TURNO: INVERSORES`, reloj de pared, revistas `MILLONARIOS HOY`, dispensador de agua, telarañas; la silla cae cuando se levanta y las luces se apagan en el silencio.
  - **La forja:** suelo de chapa, panel de neón `TALLER · RESUELVE · COBRA`, tuberías, horno encendido, yunque, hologramas, cadenas y las burbujas «idea bonita ♥» que revientan; forja la llave `SOLUCIÓN REAL` y abre el candado `PROBLEMA REAL`, que se vuelve oro.
  - **La calle al amanecer:** acera con CAFÉ, `SE RENTA` y TALLER, farolas, buzón, banco, rascacielos en capas y sol; los 50 avioncitos de luz con contador `✉ n/50 ENVIADOS`; 28 bloques dorados caen en el solar y levantan `TU NEGOCIO`.
- **Física y cámara (reglas 7–9):**
  - Se saca los bolsillos vacíos, se encoge de hombros, se apoya en el cofre (IK) y mira el reloj.
  - Sostiene el teléfono con las dos manos (IK) mientras la red crece.
  - Sentado esperando; se levanta, la silla cae y se gira en «no se».
  - Martilla al ritmo del drop, toma la llave del yunque, camina tres pasos y la mete en el candado (IK); la llave sigue la mano en cada cuadro.
  - Alza el teléfono y los aviones salen de su mano.
  - Sale de perfil por la acera mientras los bloques encajan; la cámara sigue de lado y termina con los brazos en alto.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–5.6 s | La bóveda: bolsillos vacíos, el cofre `CAPITAL`; sello «¿verdad, tiburón?» | Bolsillos, candado, sello |
| 5.6–16.95 s | Póster crema: el estado de cuenta línea a línea hasta `SALDO: $0.00` | Impresora, tachones, cajas registradoras |
| 16.95–20.3 s | Póster negro/rojo `¡NO TE FALTA CAPITAL, TE FALTA PRIORIDAD!` | Impacto seco (17.05 s), golpe de «prioridad» |
| 20.3–29.4 s | La azotea: el teléfono, la red que crece, la `OFICINA 2005` se apaga: `[ OFICINA 2005 < TU TELÉFONO ]` | Encendido, red, apagón |
| 29.4–35.76 s | Sala de espera: `[ ESPERANDO: ∞ ]`, se levanta, la silla cae; silencio seco (34.70–35.70 s) | Reloj, silla, luces |
| 35.76–40.75 s | DROP: la forja, martillazos, la llave `SOLUCIÓN REAL` abre `PROBLEMA REAL`: `[ PROBLEMA RESUELTO = $ ]` | Drop, yunque, ideas que revientan, candado |
| 40.75–49.75 s | Póster oro `PROTOCOLO $0`: las tres tarjetas, la cuadrícula de 30 días, `GRATIS` | Pasos del protocolo, días |
| 49.75–52.9 s | La calle: 50 avioncitos y el contador `✉ 50/50 ENVIADOS` | Mensajes disparados (49.83 s) |
| 52.9–63.7 s | Sale de perfil; los bloques levantan `TU NEGOCIO`; `PROTOCOLO $0` / `ARRANCA CON LO QUE TIENES` | Bloques, pasos, golpe final (62.3 s) |

**Mezcla (QC sobre el MP4):** −12.6 LUFS integrados, pico −2.8 dBFS, voz (stem) −14.0 LUFS; música bajo la voz −26.7..−24.3 dB; la voz 8.2–9.0 dB por encima; SFX clave en 17.06 / 35.77 / 49.95 / 62.10 s (eventos 17.05 / 35.76 / 49.83 / 62.3). Tamaño 81.9 MB.

```bash
cd s6_e05
npm install
python3 audio.py                      # voz -14 LUFS, música con silencio seco y drop, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 1.6,4.6,12.6,19.2,21.4,26.8,31.4,36.2,39.9,46.6,50.8,61.2
node render.cjs                       # -> output/s6_e05_sin_dinero_excusas_es.mp4
python3 qc.py                         # ffprobe + mezcla + SFX clave + output/preview_s6_e05_es.jpg
```

## 61. Temporada 6 · E06: ¿«SIN ENERGÍA»? ¡TRATAS TU CUERPO COMO BASURERO! — T6 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s6_e06/`)

- **Archivos:**
  - Vídeo: `output/s6_e06_sin_energia_basurero_es.mp4` (71.3 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s6_e06_es.jpg`.
- **Voz:** `voces_t6/s6_e06_voz.mp3` (70.10 s) a −14 LUFS.
- **Música:** «46 - Run - Hotline Miami» [T6 Punk], en dos tramos.
  - Tramo A desde el inicio del archivo hasta el silencio.
  - Tramo B cosido dentro del silencio, de modo que la entrada fuerte del tema (19.53 s del archivo) cae justo en el drop (33.36 s).
  - Silencio seco de 31.00 a 32.42 s (−40 dB) tras «¿Uno?»; `EXACTO.` en negro a 32.42 s.
  - La voz queda siempre 8.1–9.0 dB por encima de la música (−24.1..−26.7 dB); pausas −17/−16 dB; último segundo −11.8 dB.
- **Ajuste a la voz real:** «¿Uno?» dura 30.54–30.92 s y «Exacto» suena en 32.50 s, así que el silencio va de 31.00 a 32.42 s (no 30.80–31.48). El drop de 33.36 s coincide con «No estás enfermo». La voz incluye además «Deja de buscar píldoras mágicas… sentado en el sofá» (44–50.3 s), que se cuenta en la pista con píldoras que estallan y un sofá que el personaje salta; el protocolo arranca en 54.4 s.
- **Paleta:** carbón `#08090C`, lima `#B8FF00`, rojo `#FF1E27`, azul `#00D4FF`, crema `#F5F0E8` y oro `#FFB703`.
- **Tipografía póster:**
  - Día en staccato sobre crema/rojo: `CELULAR` (teléfono 6:00), `0 ML` de agua, la dona `+40 g` con los terrones que caen, y en la oficina `8 HRS ENCORVADO` / `3 CAFÉS`.
  - Reloj `15:00` con batería al 10 % y la cita serif «no sé por qué ando tan agotado».
  - `EXACTO.` lima sobre negro en el silencio.
  - Póster Flip #1 rojo: `TU CUERPO HOY` (motor ahogado en humo, `BASURERO`) contra `LO QUE LE EXIGES` (pistones lima, `FERRARI`).
  - Póster Flip #2 crema: `PROTOCOLO DE MAÑANA` + `SIN EXCUSAS`, `[ 2 VASOS AGUA ]` azul, `[ 10 MIN SOL ]` oro, `[ 20 MIN SUDOR ]` lima y sello `7 DÍAS`.
  - Cierre: `AGUA · SOL · SUDOR` / `ENCIENDE EL MOTOR HOY` en barra lima.
- **Entornos 3D (reglas extra: ricos y en capas):**
  - **El salón:** parquet, alfombra manchada, papel pintado a rayas, persianas cerradas sobre la ciudad, TV «¿SIGUES VIENDO?», sillón de terciopelo, torre de pizzas, latas y papas, montaña de bolsas de basura, lámpara roja, carteles `NO MOLESTAR` y `GYM 0/30`; foco lima/rojo y batería `8%`.
  - **La oficina:** moqueta, paneles de techo, persianas bajadas con el cartel `SOL: 0 MIN`, cubículos, monitor `REPORTE_FINAL_v9.xlsx`, planta muerta, dispensador `VACÍO`, impresora y las tres tazas de café con vapor.
  - **El interrogatorio:** hormigón, espejo unidireccional, tablero `EVIDENCIA`, puerta de acero, LED `VASOS DE AGUA HOY`, cámara con luz REC, carpeta `EXPEDIENTE TU CUERPO`, jarra vacía y el vaso con polvo y telaraña; la lámpara se balancea tras el golpe en la mesa.
  - **La pista nocturna:** tartán, calles, marcas, 40 vallas publicitarias, gradas, 5 torres de focos que se encienden en «fabrica», LED `ENERGÍA n%`, meta `ENERGÍA FABRICADA`; las bolsas BASURA/SOFÁ/AZÚCAR atadas que se cortan, las píldoras y el sofá «ESPERANDO…».
  - **El paseo al amanecer:** tablones, arena, mar, barandilla, 9 palmeras, farolas, bancos, fuente `AGUA`, barras `20 MIN`, skyline, gaviotas y el sol.
- **Física y cámara (reglas 7–9):**
  - Hundido en el sillón con la lata; teclea con IK sobre el teclado, mira las persianas y tiembla con el café.
  - Se sobresalta con el golpe en la mesa, se encoge, se encoge de hombros con «cero» y levanta un dedo con «¿uno?».
  - Arranca agachado y corre de perfil (zancada 0.8 m, 0.2 s por paso) arrastrando las bolsas, que se cortan; salta el sofá con arco de 0.95 m y aterriza; la cámara siempre de lado o 3/4 de frente.
  - Al amanecer, primerísimo plano de la cara con luz dorada; trota de perfil y termina con los brazos en alto.
  - Primerísimos planos: la cara en el salón, el vaso vacío en el silencio y la cara al amanecer; sacudida de cámara en «rápido», el corte de las bolsas, el aterrizaje, «fabrica» y el golpe final.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–7.86 s | El salón: batería `8%`, hundido en el sillón con la lata | Batería baja, latidos |
| 7.86–12.78 s | Staccato: `CELULAR`, `0 ML`, la dona `+40 g` | Cortes, celular, vaso vacío, azúcar |
| 12.78–19.0 s | La oficina: `8 HRS ENCORVADO`, `3 CAFÉS` | Teclado, tazas |
| 19.0–23.74 s | Reloj `15:00`, batería 10 %, «no sé por qué ando tan agotado» | Tictac |
| 23.74–31.0 s | Interrogatorio: golpe en la mesa, `VASOS DE AGUA HOY: 0`, «¿Uno?» | Mesa (23.79 s), zumbadores |
| 31.0–33.36 s | Silencio seco sobre el vaso vacío; `EXACTO.` | −40 dB, golpe «exacto» (32.5 s) |
| 33.36–39.5 s | DROP: Póster Flip #1 `BASURERO` / `FERRARI` | Drop, rugido de motor (38.4 s) |
| 39.5–54.3 s | La pista: carrera de perfil, bolsas cortadas, píldoras, salto del sofá, focos `ENERGÍA = MOVIMIENTO` | Zancadas, bolsas, píldoras, salto, focos |
| 54.3–63.96 s | Póster Flip #2 `PROTOCOLO DE MAÑANA`: agua, sol, sudor, `7 DÍAS` | Agua, sol, chisporroteo |
| 63.96–71.3 s | El amanecer: cara dorada, batería a `100% OVERDRIVE`, trote y `ENCIENDE EL MOTOR HOY` | Siete días, carga, pasos, golpe final (69.95 s) |

**Mezcla (QC sobre el MP4):** −12.8 LUFS integrados, pico −1.4 dBFS, voz (stem) −14.0 LUFS; música bajo la voz −26.7..−24.1 dB; la voz 8.1–9.0 dB por encima; SFX clave en 32.51 / 33.39 / 38.40 s (eventos 32.5 / 33.36 / 38.42); el pico del cierre cae en «hoy» (69.50 s), justo antes del golpe final (69.95 s). Tamaño 91.5 MB.

```bash
cd s6_e06
npm install
python3 audio.py                      # voz -14 LUFS, música en dos tramos con silencio seco y drop, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 1.0,9.0,10.7,13.9,17.6,21.5,27.2,31.6,36.8,47.95,57.3,68.6
node render.cjs                       # -> output/s6_e06_sin_energia_basurero_es.mp4
python3 qc.py                         # ffprobe + mezcla + SFX clave + output/preview_s6_e06_es.jpg
```

## 62. Temporada 6 · E07: ¿«MUY VIEJO»? ¡VAS A ENVEJECER IGUAL! — T6 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s6_e07/`)

- **Archivos:**
  - Vídeo: `output/s6_e07_muy_viejo_envejeces_igual_es.mp4` (70.6 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s6_e07_es.jpg`.
- **Voz:** `voces_t6/s6_e07_voz.mp3` (69.43 s) a −14 LUFS; números en cifras en los subtítulos (25, 30, 98, 50, 5, 365).
- **Música:** «47 - Miami Disco - Perturbator» [T6 Punk], en dos tramos.
  - Tramo A desde el inicio del archivo hasta el silencio.
  - Tramo B cosido dentro del silencio, de modo que el 76.25 s del archivo cae justo en el drop (38.82 s, «La edad no te frena»).
  - Silencio seco de 23.16 a 23.60 s (−40 dB) tras «5 años más»; golpe seco a 23.60 s.
  - La voz queda siempre 8.2–8.9 dB por encima de la música (−24.7..−26.7 dB); pausas −17/−16 dB; último segundo −12.1 dB.
- **Ajuste a la voz real:**
  - El hueco real tras «5 años más» va de 23.16 a 23.60 s (el prompt pedía 23.15–23.58).
  - La voz incluye además «Te da pánico aprender desde cero al lado de gente más joven» (43.84 s), que se cuenta con el neón `PÁNICO` que se rompe en la escalera.
  - «Elige hoy esa cosa que hubieras querido empezar hace 5 años» (52.4–56.4 s) es un póster crema `ELIGE HOY` con cuatro tarjetas (guitarra, gym, negocio, idioma), el marcador rojo que encierra una y el sello «algún día» tachado; «Empiézala esta maldita tarde» lo levanta del mismo sillón.
  - La pantalla dividida usa dos tarjetas enmarcadas (sin texto encima) y los subtítulos van en la banda de abajo.
- **Paleta:** carbón `#08090E`, amarillo eléctrico `#FFE600`, rojo `#FF1E27`, cobalto `#1E5BFF`, crema `#F5F0E8` y oro `#FFB703`.
- **Tipografía póster:**
  - Gancho: `EDAD: 25` y `ACTITUD: 98` sobre la cabeza, sello `¿ABUELO?`.
  - Andén: barra `VIDA 30%` + `QUEDAN +50 AÑOS`; la cita serif «se te pasó el tren» tachada en rojo; etiqueta `EXCUSA $0.99`; insignia `[ PRÓXIMO TREN: YA ]`.
  - Pizarra: `MATEMÁTICA SIMPLE` / `DENTRO DE 5 AÑOS…` / `25 + 5 = 30` con el 30 encerrado.
  - Póster Flip #1 amarillo/negro: `+5 AÑOS` monumental, tarjetas `HACES ALGO +5` / `NO HACES NADA +5` y `¡VAS A ENVEJECER IGUAL!` con sacudida.
  - Póster `ELIGE HOY` (crema) y Póster Flip #2 rojo: `AYER` tachado / `HOY` gigante amarillo.
  - Cierre: `ENVEJECES IGUAL` (crema) / `EMPIEZA ESTA TARDE` en barra amarilla.
- **Entornos 3D (reglas extra: ricos y en capas):**
  - **El Club Dorado:** parquet, alfombra roja, papel pintado floral, ventana con visillos al jardín, tablero de BINGO, reloj de cuco con péndulo, TV «TELENOVELA», dos mecedoras, mesa de dominó, andador, perchero, fotos, helechos y ventiladores de techo; el bastón 3D que sale volando con la patada.
  - **La Estación Tiempo:** andén con banda amarilla, vías, muro de azulejos con franjas cobalto/amarillo, túneles, tubos, columnas, LED `TREN`, banco, máquina expendedora, papelera y reloj; dos trenes de tres vagones iluminados (uno pasa, el siguiente frena detrás).
  - **El aula:** pizarra de tiza (canvas que se escribe en vivo), tira del abecedario, reloj, mesa del profesor con manzana, globo, seis pupitres, mapa, corcho con exámenes, estantería y lámparas.
  - **El sillón, cinco años después:** el mismo salón con telarañas que crecen, calendario de pared que pasa de año, libro «EMPIEZA ALGÚN DÍA», pastillas y el póster «ALGÚN DÍA…»; por la tarde, el escritorio con el calendario de mesa `365 DÍAS` donde se firma `DÍA 1`.
  - **La azotea dorada:** torre de vidrio con vetas kintsugi que sube 14 m en la pantalla dividida, letras `TU NEGOCIO`, mancuernas y banco, guitarra, bandera `AÑO 5`, olivos, helipuerto, skyline y sol de atardecer.
  - **La escalera nocturna:** asfalto mojado, 20 escalones con bordes de neón, carteles `MES 1 / 6 / 12`, neones `VERGÜENZA` y `PÁNICO` que se rompen, rótulos `EMPIEZA`, `DÍA 1` y `SIN EGO`, farolas y la corona-máscara `EGO` en 3D que cae.
- **Física y cámara (reglas 7–9):**
  - Camina encorvado con bastón (9 pasos con IK y el bastón apoyado en cada paso), se yergue y patea el bastón a 5.0 s; luego camina erguido de perfil.
  - En el andén mira pasar el tren, gira y señala el siguiente; se ríe de la excusa barata.
  - En el aula escribe con IK de la mano a la tiza sobre la pizarra; en el silencio se queda helado.
  - En la escalera: primerísimo plano de la cara con la corona `EGO`, se la quita con las dos manos y la tira; se coloca la insignia `DÍA 1 · PRINCIPIANTE`, que brilla oro/azul, y sube 21 escalones de perfil pisando cada huella (`MES 1 → 6 → 12`).
  - Por la tarde se levanta del sillón, camina al escritorio y firma con IK de la mano sobre el calendario de mesa (primerísimo plano).
  - En la azotea camina de perfil y termina con los brazos en alto.
  - Sacudida de cámara en la patada, el sello `¿ABUELO?`, el tren, el drop, la corona al caer, «llegaste», los neones rotos y el golpe final.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–9.06 s | Club Dorado: el joven encorvado con bastón, `EDAD: 25`, patada al bastón, `ACTITUD: 98`, `¿ABUELO?` | Pasos con bastón, patada (4.9 s), sello |
| 9.06–17.84 s | Andén: `VIDA 30%`, `QUEDAN +50 AÑOS`, pasa el tren, «se te pasó el tren» tachado, llega el siguiente, `EXCUSA $0.99` | Tren que pasa, tren que llega, caja registradora |
| 17.84–23.6 s | Aula: la pizarra `25 + 5 = 30`; silencio seco | Tiza; −40 dB (23.16–23.60 s) |
| 23.6–28.6 s | Póster Flip #1 `+5 AÑOS` / `¡VAS A ENVEJECER IGUAL!` | Golpe seco, golpe «envejecer» |
| 28.6–38.82 s | Pantalla dividida: el sillón frío con canas y barba / la torre dorada que sube (cuerpo, negocio, habilidad) | Reloj, torre, dings, trompeta triste |
| 38.82–52.26 s | DROP: corona `EGO` fuera, insignia `DÍA 1 · PRINCIPIANTE`, neones rotos, sube la escalera `MES 1 → 12`, `[ 1 AÑO DESPUÉS ]` | Drop, máscara, insignia, neones, escalones |
| 52.26–56.4 s | Póster `ELIGE HOY`: cuatro tarjetas, círculo rojo, «algún día» tachado | Marcador |
| 56.4–62.76 s | La tarde: se levanta, firma `DÍA 1` en el calendario `365 DÍAS` | Se levanta, rotulador, brillo |
| 62.76–66.72 s | Póster Flip #2 rojo `AYER` tachado / `HOY` | Tachón, sello |
| 66.72–70.6 s | La azotea al atardecer: `ENVEJECES IGUAL` / `EMPIEZA ESTA TARDE` | Pasos, golpe final (69.3 s) |

**Mezcla (QC sobre el MP4):** −12.8 LUFS integrados, pico −2.0 dBFS, voz (stem) −14.0 LUFS; música bajo la voz −26.7..−24.7 dB; la voz 8.2–8.9 dB por encima; SFX clave: patada 5.15 s (evento 5.0), drop 38.83 s (38.82), sello `HOY` 65.80 s (65.8); en la ventana del cierre lo más fuerte son los pasos de la azotea (68.75 s), justo antes del golpe final (69.3 s). Tamaño 93.5 MB.

```bash
cd s6_e07
npm install
python3 audio.py                      # voz -14 LUFS, música en dos tramos con silencio seco y drop, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 1.0,8.6,10.6,13.6,21.2,27.6,32.0,40.6,46.0,53.8,60.4,69.9
node render.cjs                       # -> output/s6_e07_muy_viejo_envejeces_igual_es.mp4
python3 qc.py                         # ffprobe + mezcla + SFX clave + output/preview_s6_e07_es.jpg
```

## 63. Temporada 6 · E08: ¿«UN DESCANSO»? ¡GÁNATE EL DESCANSO! — T6 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s6_e08/`)

- **Archivos:**
  - Vídeo: `output/s6_e08_ganate_el_descanso_es.mp4` (74.0 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s6_e08_es.jpg`.
- **Voz:** `voces_t6/s6_e08_voz.mp3` (72.79 s) a −14 LUFS; números en cifras en los subtítulos (15, 40, 2, 10, 100 %, 90, 10).
- **Música:** «48 - Knock Knock - Scattle» [T6 Punk], en dos tramos.
  - Tramo A desde el inicio del archivo hasta el silencio.
  - Tramo B cosido dentro del silencio, de modo que el golpe del 8.75 s del archivo cae justo en el drop (43.91 s, «¡Gánate el descanso!»).
  - Silencio seco de 43.20 a 43.88 s (−40 dB) tras «igual de vacío»; golpe seco en el drop.
  - La voz queda siempre 8.1–9.3 dB por encima de la música (−25.2..−27.6 dB); pausas −17/−16 dB; último segundo −12.1 dB.
- **Ajuste a la voz real:**
  - El hueco real tras «vacío» va de 43.43 a 43.88 s; el silencio seco se coloca en 43.20–43.88 s, como pedía el prompt, y el drop en 43.91 s.
  - El tramo de 17.8 a 21.55 s («Y al final del día dices: uf, estoy agotadísimo») no va en el Póster Flip #1, sino en el sofá de noche con el celular sobre la cara. Así el póster crema dura 12 s en vez de 16 y la serif «uf, estoy agotadísimo» suena sobre la imagen del sofá.
  - El reloj `10 HORAS` cae en «posponiendo una tarea» (28.95–29.9 s) y aplasta la cajita `TAREA: 1 HR` justo en «tarea».
- **Paleta:** carbón `#08080C`, naranja `#FF5E00`, magenta `#FF006E`, crema `#F5F0E8`, oro `#FFB703` y blanco.
- **Tipografía póster:**
  - Gancho: la lista `HOY` con 5 casillas vacías y `[ 0 / 5 COMPLETADAS ]`.
  - Póster Flip #1 crema: `TU JORNADA DE` + serif «alto rendimiento»; gráfico de barras `15m TRABAJO` diminuta (naranja), `40m PAUSA` (magenta, con el celular y el sello «merecida»), `120m CULPA` gigante negra con rayas magenta y el monigote tirado encima mirando el techo.
  - Noche: serif «uf, estoy agotadísimo» e insignia `[ BATERÍA: 100% ]`.
  - Escritorio: `CANSADO DE TRABAJAR` tachado y sello naranja `CANSADO DE EVITAR`; etiquetas `10 HORAS` / `TAREA: 1 HR`; `ESTRÉS PRODUCTIVO` tachado; medidor `CULPA ACUMULADA` hasta el 99 %.
  - Dormitorio: la batería `VACÍO` que parpadea.
  - Póster Flip #2 naranja/negro: `¡GÁNATE EL` / `DESCANSO!` con sacudida y el sofá con candado dorado.
  - Taller: la pizarra `PENDIENTES DE HOY` con 5 checks dorados, la barra hasta `100%` y el sello `100% HECHO`; insignia `[ CULPA: 0% ]`.
  - Enfoque: el temporizador `90:00 → 00:00` (naranja, oro al terminar), `[ SIN CELULAR ]` y `[ SIN PAUSITAS ]`.
  - Cierre: `[ 5 / 5 HECHO ]`, la corona dorada `0% CULPA`, `90 MIN` / `ENFOQUE TOTAL` y `PRIMERO SUDOR / LUEGO SOFÁ` en barra naranja.
- **Entornos 3D (reglas extra: ricos y en capas):**
  - **El salón:**
    - Paredes berenjena con moldura y un ventanal a la ciudad de noche con luna.
    - El sofá enorme de terciopelo (tres cojines, respaldo, brazos, cojines naranja/oro y manta) y la mesita con latas y `PAPAS XXL`.
    - Lámpara de pie naranja, plantas, alfombra de rayas, la pizarra `TAREAS HOY` (0/5 → 5/5), notas «MAÑANA / LUEGO / EL LUNES», pósteres `TRABAJA DURO` y «☾ 5 MIN MÁS», estantería con el trofeo que se vuelve de oro.
    - El escritorio: la laptop con tapa articulada (reels o el informe en vivo), el celular `♥ 99+ REELS`, el cajón, la taza, la lámpara, la silla de oficina, la cajita `TAREA: 1 HR` y el reloj 3D `10 HORAS` con campanas.
  - **El dormitorio:** la cama con edredón y almohada, el despertador `23:47 → 07:00`, la mesita con la lámpara, la ropa tirada, las pantuflas, la estantería, el escritorio y la ventana nocturna. Las 5 TAREAS PENDIENTES cuelgan del techo como tarjetas magenta y proyectan sombras en la pared; bajan y laten en «te pudre la cabeza de remordimiento».
  - **El taller:** muro de ladrillo, suelo de piedra con franjas doradas, la pizarra de tareas (canvas en vivo), el neón `HECHO > PERFECTO`, el panel de herramientas, el banco de trabajo, cajas, barriles, 5 lámparas industriales naranjas que se encienden con cada check y un ventanal al atardecer.
- **Física y cámara (reglas 7–9):**
  - El héroe entra de perfil arrastrando los pies (3 pasos con IK), alza los brazos como en una tragedia y se desploma de espaldas en el sofá (1.55 s); se seca con la mano un sudor imaginario (gotas que saltan).
  - Por la noche, acostado, sostiene el celular sobre la cara; con «uf» se tapa los ojos con el brazo.
  - En el escritorio se sienta detrás de la mesa (las piernas quedan debajo), desliza reels, se agarra la cabeza; humo magenta de culpa sale de su cabeza; el reloj cae del techo y aplasta la cajita.
  - En la cama, acostado bajo las tareas colgantes; con «te levantas» se sienta, vacío.
  - En el taller camina 10 pasos de perfil junto a la pizarra y pone cada check con IK de la mano sobre su casilla.
  - En el enfoque teclea, agarra el celular con IK y lo mete al cajón, y cierra la tapa de la laptop con la mano.
  - Con la campana se levanta, camina de perfil al sofá y se tira en él como un rey, con la corona `0% CULPA`.
  - Primerísimos planos: la cara del «uf», la cabeza humeante (CULPA ACUMULADA), la cara bajo las tareas, la cara en el silencio, la mano del check, la cara del enfoque y la tapa que se cierra.
  - Sacudida de cámara en el desplome, el reloj que cae, el latido, el drop, el 100 %, la campana y el golpe final.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–5.74 s | Salón de noche: entra arrastrando los pies, se desploma en el sofá, se seca el sudor; lista `[ 0 / 5 COMPLETADAS ]` | Pasos, golpe en el sofá (1.55 s), suspiro |
| 5.74–17.8 s | Póster Flip #1 crema: `TU JORNADA DE` «alto rendimiento», barras `15m / 40m / 120m`, el monigote sobre la CULPA | Golpe de póster, bloques, notificación |
| 17.8–21.55 s | Sofá de noche con el celular sobre la cara; «uf, estoy agotadísimo» | «Uf» |
| 21.55–36.1 s | Escritorio: `CANSADO DE TRABAJAR` → `EVITAR`, humo de culpa, el reloj `10 HORAS` aplasta `TAREA: 1 HR`, `CULPA ACUMULADA` | Swipes, tachón, humo, tictac, reloj que cae (29.9 s), latido |
| 36.1–43.91 s | Dormitorio: las tareas colgando, se sienta vacío, batería `VACÍO`; silencio seco | Corazón, alarma 07:00; −40 dB (43.20–43.88 s) |
| 43.91–45.9 s | Póster Flip #2 naranja: `¡GÁNATE EL DESCANSO!` | Drop |
| 45.9–54.1 s | Taller: 5 checks dorados de perfil, `100% HECHO`, `[ CULPA: 0% ]` | Pasos, 5 dings dorados (48.0–51.8 s), confeti |
| 54.1–64.0 s | Enfoque: `90:00 → 00:00`, el celular al cajón, `[ SIN PAUSITAS ]`, cierra la laptop | Temporizador, cajón, laptop |
| 64.0–74.0 s | La campana: el salón se inunda de oro, camina al sofá, corona `0% CULPA`, `90 MIN ENFOQUE TOTAL` / `PRIMERO SUDOR · LUEGO SOFÁ` | Campana limpia (64.0 s), pasos, golpe final (72.62 s) |

**Mezcla (QC sobre el MP4):** −12.8 LUFS integrados, pico −2.7 dBFS, voz (stem) −14.0 LUFS; música bajo la voz −27.6..−25.2 dB; la voz 8.1–9.3 dB por encima. SFX clave (pico): el reloj que cae 29.62 s (el silbido de caída; el impacto, en el evento 29.9 s), drop 43.92 s (43.91), campana 64.50 s (la cola de la campana con los pasos hacia el sofá; evento 64.0) y golpe final 72.63 s (72.62). Tamaño 96.5 MB.

```bash
cd s6_e08
npm install
python3 audio.py                      # voz -14 LUFS, música en dos tramos con silencio seco y drop, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 1.4,4.6,15.6,19.8,25.2,30.2,37.6,42.6,44.9,50.9,58.1,71.0
node render.cjs                       # -> output/s6_e08_ganate_el_descanso_es.mp4
python3 qc.py                         # ffprobe + mezcla + SFX clave + output/preview_s6_e08_es.jpg
```

## 64. Temporada 6 · E09: ¿«NO TE APOYAN»? ¡CAMBIA DE MESA! — T6 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s6_e09/`)

- **Archivos:**
  - Vídeo: `output/s6_e09_cambia_de_mesa_es.mp4` (67.5 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s6_e09_es.jpg`.
- **Voz:** `voces_t6/s6_e09_voz.mp3` (66.32 s) a −14 LUFS. Whisper colocó «Exacto» en 31.48 s; el análisis de energía lo sitúa en 30.94–31.42 s y así queda en `voz_palabras.json`.
- **Música:** «49 - Division Ruine - Carpenter Brut» [T6 Punk], en dos tramos.
  - Tramo A desde el inicio del archivo (el stomp arranca en el primer cuadro) hasta el silencio.
  - Tramo B cosido dentro del silencio, de modo que el bombo fuerte del 145.98 s del archivo cae justo en el drop (32.09 s, «¡No puedes volar con gente que ama la jaula!»).
  - Silencio seco de 30.10 a 30.92 s (−40 dB) entre «¿…se exigen de verdad?» y «Exacto.».
  - La voz queda siempre 8.2–9.0 dB por encima de la música (−27.6..−24.7 dB); pausas −17/−16 dB; último segundo −12.2 dB.
- **Ajuste a la voz real:**
  - El hueco real tras «de verdad» va de 30.08 a 30.92 s; el silencio seco queda en 30.10–30.92 s, como pedía el prompt.
  - El corte negro de `EXACTO.` entra en 30.92 s (la palabra suena en 30.94 s, el prompt decía 30.96 s).
  - La voz dice además «no des discursos» (44.38–45.3 s), que no estaba en el prompt: es la tercera ficha tachada (`ODIO`, `DRAMA`, `DISCURSOS`).
  - La silla retrocede en 45.75 s, con «Simplemente» (el prompt decía ~45.7 s y el SFX ~46 s).
- **Paleta:** carbón `#08090C`, rojo sangre `#E51C23`, cian eléctrico `#00E5FF`, crema `#F5F0E8` y oro `#FFB703`.
- **Tipografía póster:**
  - Gancho: globos `JAJAJA` sobre las cabezas de las 4 siluetas y el plano luminoso `MI META` sobre la mesa.
  - La alarma: la insignia tachada `[ SIN EXCUSAS ]`; etiquetas en serif cursiva sobre las manos del barro: «bromitas», «¿tú? jaja», «no te creas tanto», «bájale», «sé realista».
  - Póster Flip #1 crema: `TUS 5 PERSONAS` + serif «de esta semana»; cinco siluetas `#1 … #5` que se marcan `[ ✗ ]` en rojo una por una (y se vuelven grises), las preguntas `¿CONSTRUYEN TU FUTURO?` / `¿SE EXIGEN DE VERDAD?` y el sello `0 / 5`.
  - Corte negro: `EXACTO.` gigante con sombra roja y `0 DE 5`.
  - Póster Flip #2 rojo sangre: la jaula abierta de golpe y el pájaro dorado que sale disparado con estela de oro; `¡CAMBIA` / `DE MESA!` con sacudida.
  - La mesa de los chismes: globos `CHISMES` (rojo), `QUEJAS` (cian) y `FIESTAS` (oro); el contador `EN 2 AÑOS · DÍA 000 → 730` y el sello `IGUAL A ELLOS`; las fichas tachadas `ODIO`, `DRAMA`, `DISCURSOS`.
  - La mesa nueva: la lista `TUS 2 HORAS` con checks dorados (`LIBROS`, `PROYECTOS`, `GIMNASIOS`, `PERSONAS`) y el medidor `ESTÁNDAR` con la flecha que sube.
  - Cierre: `SIN DRAMA · SIN ODIO` (crema) / `CAMBIA DE MESA` (oro sobre barra roja).
- **Entornos 3D (reglas extra: ricos y en capas):**
  - **La mesa nocturna azul/gris:**
    - Azulejo gris azulado, vigas en el techo, la ventana a la ciudad de noche, el neón azul `SIEMPRE IGUAL`, la barra con botellas, la tele con estática, el póster «LUNES OTRA VEZ» y el tablero de dardos.
    - La mesa con latas, papas, cartas y celulares que brillan («jaja»); taburetes detrás, la silla del extremo y la silla del héroe (se desliza hacia atrás).
    - La lámpara colgante fría y la ALARMA roja del techo: cúpula que se enciende y dos haces que giran sobre la mesa (foco rojo giratorio).
    - El barro que crece bajo los pies del héroe (vapor y salpicadura) y 5 manos grises 3D (antebrazo, palma, cuatro dedos que se cierran y pulgar) que salen una a una.
    - La pared derecha con LA PUERTA: hoja abierta hacia la luz nueva (cian arriba, ámbar abajo) que se derrama por el suelo.
  - **La mesa nueva (cian/oro):** ventanal del amanecer con la ciudad que despierta, librero alto lleno, el neón `SUBE EL ESTÁNDAR`, la pizarra `PLAN · 2 AÑOS` (canvas en vivo: LEER → CREAR → ENTRENAR), la mesa de madera clara con filo de oro, pilas de libros, un libro abierto, el plano cian `PROYECTO`, la laptop `CAPÍTULO 7`, la maqueta, el rincón de pesas (rack con barra, mancuernas y banco), plantas, lámparas doradas y alfombra cian. Tres constructores luminosos (más grandes que el héroe): uno lee, otro teclea y otro hace curl con mancuernas.
  - **La escalera dorada:** 18 escalones de oro (textura kintsugi) con filo luminoso que se enciende al pisarlo, vigas diagonales y pasamanos de oro, el sol que asoma arriba, polvo de oro y la ciudad lejana al amanecer. Abajo, la plaza gris con el neón `PROMEDIO` y la multitud gris que camina en plano hacia él.
- **Física y cámara (reglas 7–9):**
  - En el gancho, de pie al final de la mesa, baja el plano luminoso y lo aplana con las dos manos (IK sobre el tablero); se endereza con «¿Y qué demonios esperabas?».
  - Se enciende en oro con «mejorar» (chispas); la alarma ciega a las siluetas, que se tapan los ojos.
  - En el barro se planta (se hunde 5 cm) y resiste mientras las manos grises lo intentan jalar.
  - En la mesa de los chismes está sentado al extremo (las piernas bajo el tablero); se vuelve gris con «en dos años» y recupera el color con «no los odies».
  - Con «Simplemente» empuja la silla hacia atrás, se levanta sereno con venas kintsugi doradas, da un paso hacia la cámara y sale caminando de perfil (4 pasos con IK) por la puerta hacia la luz.
  - En la mesa nueva, la mano baja y se apoya en el tablero (destello cian); con «el más pequeño del cuarto» mira hacia arriba a los constructores.
  - Sube de perfil la escalera: 11 pasos con IK, un pie en cada escalón; arriba, el puño al cielo.
  - Primerísimos planos: las manos sobre el plano, la cara que se enciende en oro, las manos del barro, la mano en la mesa nueva y la cara del «más pequeño».
  - Sacudida de cámara en la sirena, el barro, el jalón, `EXACTO`, el drop, la jaula, `IGUAL A ELLOS`, la silla, la mano y el golpe final.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–6.45 s | Mesa nocturna: 4 siluetas que se ríen (`JAJAJA`), el héroe aplana su plano `MI META` | Risas de la mesa |
| 6.45–13.9 s | Se enciende en oro; la alarma roja gira y ciega a las siluetas | Brillo, sirena corta (10.87 s) |
| 13.9–20.08 s | El barro y las manos grises con sus «bromitas»; `[ SIN EXCUSAS ]` | Barro, jalón, risas |
| 20.08–30.92 s | Póster Flip #1 crema: `TUS 5 PERSONAS`, cinco `[ ✗ ]`, `0 / 5`; silencio seco | Golpe de póster, 5 tajos (24.95–29.55 s); −40 dB (30.10–30.92 s) |
| 30.92–32.09 s | Corte negro: `EXACTO.` | Golpe seco (30.94 s) |
| 32.09–34.85 s | Póster Flip #2 rojo: la jaula abierta, el pájaro dorado, `¡CAMBIA DE MESA!` | Drop (32.09 s), la jaula, aleteo |
| 34.85–48.2 s | La mesa de los chismes: `CHISMES / QUEJAS / FIESTAS`, `EN 2 AÑOS`, `ODIO / DRAMA / DISCURSOS`; la silla, las venas de oro y la salida por la puerta | Staccato, contador, sello; silla (45.75 s), pasos, puerta |
| 48.2–58.2 s | La mesa nueva: la mano en el tablero, `TUS 2 HORAS`, `ESTÁNDAR`, los constructores | Mano en la mesa, pops, brillo |
| 58.2–67.5 s | La escalera dorada de perfil; la multitud gris al `PROMEDIO`; `SIN DRAMA · SIN ODIO` / `CAMBIA DE MESA` | Pasos de escalera, calidez, golpe final (66.05 s) |

**Mezcla (QC sobre el MP4):** −12.8 LUFS integrados, pico −1.4 dBFS, voz (stem) −14.0 LUFS; música bajo la voz −27.6..−24.7 dB; la voz 8.2–9.0 dB por encima. SFX clave (pico): `EXACTO` 31.01 s (evento 30.94), drop 32.12 s (32.09), la silla 46.18 s (el golpe al final del deslizamiento que empieza en 45.75) y golpe final 66.06 s (66.05). Tamaño 90.2 MB.

```bash
cd s6_e09
npm install
python3 audio.py                      # voz -14 LUFS, música en dos tramos con silencio seco y drop, SFX y subtítulos (falla si algo no cumple)
node render.cjs --stills 1.4,3.8,11.6,17.4,25.2,31.3,33.4,38.4,41.6,47.2,53.5,64.8
node render.cjs                       # -> output/s6_e09_cambia_de_mesa_es.mp4
python3 qc.py                         # ffprobe + mezcla + SFX clave + output/preview_s6_e09_es.jpg
```

## 65. Temporada 6 · E10 (GRAN FINAL): ¿«MAÑANA CAMBIO»? ¡MAÑANA NO EXISTE! — T6 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s6_e10/`)

- **Archivos:**
  - Vídeo: `output/s6_e10_manana_no_existe_es.mp4` (66.3 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s6_e10_es.jpg`.
- **Voz:** `voces_t6/s6_e10_voz.mp3` (65.11 s) a −14 LUFS; tiempos por palabra de Whisper, afinados con la energía de la voz, en `voz_palabras.json`.
- **Música:** «50 - Escape From Midwich Valley - Carpenter Brut» [T6 Punk], en dos tramos.
  - Tramo A desde el inicio del archivo hasta el silencio.
  - Tramo B cosido dentro del silencio, de modo que la explosión del 320.80 s del archivo cae justo en el drop (24.74 s, «¡Mañana no existe!»).
  - Silencio seco de 23.85 a 24.70 s (−40 dB) tras «…igual que hoy».
  - La voz queda siempre 8.1–8.2 dB por encima de la música (−27.0..−24.3 dB); pausas −17/−16 dB; último segundo −12.1 dB.
- **Ajuste a la voz real:**
  - Las 4 hojas del gancho caen con cada «Mañana…» real (0.04 / 2.02 / 3.14 / 4.68 s) y el sello `¡MENTIRA!` entra en 6.53 s.
  - La cadena revienta en 60.75 s, con «cadena» (el prompt decía ~59.5 s).
  - El golpe final cae en 64.95 s, con «excusas».
- **Paleta:** negro `#07070B`, rojo alarma `#FF1E27`, amarillo eléctrico `#FFE600`, violeta `#9D4EDD`, crema `#F5F0E8` y oro `#FFB703`.
- **Tipografía póster:**
  - Gancho crema: el reloj de pared que corre y las 4 hojas de calendario `MAÑANA` («empiezo la dieta», «entreno (sin falta)», «suelto el celular», «lanzo mi proyecto»), tachadas por el sello `¡MENTIRA!`.
  - El espejo: las etiquetas `YO DE MAÑANA` (violeta, sobre el reflejo) y `YO DE HOY` (amarillo), y el sello `= LA MISMA PERSONA`.
  - La capa: las fichas doradas `✓ GANAS`, `✓ DISCIPLINA`, `✓ CERO MIEDO` que se tachan y salen volando; el sello `SPOILER:` + `MISMA PEREZA`.
  - Póster Flip #1 rojo: la hoja `MAÑANA · algún día…` tachada y `¡MAÑANA / NO EXISTE!` en amarillo.
  - Póster Flip #2 crema: el cheque del «Banco de las promesas» a «Mi yo del futuro» (la firma se escribe sola), el sello `SIN FONDOS` y las manos con venas kintsugi que lo parten; detrás, la hoja `EL ÚNICO DÍA · HOY`.
  - La cadena: la cuenta regresiva `QUEDA DE ESTA HORA` y la lista `CIERRA LA PANTALLA` / `HAZ EL TRABAJO` / `CUMPLE LA PROMESA` con checks dorados.
  - Cierre: `MAÑANA NO EXISTE` (crema) / `ROMPE LA CADENA HOY` (amarillo sobre barra roja), lejos de la cabeza y del puño.
- **Entornos 3D (reglas extra: ricos y en capas):**
  - **El cuarto de la procrastinación (violeta/negro):**
    - La cama deshecha, el despertador `MAÑANA 07:00`, la mesa alta con la laptop (`MI PROYECTO · HOY`) y el celular que brilla.
    - La ventana a la ciudad de noche con luna, el neón `MAÑANA`, notas amarillas «mañana / el lunes / en enero / luego» por todas partes, el calendario de pared tachado, el librero, la caja `DISCIPLINA (sin abrir)`, cables, alfombra con anillos de neón, planta y lámpara.
    - El espejo de pie en la pared del fondo, con un nicho detrás donde vive el «yo de mañana»: idéntico, tirado en un puf con el celular.
    - La capa roja de superhéroe en el piso y el bloque `MAÑANA 100 KG` con la argolla de la cadena.
  - **El calendario infinito (cielo violeta/negro):** cientos de hojas `MAÑANA` flotando hasta el horizonte, más las tres cercanas `LUNES 7 · empiezo`, `PRÓXIMO MES 1 · ahora sí` y `ENERO 1 · año nuevo, yo nuevo`. Todas arden con un disolvente de píxeles y brasas. La meseta rota con rocas, columnas, hojas caídas, montañas y niebla; sube el monolito dorado `HOY` con reloj analógico (que gira y se clava en las 15:00) y pantalla LED roja `15:00`.
  - **La cima al amanecer:** la plataforma hexagonal de oro con la aguja, los eslabones rotos en el suelo, nubes, crestas y picos, el sol multicolor con rayos y banderas roja, violeta y amarilla.
- **Física y cámara (reglas 7–9):**
  - Ante el espejo se deja caer en el puf (el cuerpo sobre el asiento, sin atravesarlo) con el celular.
  - Acostado en la cama, se incorpora, salta con la capa, flota y cae sentado en el borde; la capa se desinfla en humo gris.
  - En la meseta estira la mano hacia «mañana», mira arder las hojas, señala el reloj y apoya la mano en el costado del monolito (IK sobre la superficie).
  - En la mesa alta: el celular bajo la mano, lo cierra de un golpe, teclea con las dos manos (IK en el teclado) y se endereza.
  - Con «Rompe» se gira hacia la argolla y jala hacia arriba: la cadena queda tensa a su lado, nunca sobre la cara; revienta el eslabón del medio (sale girando entre chispas), la mitad de la argolla cae y rebota en el piso, y la mitad de la muñeca oscila como péndulo.
  - Primerísimos planos: la cara del reflejo, la cara del héroe, el reloj del monolito, el celular y el teclado, y la cadena al reventar.
  - Sacudida de cámara en `¡MENTIRA!`, la capa, el `SPOILER`, el drop, las hojas que arden, el monolito, `SIN FONDOS`, el rasgón, el golpe a la pantalla, el reventón y el golpe final.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–7.62 s | Póster crema: el reloj que corre, 4 hojas `MAÑANA`, sello `¡MENTIRA!` | Hojas, tic-tac, sello (6.49 s) |
| 7.62–13.3 s | El espejo: el «yo de mañana» en el puf; `YO DE MAÑANA` / `YO DE HOY` / `= LA MISMA PERSONA` | Brillo del espejo, notificaciones |
| 13.3–23.85 s | La cama, la capa de superhéroe, las fichas doradas; `SPOILER: MISMA PEREZA` y la capa que se desinfla | Destello, checks, rayón de aguja, desinflado |
| 23.85–24.74 s | Silencio seco | −40 dB (23.85–24.70 s) |
| 24.74–25.95 s | Póster Flip #1 rojo: `¡MAÑANA NO EXISTE!` | Drop (24.74 s) |
| 25.95–41.5 s | El calendario infinito que arde; sube el monolito `HOY` a las 15:00; arden `LUNES`, `PRÓXIMO MES` y `ENERO` | Fuego, el monolito, campana, tres quemas |
| 41.5–48.3 s | Póster Flip #2 crema: el cheque, `SIN FONDOS`, las manos kintsugi lo parten: `HOY` | Firma, sello (44.12 s), rasgón |
| 48.3–52.42 s | La mano sobre el monolito: «la única hora garantizada es ESTA» | Golpe de la hora |
| 52.42–61.62 s | La mesa alta: cuenta regresiva, cierra la pantalla, teclea, la lista; la cadena revienta | Cadena tensa, golpe, teclado, reventón (60.75 s) |
| 61.62–66.3 s | La cima dorada al amanecer, el puño en alto; `MAÑANA NO EXISTE` / `ROMPE LA CADENA HOY` | Póster final, golpe final (64.95 s) |

**Mezcla (QC sobre el MP4):** −12.9 LUFS integrados, pico −2.8 dBFS, voz (stem) −14.0 LUFS; música bajo la voz −27.0..−24.3 dB; la voz 8.1–8.2 dB por encima. SFX clave (pico): `¡MENTIRA!` 6.40 s (el sello arranca en 6.49 s; evento 6.53), drop 24.76 s (24.74), la cadena 60.76 s (60.75) y golpe final 64.96 s (64.95). Tamaño 89.2 MB.

## 66. Temporada 7 · E01: ¿«SIN PROPÓSITO»? ¡SÍ SABES, PERO TE DA MIEDO! — T7 TOP, formato narrado de alto voltaje (español, 100 % original) (`s7_e01/`)

- **Archivos:**
  - Vídeo: `output/s7_e01_no_estas_perdido_es.mp4` (64.1 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s7_e01_es.jpg`.
- **Voz:** `voces_t7/s7_e01_voz.mp3` (62.90 s) a −14 LUFS; tiempos por palabra de Whisper en `voz_palabras.json`, corregidos a mano donde Whisper falló («fallar» 27.28 s, que no detectó, y «¡Exacto!» 30.94 s, que puso tarde).
- **Música:** «51 - Metamorphosis (Instrumental) - INTERWORLD» [T7 Top], en dos tramos.
  - Tramo A desde el golpe del 10.93 s del archivo hasta el silencio.
  - Tramo B cosido de modo que el siguiente drop del archivo (54.84 s) cae justo en el DROP (34.02 s, «¡No estás perdido!»).
  - Silencio seco de 30.35 a 30.90 s (−40 dB) antes de «¡Exacto!».
  - La voz queda siempre 8.2–8.4 dB por encima de la música.
- **Ajuste a la voz real:** las tres tarjetas se encienden con «hábito» (11.15 s), «conversación» (13.69 s) y «proyecto» (17.27 s); la bombilla estalla con «¡Exacto!» (30.94 s); la pirámide de 90 bloques se apila entre «difícil» y «seguidos» (48.96–50.51 s); el bloque `HOY` se asienta con «real» (58.72 s); el golpe final cae en 62.88 s.
- **Paleta:** negro `#08080D`, violeta `#9D4EDD`, amarillo eléctrico `#FFE600`, rojo alarma `#FF1E27`, crema `#F5F0E8` y oro `#FFB703`.
- **Tipografía póster:**
  - Gancho: el sello `DEJA EL TEATRO` y la etiqueta `LO QUE SÍ SABES` sobre la puerta iluminada.
  - Póster crema `SÍ SABES`: las tarjetas `[1] EL HÁBITO`, `[2] LA CONVERSACIÓN`, `[3] EL PROYECTO` (apagadas en gris hasta que la voz las nombra), cada una con su línea en serif cursiva.
  - Póster rojo: `NO TE FALTA / CLARIDAD` (tachada) → `¡TE FALTA / CORAJE!` en amarillo sobre losa negra, con sacudida.
  - El contrato dorado con la cláusula en serif y el sello rojo `GARANTÍA: 0% FALLO`; el reloj rojo de 5 segundos que cuenta 5 → 0.
  - `EXACTO.` gigante en amarillo cuando estalla la bombilla.
  - Póster Flip #1 rojo: la brújula plana que se clava y `¡NO ESTÁS / PERDIDO, / ESTÁS / COBARDE!`.
  - La lupa: las fichas `✓ NO DUELE`, `✓ NO TE EXPONE`, `✓ NADIE TE JUZGA` y el sello `BUSCAR = ESCONDERTE`.
  - La obra: el contador `DÍA 01 → DÍA 90` mientras se apila la pirámide.
  - Póster Flip #2 amarillo y negro: `REGLA DE HOY` / `DEJA DE ENCONTRARTE` (tachado rojo) / `EMPIEZA A` / `CONSTRUIRTE` en losa negra, con bloquecitos dorados apilándose.
  - Cierre: `DEJA EL TEATRO` (crema) / `CONSTRÚYETE HOY` (negro sobre barra amarilla), lejos de la cabeza y del puño.
- **Entornos 3D (reglas extra: ricos y en capas):**
  - **El teatro:** escenario de tablas con candilejas, proscenio dorado con escudo `T7`, telón principal de terciopelo rojo que se abre en el gancho, cortinas laterales recogidas y bambalina con borlas; telón de fondo pintado (cielo violeta con estrellas), luna, nubes y árboles de cartón con sus puntales; la tramoya con varas de luces, cuerdas, sacos de arena, escalera y «luz fantasma»; baúles `UTILERÍA` / `FRÁGIL` / `ACTO III` y perchero de vestuario; la platea en sombra.
    - La brújula gigante sobre su trípode (la aguja gira loca y se clava hacia la puerta), la puerta iluminada con el neón `SALIDA` y la flecha de neón en el piso.
    - El contrato dorado y el reloj de 5 s que bajan de la tramoya, la bombilla gigante que cuelga de su cable, la lupa de papel crema «buscando mi pasión», la follow-spot y los reflectores que barren el escenario.
  - **La obra al amanecer:** terreno de tierra con losa de cimentación y varillas, grúa torre, andamios, sacos de cemento, carretilla, conos, vallas con balizas, el cartel `OBRA EN CONSTRUCCIÓN · responsable: TÚ`, el palé con los bloques que esperan y el skyline; el sol sale mientras se construye.
    - La pirámide de 90 bloques dorados con vetas kintsugi (rótulos `DÍA 1 / 30 / 60 / 90`) y el neón `90 DÍAS`.
- **Física y cámara (reglas 7–9):**
  - El actor «perdido» con los brazos al cielo, se encoge de pánico ante la puerta y se lleva la mano a la frente bajo la follow-spot.
  - Señala a cámara con «¡Rápido!», lee el contrato que baja (se mece hasta quedar quieto) y mira el reloj.
  - Congelado en el silencio bajo la bombilla; con «¡Exacto!» se enciende a tope entre chispas y él se toca la cabeza.
  - Agachado detrás de la lupa, solo asoma la cabeza por el borde del aro y se encoge cada vez que pasa un reflector.
  - Acostado boca arriba en la tierra; de rodillas en el palé, las manos con venas de oro agarran el bloque por su cara (IK sobre la superficie, el actor por delante del bloque), se levanta y lo alza sobre la cabeza mientras los 90 bloques caen en su lugar uno a uno.
  - En la cima, de pie sobre el bloque de la izquierda, baja el bloque `HOY` y lo asienta sobre el `DÍA 90` (las manos siguen la cara del bloque hasta soltarlo) y alza el puño.
  - Primerísimos planos: el sello del contrato, el reloj de 5 s, la cara asomada tras la lupa, las manos en el bloque y el bloque `HOY`.
  - Sacudida de cámara en la brújula clavada, el pánico, `CORAJE`, el sello, `¡EXACTO!`, el drop, `COBARDE`, la pirámide, `CONSTRUIRTE`, el bloque `HOY` y el golpe final.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–10.0 s | El teatro: se abre el telón; la brújula se clava hacia la puerta `SALIDA`; `DEJA EL TEATRO`, `LO QUE SÍ SABES`; la mano en la frente bajo la follow-spot | Telón, trinquete, clavada, golpe de pánico, foco |
| 10.0–20.08 s | Póster crema: `SÍ SABES` y las tres tarjetas que se encienden | Pops de las tarjetas |
| 20.08–23.15 s | Póster rojo: `CLARIDAD` tachada → `¡TE FALTA CORAJE!` | Tachón, golpe |
| 23.15–30.35 s | El contrato dorado baja: `GARANTÍA: 0% FALLO`; el reloj de 5 s | Papel, sello, tic-tac |
| 30.35–30.90 s | Silencio seco bajo la bombilla apagada | −40 dB |
| 30.90–34.02 s | La bombilla estalla: `EXACTO.` | Chispazo (30.94 s) |
| 34.02–36.3 s | Póster Flip #1 rojo: `¡NO ESTÁS PERDIDO, ESTÁS COBARDE!` | Drop (34.02 s) |
| 36.3–43.95 s | La lupa de papel y los reflectores; `✓ NO DUELE…`, `BUSCAR = ESCONDERTE` | Papel, barridos |
| 43.95–51.55 s | La obra: acostado → las manos de oro agarran el bloque → la pirámide de 90 días | Agarre, 90 bloques |
| 51.55–55.15 s | Póster Flip #2: `DEJA DE ENCONTRARTE / EMPIEZA A CONSTRUIRTE` | Flip, tachón, golpe |
| 55.15–64.1 s | La cima al amanecer: el bloque `HOY`, el puño; `DEJA EL TEATRO` / `CONSTRÚYETE HOY` | Bloque (58.77 s), póster final, golpe final (62.88 s) |

**Mezcla (QC sobre el MP4):** −13.8 LUFS integrados, pico −2.3 dBFS, voz (stem) −14.0 LUFS; música bajo la voz −26.8..−25.8 dB; la voz 8.2–8.4 dB por encima; último segundo −12.0 dB. SFX clave (pico): drop 34.03 s (34.02), `CONSTRUIRTE` 54.68 s (54.68) y golpe final 62.89 s (62.88); el chispazo de «¡Exacto!» arranca en 30.94 s (el pico medido, 30.65 s, es el último tic del reloj de 5 s). Tamaño 86.1 MB.

## 67. Temporada 7 · E02: ¿«MEJOR EQUIPO»? ¡GÁNATELO PRIMERO! — T7 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s7_e02/`)

- **Archivos:**
  - Vídeo: `output/s7_e02_equipo_caro_ganatelo_es.mp4` (73.7 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s7_e02_es.jpg`.
- **Voz:** `voces_t7/s7_e02_voz.mp3` (72.50 s) a −14 LUFS; tiempos por palabra de Whisper en `voz_palabras.json`.
- **Música:** «31 - The Rebel Path Cello - Cyberpunk 2077» [T5 Punk], en dos tramos.
  - Tramo A cosido para que el drop del archivo (118.90 s) caiga justo en el DROP (37.98 s, «¡Despierta!»).
  - Tramo B cosido para que el siguiente drop del archivo (186.54 s) caiga en la REGLA DE ACERO (50.24 s).
  - Silencio seco de 48.85 a 50.20 s (−40 dB) después de «¡es el HAMBRE!».
  - La voz queda siempre 8.1–9.8 dB por encima de la música.
- **Ajuste a la voz real:** la claqueta chasquea con «¡Claro!» (4.20 s); los sellos `0 KM`, `2 PÁGS` y `0 AUDIOS` caen con «kilómetro» (16.47 s), «páginas» (20.38 s) y «audio» (24.13 s); el contador `ILUSIÓN` se cae a `ERROR` con «procrastinación» (35.56 s); el logo crece entre «herramienta» y «hambre» (46.33–48.68 s); las 10 entregas se marcan una por sílaba entre 61.01 y 64.67 s; el golpe final cae en 72.34 s.
- **Paleta:** negro carbón `#08090D`, rojo señal `#EC1D16`, cian neón `#00E5FF`, amarillo peligro `#FFE600`, crema `#F5F0E8` y oro kintsugi `#FFB703`.
- **Tipografía póster:**
  - El sello crema `«¿VERDAD, DIRECTOR?»` en serif cursiva roja; las etiquetas de precio `$ 45.000` (la cámara de cine), `$ 3.000` (la laptop) y `DE REVISTA`.
  - Póster crema `MÍRATE BIEN`: tres tarjetas que entran deslizándose: los tenis con la etiqueta `$200` y telarañas (`0 KM`), la libreta dorada `PREMIUM` casi en blanco (`2 PÁGS`), el micrófono de estudio contra el celular que espera (`0 AUDIOS`).
  - Póster Flip #1 rojo: `¿QUIERES EL / DISFRAZ / DE PROFESIONAL` y la losa `ANTES DEL TRABAJO DE NOVATO?`; luego la tarjeta de crédito gigante `PROCRASTINADOR PRO · GOLD` que se desliza dos veces por el lector, la barra `ILUSIÓN: 99%` que se cae a `ERROR`, el contador fijo `[ AVANCE REAL: 0% ]` y el sello `PROCRASTINACIÓN`.
  - El taller: una ficha a la vez `✓ BASURA PRESTADA`, `✓ MALA LUZ`, `✓ RUIDO DE FONDO`, `✓ MIL ERRORES`.
  - Póster Flip #2 amarillo y negro: `REGLA DE ACERO` / `GÁNATE` / `EL EQUIPO CARO` / `CON RESULTADOS` / `DEL BARATO` y la losa negra `30 DÍAS · 10 ENTREGAS · SOLO LO QUE YA TIENES`.
  - Primerísimo plano de la mano: la tabla `ENTREGAS n/10` que se marca 1 → 10 ✓ y el sello `GANADO ✓`.
  - Cierre: `GÁNATE EL EQUIPO` (crema) / `USA LO QUE TIENES HOY` (amarillo sobre barra roja), por encima del puño.
- **Entornos 3D (reglas extra: ricos y en capas):**
  - **El estudio de lujo exagerado:** piso negro brillante, ciclorama cian curvo, neones `ON AIR` y `¡ACCIÓN!`.
    - La cámara de cine gigante sobre cabeza fluida y dolly con ruedas (parasol, anillos cromados, cristal cian, piloto rojo que parpadea, monitor `4K RAW`).
    - La silla `DIRECTOR`, el escritorio blanco de revista con dos monitores, laptop, lámpara de diseño y planta; tres softboxes cian/rojos que se encienden en cadena, el aro de luz, cables por el piso, maletas de vuelo `PRO` / `LENS` y conos de luz con polvo.
  - **El taller humilde:** garaje de ladrillo con lámina corrugada, piso de cemento agrietado y vigas; UNA bombilla desnuda que se mece y parpadea.
    - La mesa hecha con una puerta vieja sobre caballetes, el celular barato con la pantalla rajada (`REC`, contador y la silueta del creador) sobre una pila de libros, la lata como micrófono, hojas de guion tachadas.
    - Tablero de herramientas, repisa con frascos, cajas `PRESTADO` / `FRÁGIL` / `CABLES`, balde, escalera, el bote de basura desbordado y las bolas de papel de los mil errores.
    - El logo de su obra en la pared (aro cian, botón de play amarillo y `HAMBRE` en neón) que crece de pequeño a gigante.
    - En el cierre, la cámara dorada ganada sobre su trípode dorado.
- **Física y cámara (reglas 7–9):**
  - El «director» alza la claqueta vacía (`ESCENA: — / TOMA: 0`), la chasquea en «¡Claro!», señala la cámara de cine y luego el escritorio.
  - En el taller crea frente al celular (las manos se mueven rápido), le habla, lanza la bola de papel mientras llueven los errores del techo y alza el puño con «¡HAMBRE!»; en el silencio la bombilla se apaga y solo brillan sus venas de oro.
  - En el cierre, de pie junto a la cámara dorada, señala «¡arráncalo hoy!» y alza el puño con «sígueme».
  - Primerísimos planos: el objetivo de la cámara de cine, la pantalla del celular barato (con el creador detrás), la cara en el silencio y la mano kintsugi que agarra el celular y, por *match cut*, la cámara dorada.
  - Sacudida de cámara en la claqueta, el drop, la bombilla que falla, el ruido de fondo, los mil errores, `HAMBRE`, los pósters, las 10 entregas, el puño y el golpe final.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–10.76 s | El estudio de lujo: luces en cadena, la claqueta, el objetivo de la cámara de cine (`$ 45.000`), el escritorio de revista; `«¿VERDAD, DIRECTOR?»` | Flashes, claqueta (4.20 s), zoom, sello |
| 10.76–26.98 s | Póster crema `MÍRATE BIEN`: tenis `0 KM`, libreta `2 PÁGS`, micrófono `0 AUDIOS` | Pops de tarjetas, sellos |
| 26.98–37.98 s | Póster Flip #1 rojo: `DISFRAZ DE PROFESIONAL`; la tarjeta de crédito, `[ AVANCE REAL: 0% ]`, `PROCRASTINACIÓN` | Flip, deslizadas, caja registradora (34.06 s), chicharra |
| 37.98–48.85 s | El taller humilde: crea con el celular barato bajo la bombilla que parpadea; llueven los errores; el logo crece; `¡HAMBRE!` | DROP (37.98 s), zumbido, chispazos, papeles |
| 48.85–50.24 s | Silencio seco: la bombilla se apaga, solo brillan las venas de oro | −40 dB |
| 50.24–60.6 s | Póster Flip #2: `REGLA DE ACERO … 30 DÍAS · 10 ENTREGAS` | Golpe metálico (50.24 s), sellos |
| 60.6–66.2 s | Primerísimo plano de la mano: 1 → 10 ✓ y *match cut* a la cámara dorada (`GANADO ✓`) | Diez checks dorados, brillo |
| 66.2–73.7 s | El taller con la cámara dorada: señala, el puño; `GÁNATE EL EQUIPO` / `USA LO QUE TIENES HOY` | Póster final, golpe final (72.34 s) |

**Mezcla (QC sobre el MP4):** −13.3 LUFS integrados, pico −3.4 dBFS, voz (stem) −14.0 LUFS; música bajo la voz −27.8..−23.9 dB; la voz 8.1–9.8 dB por encima; último segundo −12.1 dB. SFX clave (pico): claqueta 4.20 s (4.20), drop 38.00 s (37.98), golpe metálico de la REGLA 50.25 s (50.24) y golpe final 72.36 s (72.34). Tamaño 95.7 MB.

## 68. Temporada 7 · E03: ¿«COMPARÁNDOTE»? ¡TE ENVENENAS CON FOTOS FALSAS! — T7 TOP, formato narrado de alto voltaje (español, 100 % original) (`s7_e03/`)

- **Archivos:**
  - Vídeo: `output/s7_e03_comparacion_fotos_falsas_es.mp4` (73.8 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s7_e03_es.jpg`.
- **Voz:** `voces_t7/s7_e03_voz.mp3` (72.58 s) a −14 LUFS; tiempos por palabra de Whisper en `voz_palabras.json`.
- **Música:** «52 - The Perfect Girl (Instrumental) - Mareux» [T7 Top], en dos tramos.
  - Tramo A desde el inicio del archivo.
  - Tramo B cosido para que la elevación del archivo (98.60 s) caiga justo en el DROP (36.02 s, «¡Estás comparando…!»).
  - Silencio seco de 30.25 a 31.10 s (−40 dB) después de «¿en qué mejoró tu vida real?».
  - La voz queda siempre 8.0–9.2 dB por encima de la música.
- **Ajuste a la voz real:** el humo sale del teléfono con «veneno» (6.40 s); la etiqueta `[ ALQUILADO · $199/HR ]` cuelga con «alquilado» (12.45 s); el cuaderno `METAS` se cierra con «metas» (15.13 s); el Flip #1 entra en 19.12 s y el interruptor `METAS` pasa a `OFF` con «foto falsa» (20.78 s); la lámpara de interrogatorio cae con «¡Rápido!» (23.67 s); el impacto seco de «¡En NADA!» cae en 31.12 s; las 10 cuentas se dejan de seguir una a una entre 53.59 y 56.45 s; la cinta de meta se rompe con «carrera» (68.06 s); el golpe final cae en 72.62 s.
- **Paleta:** negro profundo `#07070C`, magenta ácido `#FF006E`, cian eléctrico `#00E5FF`, rojo alarma `#FF1E27`, crema `#F5F0E8` y oro kintsugi `#FFB703`.
- **Tipografía póster:**
  - Póster crema `MÍRATE EL VENENO QUE TE METES`: el matraz de veneno con la etiqueta `♥ LIKES` y la calavera; el post `@vida.perfecta19` (`19 AÑOS`, ♥ 98.7K, `#rico #19años #mindset`) con la etiqueta roja colgando `[ ALQUILADO · $199/HR ]`.
  - Póster Flip #1 magenta: `¡TE ARRUINASTE LA SEMANA POR UNA` / `FOTO FALSA` / `3 SEGUNDOS` y el interruptor `METAS` que pasa a `OFF`.
  - Póster oscuro `¡EN NADA!`: la batería que cae de 100 % a 0 % y las etiquetas `ENERGÍA`, `ENFOQUE` y `GANAS` tachadas en rojo, con el sello `SIN GANAS`.
  - En el *backstage*: `TU CAPÍTULO 1` sobre él, el sello `DEUDAS`, `FRACASOS` e `INICIO PAGADO`.
  - Póster Flip #2 crema: `LIMPIEZA n/10` / `HOY MISMO` y la lista de 10 cuentas (`@lujo.diario`, `@cuerpo.filtro`, `@millonario19`…) que pasan de `[ DEJAR DE SEGUIR ✗ ]` a `ELIMINADA ✓`.
  - Pista: la sombra lleva `HACE 30 DÍAS` y él `+1% HOY`.
  - Cierre: `TÚ vs TÚ HACE 30 DÍAS` (crema) / `JUEGA TU PROPIO PARTIDO` (blanco sobre barra magenta).
- **Entornos 3D (reglas extra: ricos y en capas):**
  - **El cuarto tóxico:** piso de madera, alfombra, tiras de neón magenta/cian, ventana a la ciudad de noche, pósters `LUJO` y `#MINDSET`, el neón `LIKE ♥`, el contador LED `COMPARACIONES` que no para de subir y el reloj que gira.
    - El sofá, la mesita, la lámpara de pie y la planta; el escritorio con la laptop, la lámpara de escritorio, el cuaderno dorado `METAS 2026` cuya tapa se cierra, el bote de basura y la lámpara de interrogatorio que baja del techo.
  - **El *backstage* del cartel:** por delante, el cartel luminoso `vida perfecta` (atardecer, palmeras, coche, figura posando, ♥ 98.4K) con marquesina de bombillas y el neón `CAPÍTULO 20 · FILTRO`.
    - Por detrás: el triplay, los listones y los tirantes, sacos de arena, facturas rojas pegadas (`PRÉSTAMO -$20.000 IMPAGO`, `LEASING AUTO $199/H DEUDA`, `ALQUILER VENCIDO`, `MOROSO`), la pila `FRACASO`, la caja `PROYECTOS FALLIDOS`, el trofeo, la bolsa de dinero `PAGÓ: PAPÁ`, trípodes de luz, la cámara en su trípode y cajas de producción.
  - **La pista:** tartán con carriles y marcas `DÍA`, gradas, anuncios (`TÚ vs TÚ`, `+1% HOY`, `JUEGA TU PARTIDO`), reflectores magenta/cian, seis pantallas con *feeds* ajenos que se apagan con «¡Apaga!» y el arco `META: TU CARRERA` con la cinta y el marcador LED.
- **Física y cámara (reglas 7–9):**
  - En el cuarto, tose con el humo, cierra el cuaderno, camina **de perfil** hasta el sofá y se deja caer; en el interrogatorio mira hacia la lámpara.
  - En el *backstage* camina por detrás del cartel y traga saliva; la cámara orbita **de perfil** desde el cartel perfecto hasta los soportes, las deudas y la bolsa de dinero.
  - En la pista corre **de perfil** contra su sombra gris `HACE 30 DÍAS`, la alcanza con «uno por ciento» y la adelanta con «vas ganando», con el aura kintsugi dorada y cian; rompe la cinta con «carrera» y alza el brazo en el cierre.
  - Primerísimos planos: la cara entre el humo, el cuaderno `METAS`, la cara bajo la lámpara en el silencio, la batería de energía, su cara de frente a la bolsa de dinero y la carrera hombro con hombro con la sombra.
  - Sacudida de cámara en el Flip #1, «¡Rápido!», «¡En NADA!», el drop, los filtros, el Flip #2, «vas ganando», «¡Apaga!», la cinta, «sígueme» y el golpe final.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–5.95 s | El cuarto tóxico: abre el teléfono y sale el humo venenoso magenta/verde hacia su cara | Humo, zumbido |
| 5.95–13.45 s | Póster crema: el matraz de veneno; el post `@vida.perfecta19` y la etiqueta `[ ALQUILADO · $199/HR ]` | Flip, likes, obturador, etiqueta (12.70 s) |
| 13.45–19.12 s | El cuarto: se siente basura, cierra el cuaderno `METAS`, camina de perfil al sofá; el reloj gira | Papel, tapa, pasos, tictac, sofá |
| 19.12–23.6 s | Póster Flip #1 magenta: `FOTO FALSA / 3 SEGUNDOS`, `METAS` → `OFF` | Flip, golpe, interruptor |
| 23.6–30.25 s | El interrogatorio: cae la lámpara; `¿EN QUÉ MEJORÓ TU VIDA REAL?` | Golpe, lámpara, conteo |
| 30.25–31.10 s | Silencio seco bajo la lámpara | −40 dB |
| 31.08–36.02 s | Póster oscuro `¡EN NADA!`: la batería cae a 0 %; `ENERGÍA`, `ENFOQUE`, `GANAS` tachadas | Impacto seco (31.12 s), descarga, batería muerta |
| 36.02–51.06 s | El *backstage*: el cartel `CAPÍTULO 20 · FILTRO` por delante y, por detrás, soportes, `DEUDAS`, `FRACASOS`, la bolsa `PAGÓ: PAPÁ` | DROP (36.02 s), filtro, sellos, monedas, trago |
| 51.06–57.4 s | Póster Flip #2 crema: `LIMPIEZA HOY MISMO`, 10 cuentas `[ DEJAR DE SEGUIR ✗ ]` → `ELIMINADA ✓` | Flip, diez clics de *unfollow* |
| 57.4–69.3 s | La pista: corre contra la sombra `HACE 30 DÍAS`, la adelanta con `+1% HOY`; se apagan las pantallas; rompe la cinta | Zancadas, sello 30, adelanta, apagón, cinta (68.06 s) |
| 69.3–73.8 s | En la meta, el brazo en alto: `TÚ vs TÚ HACE 30 DÍAS` / `JUEGA TU PROPIO PARTIDO` | Póster final, golpe final (72.62 s) |

**Mezcla (QC sobre el MP4):** −13.3 LUFS integrados, pico −2.3 dBFS, voz (stem) −14.0 LUFS; música bajo la voz −26.8..−24.4 dB; la voz 8.0–9.2 dB por encima; último segundo −12.0 dB. SFX clave (pico): impacto de «¡En NADA!» 31.14 s (31.12), drop 36.04 s (36.02), cinta de meta 68.35 s (68.06) y golpe final 72.64 s (72.62). Tamaño 98.2 MB.

## 69. Temporada 7 · E04: ¿«FIN DE SEMANA LIBRE»? ¡TIRAS 100 DÍAS AL AÑO! — T7 TOP, formato narrado de alto voltaje (español, 100 % original) (`s7_e04/`)

- **Archivos:**
  - Vídeo: `output/s7_e04_fin_de_semana_100_dias_es.mp4` (75.5 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s7_e04_es.jpg`.
- **Voz:** `voces_t7/s7_e04_voz.mp3` (74.28 s) a −14 LUFS; tiempos por palabra de Whisper en `voz_palabras.json`.
- **Música:** «53 - Lovely Bastards (Instrumental) - ZWE1HVNDER» [T7 Top], en tres tramos.
  - Tramo A desde el inicio del archivo.
  - Tramo B cosido para que la elevación del archivo (99.20 s) caiga justo en el DROP (36.25 s, «¿Cómo diablos…?»).
  - Tramo C fundido en 41.01 s para que el segundo golpe (76.85 s del archivo) caiga con el borrador (41.46 s).
  - Silencio seco de 35.50 a 36.22 s después de «¡a la basura!».
  - La voz queda siempre 8.1–8.6 dB por encima de la música.
- **Ajuste a la voz real:** los tres pasos del letrero `AÑO` con cada vuelta (0.90 / 3.27 / 5.64 s); el sello `CAMPEÓN DEL CÍRCULO` con «campeón» (5.34 s); los cuatro bloques LUN–JUE con cada paso (9.53–14.49 s) y la pose de dios en 15.25 s; el reloj `18:00` con «seis» (16.91 s); el derrumbe de los bloques con «domingo» (20.30 s); el sello `DÍA 0` con «cero» (25.26 s); el conteo hasta 100 con «cien» (32.48 s); el borrador entra con «borrar» (41.89 s) y él lo agarra con «cinco» (44.17 s); el empujón con «viernes» (52.30 s); el ascenso dorado de ocho pasos entre 62.32 y 67.64 s; el golpe final cae en 73.84 s.
- **Paleta:** carbón `#08090C`, verde neón `#00FF85`, rojo sangre `#E51C23`, naranja fuego `#FF5E00`, crema `#F5F0E8` y oro `#FFB703`.
- **Tipografía póster:**
  - Póster oscuro `VIERNES`: el reloj LED `18:00` / `A LAS 6 DE LA TARDE` y la tarjeta `ME LO MEREZCO`.
  - Póster crema `SACA LA CUENTA, genio.`: el calendario de 52 semanas con los SÁB/DOM en rojo, `104 DÍAS DE FIN DE SEMANA`, `≈30 % DE TU AÑO`, el contador hasta `100 DÍAS ENTEROS` y el bote `A LA BASURA`, que se oscurece en el silencio.
  - Póster Flip #1 rojo: `¿CÓMO DIABLOS?`, el marcador `TÚ 0 – 100 DÍAS`, el pastel `LUN-VIE` / `30 % SÁB+DOM` y el sello `1/3 EN TU CONTRA`.
  - Póster Flip #2 crema: `REGLA INTELIGENTE` / `para este fin de semana:` / `DISFRUTA`, las tarjetas `1 COMIDA ✓` y `1 SALIDA ✓`, y `48 HORAS DE DESCONTROL` tachado.
  - Etiquetas: `SIN DINERO` / `SIN SUEÑO` / `HINCHADO DE BASURA`, `OTRA VEZ`, `CUEVA` y `ROBOT SIN VIDA` tachados, `CELEBRAR ✓`, el sello `AUTODESTRUIRTE ✗`, la lista `✓ SUEÑO` / `✓ AGUA` / `✓ 1 HÁBITO SAGRADO`, `LUNES = AVANZAR` y `NO RECONSTRUIR`.
  - Cierre: `PROTEGE TUS 100 DÍAS` (crema) / `DISFRUTA SIN DESTRUIRTE` (negro sobre barra verde neón).
- **Entornos 3D (reglas extra: ricos y en capas):**
  - **La pista circular:** anillo de tartán con bordes de neón, isla central con la flecha ↻, el letrero LED `AÑO` que cuenta las vueltas, la pared curva de anuncios, gradas escalonadas y una cercha con 16 focos.
  - **La escalera de la semana:** la tira de película gigante al fondo con fotogramas `LUN`…`DOM` (los del fin de semana, `BORRADO`), andamios con neones, el proyector con su haz, los bloques LUN–VIE que se iluminan al pisarlos y caen hacia atrás el domingo, la basura (pizza, latas, papas, cartera `$0`), la baldosa `DÍA 0` y, al final, los siete bloques dorados con `SÁB` y `DOM` `SAGRADO`, los iconos ☾ / H₂O / ★ y la `CIMA` con la bandera `PROGRESO`.
  - **La mesa de dibujo:** papel milimetrado, mesa de madera, bocetos, el lápiz gigante, la regla, el sacapuntas con virutas, la taza, el flexo y los cinco pisos dorados LUN–VIE que el borrador rojo `SÁB · DOM` intenta borrar.
- **Física y cámara (reglas 7–9):**
  - En la pista corre **de perfil** en círculos; en la escalera sube bloque a bloque con el pie de apoyo y el de arrastre en cada escalón, posa de dios, se derrumba con los bloques y queda tirado en el suelo.
  - En la mesa forcejea con el borrador desde el lado, lo celebra y lo empuja fuera; en el ascenso final sube los ocho bloques dorados con las venas de oro y alza el brazo en la cima.
  - Primerísimos planos: la cara en la pista, el pie sobre el bloque, la cara en el suelo, el sello `DÍA 0`, la cara contra el borrador y la cara en el ascenso dorado.
  - Sacudida de cámara en el derrumbe, `DÍA 0`, el drop, el borrador, el agarre, el empujón, el Flip #2, la cima, «sígueme» y el golpe final.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–6.55 s | La pista circular: corre en círculos, el letrero `AÑO` cuenta las vueltas; `CAMPEÓN DEL CÍRCULO` | Zancadas, tres pasos de año |
| 6.55–16.0 s | La escalera: sube LUN–JUE paso a paso con la tira de película detrás; pose de dios | Proyector, subida, checks, «dios» |
| 16.0–19.85 s | Póster oscuro `VIERNES`: el reloj `18:00` y `ME LO MEREZCO` | Flip, reloj, suspiro |
| 19.85–26.8 s | La escalera: los bloques caen, él en el suelo entre la basura; `DÍA 0`, `OTRA VEZ` | Derrumbe, caída, basura, zumbador |
| 26.8–36.25 s | Póster crema `SACA LA CUENTA`: calendario, `≈30 %`, `100 DÍAS A LA BASURA`; silencio seco | Flip, lápiz, conteo, −40 dB |
| 36.25–41.46 s | Póster Flip #1 rojo: `¿CÓMO DIABLOS?`, marcador y pastel, `1/3 EN TU CONTRA` | DROP (36.25 s), silbato, marcador |
| 41.46–53.55 s | La mesa de dibujo: el borrador `SÁB · DOM` borra la semana; lo agarra, `CUEVA` / `ROBOT SIN VIDA`, `CELEBRAR ✓`, lo empuja | 2.º drop (41.46 s), borrador, agarre, forcejeo, empujón |
| 53.55–61.75 s | Póster Flip #2 crema: `REGLA INTELIGENTE`, `1 COMIDA ✓`, `1 SALIDA ✓`, `48 HORAS` tachado | Flip, una, cruz |
| 61.75–71.0 s | El ascenso dorado: `✓ SUEÑO`, `✓ AGUA`, `✓ 1 HÁBITO SAGRADO`, `SÁB`/`DOM` `SAGRADO`, `LUNES = AVANZAR`, la `CIMA` | Subida de oro, cima |
| 71.0–75.5 s | En la cima, el brazo en alto: `PROTEGE TUS 100 DÍAS` / `DISFRUTA SIN DESTRUIRTE` | Póster final, golpe final (73.84 s) |

**Mezcla (QC sobre el MP4):** −13.0 LUFS integrados, pico −1.1 dBFS, voz (stem) −14.0 LUFS; música bajo la voz −26.7..−24.0 dB; la voz 8.1–8.6 dB por encima; último segundo −11.9 dB. SFX clave (pico): drop 36.26 s (36.25), 2.º drop 41.47 s (41.46), agarre 43.61 s (44.17) y golpe final 73.85 s (73.84). Tamaño 98.5 MB.

## 70. Temporada 7 · E05: ¿«DICES SÍ A TODO»? ¡APRENDE A DECIR NO! — T7 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s7_e05/`)

- **Archivos:**
  - Vídeo: `output/s7_e05_aprende_a_decir_no_es.mp4` (74.5 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s7_e05_es.jpg`.
- **Voz:** `voces_t7/s7_e05_voz.mp3` (73.30 s) a −14 LUFS; tiempos por palabra de Whisper en `voz_palabras.json` (el último tramo corregido a mano: «y empieza a decir que no hoy»).
- **Música:** «39 - Roller Mobster - Carpenter Brut» [T5 Punk], en tres tramos.
  - Tramo A desde 14.79 s del archivo, con el ritmo frenético desde el primer cuadro.
  - Tramo B cosido para que la entrada brutal del archivo (45.80 s) caiga justo en el DROP (36.94 s, «¡No viniste a este mundo…!»).
  - Tramo C: la misma entrada vuelve a caer con «¡No puedo!» (53.60 s), tras un corte seco de 53.25 a 53.56 s.
  - Silencio seco de 30.62 a 31.66 s antes de «¿A qué le estás diciendo que no?».
  - La voz queda siempre 7.9–9.7 dB por encima de la música.
- **Ajuste a la voz real:** el sello `TAPETE FAVORITO` con «tapete» (4.56 s); los tres cortes del pastel-reloj `FAVOR`, `PLAN QUE ODIAS` y `QUEJAS 2 HRS` con cada «sí» (11.85 / 13.95 / 17.05 s); la migaja `[ TUS METAS ] 0 %` con «metas» (20.16 s); el portazo con «día» (22.48 s); el botón verde `SÍ` y el interruptor rojo en el silencio (31.75 s); los letreros dorados se apagan con «futuro», «tiempo», «paz» y «respeto» (32.07–35.47 s); el anillo `LÍMITE` con «límite» (46.26 s) y las siluetas falsas se disuelven una a una; `REAL ✓` con «real» (47.54 s); el yunque de `NO PUEDO` en 53.60 s y el punto rojo con «punto» (54.99 s); los siete faroles `DÍA 1`…`DÍA 7` con «siete días» (60.90–61.86 s); el faro dorado se enciende con «demás» (68.94 s); el golpe final cae en 73.45 s.
- **Paleta:** carbón `#08090D`, rojo `#EC1D16`, crema `#F5F0E8`, amarillo eléctrico `#FFE600`, cobalto `#1E5BFF` y oro `#FFB703`.
- **Tipografía póster:**
  - Póster crema `MÍRATE, REGALANDO TU VIDA EN PEDACITOS`: el pastel-reloj con las tres porciones que se llevan las manos grises y la migaja `[ TUS METAS ] 0 %`.
  - Póster Flip #1 rojo: `¡NO VINISTE A ESTE MUNDO A` / `CAERLE BIEN` / `A TODOS!` con la fila de caritas sonrientes y el fondo `sí · sí · sí`.
  - Póster Flip #2 amarillo y negro: `LA FRASE MÁS PODEROSA`, el monumental `«NO PUEDO»` con el punto rojo, `PUNTO.`, cinco excusas tachadas con el sello `0 EXCUSAS`, `PERDÓN` tachado y `PRIORIDADES ✓`.
  - Etiquetas: `00:00 · CERRADO`, `SÍ A ELLOS = NO A TI`, las peticiones `¿ME AYUDAS?` / `¿UN FAVOR?` / `TU TIEMPO` / `TU DINERO`, `LÍMITE`, `REAL ✓`, `SOLO TE USABAN`, el contador `n / 7 DÍAS DICIENDO «NO»`, `TIEMPO ✓` / `RESPETO ✓` y `TE ESTÁS QUEMANDO`.
  - Cierre: `«NO PUEDO.» PUNTO.` (crema) / `RECUPERA TU RESPETO HOY` (amarillo sobre barra roja).
- **Entornos 3D (reglas extra: ricos y en capas):**
  - **El pasillo azul y negro:** suelo de baldosa brillante, pared con tiras de neón, puertas numeradas, marcos dorados con caras grises que piden favores, lámparas, columnas, la alfombra roja `[ SÍ A TODO ]` con huellas y postes de terciopelo, la puerta `TUS METAS` que se cierra con su reloj y el anillo amarillo `LÍMITE` con grietas de kintsugi.
  - **La sala del interruptor:** suelo de rejilla, panel de mandos con relojes, tuberías, el escritorio con el botón verde `SÍ`, la palanca roja, cables, baterías y los cuatro letreros de bombillas `TU FUTURO`, `TU TIEMPO`, `TU PAZ` y `TU RESPETO`.
  - **El muelle de noche:** mar animado, tablones, pilotes, cuerda, los siete faroles `DÍA n`, barcas, boyas, rocas, la luna, el skyline lejano y el faro de rayas que se enciende en dorado.
- **Física y cámara (reglas 7–9):**
  - En el pasillo sostiene la alfombra con sonrisa incómoda y se inclina ante las siluetas que pasan **de perfil**; camina hacia la puerta y se derrumba cuando se cierra.
  - Pulsa el botón con la mano en contacto; en el anillo empuja a las siluetas falsas y quedan dos cálidas reales; en el muelle camina de perfil entre los faroles, apaga el fuego de su pecho y alza el brazo con el faro detrás.
  - Primerísimos planos: la cara en el pasillo, la cara sobre el botón, el botón `SÍ`, la cara en el anillo y el fuego del pecho.
  - Sacudida de cámara en el portazo, el interruptor, el drop, el anillo, el yunque de `NO PUEDO`, el punto, el faro y el golpe final.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–7.38 s | El pasillo: las siluetas grises desfilan sobre la alfombra `[ SÍ A TODO ]`; `TAPETE FAVORITO` | Pasos, risas, tapete |
| 7.38–17.70 s | Póster crema: el pastel-reloj, las tres porciones se van en manos grises | Flip, tictac, cortes, «sí» |
| 17.70–23.57 s | El pasillo: camina hacia `TUS METAS`, la puerta se cierra `00:00 · CERRADO` | Pasos, migaja, portazo, suspiro |
| 23.57–36.94 s | La sala del interruptor: el botón `SÍ`, silencio seco, la palanca, los letreros se apagan | Botón, interruptor, apagones |
| 36.94–39.80 s | Póster Flip #1 rojo: `NO VINISTE A CAERLE BIEN A TODOS` | DROP (36.94 s), flip |
| 39.80–53.54 s | El pasillo: las peticiones, el anillo `LÍMITE`, las falsas se disuelven, `REAL ✓`, `SOLO TE USABAN` | Manos, caja, barrera, disolución |
| 53.54–60.78 s | Póster Flip #2 amarillo: `«NO PUEDO»` + punto rojo, excusas tachadas, `PRIORIDADES ✓` | Yunque (53.60 s), punto, excusas |
| 60.78–70.0 s | El muelle: siete faroles, el fuego en el pecho, lo apaga, el faro dorado se enciende | Pasos, fuego, faro |
| 70.0–74.5 s | El brazo en alto ante el faro: `«NO PUEDO.» PUNTO.` / `RECUPERA TU RESPETO HOY` | Póster final, golpe final (73.45 s) |

**Mezcla (QC sobre el MP4):** −12.9 LUFS integrados, pico −2.0 dBFS (audio AAC a 256 kbps), voz (stem) −14.0 LUFS; música bajo la voz −28.8..−23.6 dB; la voz 7.9–9.7 dB por encima; último segundo −12.0 dB. SFX clave (pico): drop 37.03 s (36.94), yunque de «NO PUEDO» 53.60 s (53.60), interruptor 31.75 s (32.07) y golpe final 73.48 s (73.45). Tamaño 99.8 MB.

## 71. Temporada 7 · E06: ¿«NO TENGO GANAS»? ¡LOS PROFESIONALES NO ESPERAN INSPIRACIÓN! — T7 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s7_e06/`)

- **Archivos:**
  - Vídeo: `output/s7_e06_no_esperes_ganas_es.mp4` (66.0 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s7_e06_es.jpg`.
- **Voz:** `voces_t7/s7_e06_voz.mp3` (64.78 s) a −14 LUFS; tiempos por palabra de Whisper en `voz_palabras.json` (corregidos a mano: «quita», «cinco», «seis», «¡Tengan…!» y «no!»).
- **Música:** «54 - Rapture (Instrumental) - INTERWORLD» [T7 Top], en un solo tramo cosido para que la gran entrada del archivo (73.02 s) caiga justo en el DROP (31.72 s, «¡Las ganas no llegan antes…!»).
  - Silencio seco (−40 dB) de 30.25 a 31.66 s, con «Exacto.» (30.82 s) sobre negro puro.
  - La voz queda siempre 7.9–9.2 dB por encima de la música.
- **Ajuste a la voz real:** el sello `[ SIN MUSA ]` con «musa» (5.50 s) bajo la sirena roja; `ARTISTA DRAMÁTICO` con «artista» (8.64 s); las tres tarjetas serif `«no me siento inspirado»`, `«vibra baja»` y `«a que fluya»` con cada «es que» (9.97 / 12.15 / 14.42 s); el calendario arranca doce hojas `SEM 1` → `MES 3` de «semanas» a «vida» (17.22–19.64 s); `TODO IGUAL` con «igual» (20.38 s); las pruebas `EL ATLETA` y `EL EMPRESARIO` con sus nombres (23.08 / 26.56 s) y `SIN GANAS` con «entrenaba» y «trabajaba»; la flecha `ACCIÓN → MOTIVACIÓN` entre «empezar» y «después» (33.12–33.92 s); las grietas de oro con cada pisada bajo la lluvia (39.30–45.02 s); el cronómetro `05:00` corre desde «minutos» (46.64 s) y la lista marca ✓ con «cinco», «celular» y «seis»; la turbina `IMPULSO` arranca con «impulso» (57.30 s); el golpe final cae en 64.95 s.
- **Paleta:** carbón `#08090C`, rojo alarma `#EC1D16`, amarillo eléctrico `#FFE600`, crema `#F5F0E8` y oro kintsugi `#FFB703`.
- **Tipografía póster:**
  - `Exacto.` en serif cursiva crema con el punto rojo sobre negro puro.
  - Póster Flip #1 rojo: `¡LAS GANAS` / `NO LLEGAN ANTES!`, la flecha monumental `ACCIÓN` → `MOTIVACIÓN`, `= RECOMPENSA` y `≠ PERMISO` tachado, con el fondo `ACCIÓN → GANAS`.
  - Póster Flip #2 amarillo y negro: `PROTOCOLO DE 5 MINUTOS`, el cronómetro digital `05:00` (nítido, x 160..920), el sello `SIN EXCUSAS` y la lista `1 · 5 MINUTOS` / `2 · FUERA CELULAR` / `3 · IMPULSO` con el celular tachado que sale de cuadro.
  - Etiquetas: `[ SIN MUSA ]`, `ARTISTA DRAMÁTICO`, `TODO IGUAL`, `NO ESPERARON LA CHISPA`, la tarjeta dividida `AFICIONADO: SI HAY GANAS` (tachada) vs `PROFESIONAL: CUANDO TOCA`, `CON GANAS O SIN GANAS`, `MINUTO 6: IMPULSO` y `«MILAGRO EMOCIONAL»` tachado.
  - Cierre: `LA ACCIÓN CREA GANAS` (crema) / `MUÉVETE HOY` (negro sobre amarillo eléctrico).
- **Entornos 3D (reglas extra: ricos y en capas):**
  - **El dormitorio a oscuras:** la cama deshecha con almohada y edredón, la mesita con el reloj `03:17` y los pañuelos, alfombra, estantes, escritorio, guitarra, el póster `ESPERANDO LA MUSA`, la ventana con la ciudad, la sirena roja giratoria y el calendario de pared que arranca hojas.
  - **La sala de interrogatorio:** paredes de concreto, el espejo falso con siluetas, tuberías, la puerta `SALA 2`, el reloj, la mesa de metal, las dos sillas, las carpetas `EXPEDIENTE SIN GANAS`, la grabadora, el café y el foco colgante con su cono de luz y polvo.
  - **La calle bajo la lluvia:** asfalto mojado con charcos, la acera, fachadas de ladrillo con escaparates, toldos y escaleras de incendio, los neones `ABIERTO 24H`, `GYM`, `NO PARES`, `TALLER` y `CAFÉ`, faroles, hidrante, bolardos, el cable de focos de colores y la ciudad en la niebla.
  - **El hangar:** piso de concreto con franjas de peligro, puertas corredizas, cerchas, pasarela, lámparas industriales, cajas, barriles, el banco de trabajo, la consola `ARRANQUE` con su botón dorado y la turbina dorada `IMPULSO` con dieciocho álabes.
- **Física y cámara (reglas 7–9):**
  - Acostado en la cama con la mano en la frente (sin atravesar el colchón), se sienta como artista dramático con las piernas sobre la cama y se vuelve a acostar a mirar el techo.
  - En el interrogatorio está sentado en la silla con los pies en el suelo bajo la mesa; se sobresalta, mira las pruebas y baja la cabeza.
  - Bajo la lluvia camina **de perfil** con la cámara al costado; cada pisada enciende una grieta de oro.
  - En el hangar aprieta el botón con las dos manos en contacto y alza el puño con la turbina detrás.
  - Primerísimos planos: la cara acostada, los ojos bajo el foco, los pies en el oro, las manos sobre el botón `ARRANQUE` y la cara dorada.
  - Sacudida de cámara en la sirena, el calendario, el «¡rápido!», el drop, «cuando toca», la turbina y el golpe final.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–6.84 s | El dormitorio: acostado con la mano en la frente, la sirena roja, `[ SIN MUSA ]` | Sirena, risa, golpe |
| 6.84–16.62 s | Sentado en la cama: `ARTISTA DRAMÁTICO`, las tres tarjetas serif | Golpe dramático, tarjetas |
| 16.62–21.40 s | Acostado mirando el techo; el calendario arranca `SEM 1` → `MES 3`; `TODO IGUAL` | Hojas, timbre |
| 21.40–30.25 s | El interrogatorio: el foco, los ojos, `EL ATLETA` / `EL EMPRESARIO`, `NO ESPERARON LA CHISPA` | Golpe, pruebas |
| 30.25–31.72 s | Negro puro: `Exacto.` | Silencio seco, golpe seco (30.82 s) |
| 31.72–38.45 s | Póster Flip #1 rojo: `ACCIÓN → MOTIVACIÓN`, `= RECOMPENSA`, `≠ PERMISO` | DROP (31.72 s), flecha |
| 38.45–45.70 s | La calle bajo la lluvia: camina de perfil, las pisadas de oro, `AFICIONADO` vs `PROFESIONAL` | Lluvia, pasos de oro |
| 45.70–56.30 s | Póster Flip #2 amarillo: `05:00`, `SIN EXCUSAS`, la lista de tres pasos | Flip, cronómetro, checks |
| 56.30–66.0 s | El hangar: las manos sobre el botón, la turbina ruge, `LA ACCIÓN CREA GANAS` / `MUÉVETE HOY` | Turbina, chispa, golpe final (64.95 s) |

**Mezcla (QC sobre el MP4):** −13.2 LUFS integrados, pico −2.8 dBFS (audio AAC a 256 kbps), voz (stem) −14.0 LUFS; música bajo la voz −26.7..−24.9 dB; la voz 7.9–9.2 dB por encima; silencio seco a −40 dB; último segundo −12.1 dB. SFX clave (pico): golpe seco de «Exacto» 30.84 s (30.82), drop 31.79 s (31.72), turbina 57.43 s (57.30) y golpe final 64.97 s (64.95). Tamaño 89.4 MB.


## 72. Temporada 7 · E07: ¿«ME ESTOY PREPARANDO»? ¡SOLO TIENES MIEDO DE EMPEZAR! — T7 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s7_e07/`)

- **Archivos:**
  - Vídeo: `output/s7_e07_prepararte_es_miedo_es.mp4` (72.0 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s7_e07_es.jpg`.
- **Voz:** `voces_t7/s7_e07_voz.mp3` (70.85 s) a −14 LUFS; tiempos por palabra de Whisper en `voz_palabras.json` (números escritos a mano: «cinco», «tres», «cien», «treinta», «Uno/Dos/Tres», «por ciento» y «cuarenta y ocho»).
- **Música:** «55 - Sahara (Instrumental) - Hensonn» [T7 Top], desplazada para que su propio hueco de silencio caiga sobre «Nada.» y la entrada fuerte justo en el DROP (33.18 s, «¡Prepararte sin actuar…!»).
  - Silencio seco (−40 dB) de 32.36 a 33.14 s, con `NADA.` rojo sangre sobre carbón.
  - La voz queda siempre 7.9–10.2 dB por encima de la música.
- **Ajuste a la voz real:** `[ 8 MESES EN BANCA ]` con «ocho» (3.26 s) y `0 MINUTOS JUGADOS` con «nunca»; las cajas `5 CURSOS`, `3 LIBRETAS` y `100 VIDEOS` caen con «cinco», «tres» y «cien» (10.03 / 12.51 / 15.55 s); el sello `[ DOCTORADO EN TEORÍA · 0 RESULTADOS ]` con «cero» (20.29 s); `¡PARA TODO!`, `30 VIDEOS VISTOS` y `¿CUÁNTOS APLICASTE?` en el interrogatorio; `NADA.` en 31.74 s; `PROCRASTINACIÓN` / `CON CORBATA` con sus palabras (34.14 / 34.96 s); la patada a los libros con «libros» (37.40 s); la carrera de perfil desde 39.30 s con chispas de oro en cada pisada; la lista crema marca ✓ con «horas», «fea» y «golpe»; el botón `[ LANZAR HOY ]` se aprieta con «lanza imperfecto» (64.03 s) y el estadio se vuelve oro; el golpe final cae en 71.0 s.
- **Paleta:** carbón `#08090C`, cian eléctrico `#00E5FF`, rojo sangre `#E51C23`, crema `#F5F0E8` y oro kintsugi `#FFB703`.
- **Tipografía póster:**
  - `NADA.` gigante en rojo sangre con `0 DE 30 APLICADOS`.
  - Póster Flip #1 rojo: `PREPARARTE SIN ACTUAR`, `PROCRASTINACIÓN`, `CON CORBATA` en oro con la corbata dibujada y `LEER ≠ NADAR`.
  - Póster Flip #2 crema: `REGLA DE HOY` — *sin rodeos* —, `1 · 48H SIN TUTORIALES` / `2 · LANZA TU VERSIÓN FEA` / `3 · APRENDE DEL GOLPE` y el play tachado de «otro video más».
  - Etiquetas: `MIEDO = «PRODUCTIVIDAD»`, `NUNCA TERMINADOS`, `100 % LISTO` tachado, `CLARIDAD = ACCIÓN`, `CORRIGE EN LA MARCHA` e `IMPERFECTO > PERFECTO`.
  - Cierre: `LANZA IMPERFECTO` (crema) / `SAL DE LA BANCA HOY` (negro sobre cian eléctrico).
- **Entornos 3D (reglas extra: ricos y en capas):**
  - **El estadio nocturno:** césped con líneas, pista, la banca de suplentes techada, vallas LED, ocho gradas con público, marcador, cuatro torres de reflectores cian (que se vuelven oro), jugadores al fondo, la pila de libros y la consola `[ LANZAR HOY ]`.
  - **El escritorio saturado:** estanterías de libros, el corcho con notas, la pantalla `TUTORIAL 47`, la silla y las tres cajas gigantes que caen formando un muro.
  - **El vacío del interrogatorio:** negro carbón, un foco cenital con su cono y polvo, y treinta pantallas de vídeos flotando que se apagan con «aplicaste».
- **Física y cámara (reglas 7–9):**
  - Sentado en la banca (pies en el suelo) estirándose eternamente; sentado en la silla del escritorio sin atravesarla.
  - Patea la pila de libros, que sale volando con física balística, y corre **de perfil** con la cámara al costado.
  - Primerísimos planos: la cara en la banca, el dedo señalando a cámara en el interrogatorio y las manos sobre el botón `[ LANZAR HOY ]`.
  - Sacudida de cámara en el silbato, cada caja, el sello, «¡Para todo!», el drop, la patada, el golpe, el botón y el golpe final.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–6.66 s | El estadio: sentado en la banca, `[ 8 MESES EN BANCA ]`, `0 MINUTOS JUGADOS` | Estadio, silbato |
| 6.66–23.0 s | El escritorio: caen `5 CURSOS`, `3 LIBRETAS`, `100 VIDEOS`; `[ DOCTORADO EN TEORÍA · 0 RESULTADOS ]` | Cajas, sello |
| 23.0–31.62 s | El vacío: señala a cámara, `¡PARA TODO!`, `30 VIDEOS VISTOS`, `¿CUÁNTOS APLICASTE?` | Golpe, foco |
| 31.62–33.18 s | Carbón: `NADA.` | Golpe seco (31.74 s), silencio seco |
| 33.18–36.0 s | Póster Flip #1 rojo: `PROCRASTINACIÓN / CON CORBATA` | DROP (33.18 s) |
| 36.0–48.66 s | La cancha: patea los libros y corre de perfil entre chispas de oro | Patada, pasos, golpes |
| 48.66–63.5 s | Póster Flip #2 crema: la regla de hoy 1-2-3 | Flip, checks, silbato |
| 63.5–72.0 s | El botón `[ LANZAR HOY ]`, el estadio en oro, `LANZA IMPERFECTO` / `SAL DE LA BANCA HOY` | Botón, estadio, golpe final (71.0 s) |

**Mezcla (QC sobre el MP4):** −13.3 LUFS integrados, pico −3.9 dBFS (audio AAC a 250 kbps), voz (stem) −14.0 LUFS; música bajo la voz −27.1..−23.8 dB; la voz 7.9–10.2 dB por encima; silencio seco a −40 dB; último segundo −12.0 dB. SFX clave (pico): «Nada» 31.74 s (31.74), drop 33.19 s (33.18), botón 64.03 s (64.03) y golpe final 71.02 s (71.0). Tamaño 96.4 MB.

## 73. Temporada 7 · E08: ¿«ME DA MIEDO FALLAR»? ¡YA ESTÁS FALLANDO SIN INTENTARLO! — T7 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s7_e08/`)

- **Archivos:**
  - Vídeo: `output/s7_e08_ya_estas_fallando_es.mp4` (69.6 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s7_e08_es.jpg`.
- **Voz:** `voces_t7/s7_e08_voz.mp3` (68.45 s) a −14 LUFS; tiempos por palabra de Whisper en `voz_palabras.json` (corregidos a mano: «cien por ciento», «diez», «cinco», «onceava», «revienta», y «Cien por ciento» / «Ya» ajustados al arranque real de la voz: 29.72 / 30.74 s).
- **Música:** «56 - Neon Blade (Instrumental) - MoonDeity» [T7 Top], en un solo tramo desde 103.19 s: el puente tenso del archivo acompaña la verdad matemática y su gran entrada (136.44 s) cae justo en el DROP (33.25 s, «El que intenta…»).
  - Silencio seco (−40 dB) de 32.72 a 33.20 s, justo después del grito «¡Ya estás fallando por defecto!», con el póster magenta congelado.
  - La voz queda siempre 8.0–8.5 dB por encima de la música.
- **Ajuste a la voz real:** en la locución el grito «¡Ya estás fallando por defecto!» va antes del silencio (30.74–32.70 s) y el drop cae en «El que intenta» (33.25 s); por eso el Póster Flip #1 entra con «Ya» y el cristal estalla con «intenta» (33.58 s). `FRACASANDO EN SILENCIO` con «fracasando»; las tres tarjetas serif `«¿Y si no funciona?»`, `«¿Y si se ríen de mí?»` y `«¿Y si hago el ridículo?»` con cada «¿Y si…?» (9.96 / 11.08 / 12.32 s); `EGO FRÁGIL` con «frágil»; el marcador LED cuenta hasta `100% FRACASO` y el golpe seco `100%.` cae con «Cien» (29.72 s); cae en «cae» (34.04 s), golpea el muro (`INTENTO #2…#10`) y en `INTENTO #11` («onceava», 36.24 s) lo revienta con «revienta» (36.76 s); la medalla `1º` con «medalla»; `RIDÍCULO: 5 MINUTOS` y `ARREPENTIMIENTO: TODA LA VIDA` con sus palabras; los reflectores se encienden con «Prefiero» (61.90 s); el golpe final cae en 68.75 s.
- **Paleta:** carbón `#08090C`, magenta ácido `#FF006E`, amarillo neón `#FFE600`, crema `#F5F0E8`, blanco puro `#FFFFFF` y oro kintsugi `#FFB703`.
- **Tipografía póster:**
  - Póster Flip #1 magenta: `¡YA ESTÁS` / `FALLANDO` (amarillo sobre negro) / `POR DEFECTO!` y `SIN INTENTARLO`, con el fondo `0 INTENTOS = 100% FRACASO`.
  - Póster Flip #2 amarillo y negro: `PLAN DE ESTA SEMANA`, el sello `SIN NEGOCIAR`, `1 · HAZ LO QUE DA PENA` / `2 · 10 INTENTOS FEOS` / `3 · SIGUE HASTA GANAR` con ✓ y las diez rayitas de intentos tachadas.
  - Etiquetas: `EVITANDO EL FRACASO`, `FRACASANDO EN SILENCIO`, `EGO FRÁGIL`, `LA MITAD DE TU TALENTO`, `SE ATREVEN · GANAN`, `% REAL DE FRACASO`, `100%.`, `INTENTO #N`, `¡REVIENTA EL JUEGO!`, `AL ESPECTADOR MÁS COBARDE` y `PREFIERO FALLAR INTENTÁNDOLO`.
  - Cierre: `ATRÉVETE HOY` (crema) / `EL RIDÍCULO DURA 5 MIN` (amarillo sobre magenta).
- **Entorno 3D (reglas extra: rico y en capas) — la arena oscura de neones magenta:** piso de concreto pulido con retícula y círculo neón, ocho gradas llenas con público y techo de focos, los neones `ZONA DE RIESGO`, `SIN MIEDO` y `ATRÉVETE`, cuatro torres de reflectores, la caja de cristal `[ ZONA SEGURA ]` con base y aristas metálicas (setenta fragmentos que estallan con física balística), el marcador LED gigante (`[ DERROTA AUTOMÁTICA ]` → `100% FRACASO`), la pista elevada con barandas, pilares y la meta de oro `META`, el muro de ladrillos `MIEDO AL QUÉ DIRÁN` (los del centro salen volando) y la fila de tres reflectores gigantes al final.
- **Física y cámara (reglas 7–9):**
  - Congelado dentro de la caja con las palmas en el cristal; mira la pista; se encoge con el ego.
  - Rompe el cristal de un puñetazo, sale tropezando, cae de rodillas, se levanta con grietas de oro y golpea el muro con el puño en contacto; el muro solo se sacude hasta el #11.
  - Camina **de perfil** entre los escombros con chispas de oro en cada pisada, y al final camina de perfil hacia los reflectores.
  - Las siluetas que se atreven corren de perfil por la pista elevada y se vuelven doradas al cruzar la meta.
  - Primerísimos planos: la cara en la caja, el marcador LED, la cara tensa bajo el `100%` y la media sonrisa rebelde.
  - Sacudida de cámara en el cristal, el disco rayado, el ego, el `100%`, el drop, el estallido, cada golpe, el derrumbe, los reflectores y el golpe final.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–7.22 s | La arena: congelado en la caja `[ ZONA SEGURA ]`, el LED `[ DERROTA AUTOMÁTICA ]` | Arena, cristal |
| 7.22–21.84 s | Las tres tarjetas serif alrededor de su cabeza; los que se atreven cruzan la meta de oro | Disco rayado, risas, meta |
| 21.84–30.62 s | El marcador cuenta hasta `100% FRACASO`; la cara tensa; `100%.` | Zumbido LED, golpe seco (29.72 s) |
| 30.62–33.22 s | Póster Flip #1 magenta: `¡YA ESTÁS FALLANDO POR DEFECTO!` | Flip, silencio seco |
| 33.22–48.30 s | Rompe el cristal, cae, golpea el muro, `INTENTO #11` lo revienta; camina entre los escombros; la medalla; `RIDÍCULO` vs `ARREPENTIMIENTO` | DROP (33.25 s), cristal, golpes, derrumbe |
| 48.30–61.80 s | Póster Flip #2 amarillo: el plan de esta semana | Flip, checks |
| 61.80–69.6 s | Media sonrisa; los reflectores se encienden; camina de perfil hacia la luz; `ATRÉVETE HOY` / `EL RIDÍCULO DURA 5 MIN` | Reflectores, pasos, golpe final (68.75 s) |

**Mezcla (QC sobre el MP4):** −12.8 LUFS integrados, pico −2.6 dBFS (audio AAC a 263 kbps), voz (stem) −14.0 LUFS; música bajo la voz −26.9..−24.8 dB; la voz 8.0–8.5 dB por encima; silencio seco a −40 dB; último segundo −12.1 dB. SFX clave (pico): golpe seco de «100%» 29.74 s (29.72), drop 33.66 s (33.25; el pico cae en el cristal y la entrada fuerte del beat), golpe #11 / derrumbe 36.27 s (36.24 / 36.76) y golpe final 68.78 s (68.75). Tamaño 94.5 MB.

## 74. Temporada 7 · E09: ¿«SOLO CINCO MINUTOS EN EL CELULAR»? ¡TE ROBAN DOS MESES AL AÑO! — T7 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s7_e09/`)

- **Archivos:**
  - Vídeo: `output/s7_e09_celular_dos_meses_es.mp4` (70.0 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s7_e09_es.jpg`.
- **Voz:** `voces_t7/s7_e09_voz.mp3` (68.83 s) a −14 LUFS; tiempos por palabra de Whisper en `voz_palabras.json` (corregidos a mano: «¿Solo», «veintiuno», «mil cuatrocientas sesenta», «treinta» y «suelta»).
- **Música:** «57 - Murder In My Mind (Instrumental) - Kordhell» [T7 Top], en un solo tramo desde 16.88 s: el hueco propio del archivo cae sobre «¡Dos meses enteros!» y su gran entrada (49.00 s) cae justo en el DROP (32.12 s, «Dos meses completos…»).
  - Silencio seco (−40 dB) de 31.55 a 32.08 s, justo después de «¡Dos meses enteros!», con el póster rojo congelado.
  - La voz queda siempre 7.9–8.3 dB por encima de la música.
- **Ajuste a la voz real:** el Póster Flip #1 entra con «Dos» (30.14 s) y `ENTEROS!` cambia a `AL AÑO!` en el drop; el calendario de 60 días arde casilla por casilla desde el drop; `REGALADOS A UN ALGORITMO` con «regalados» / «algoritmo» y `QUE NI SABE TU NOMBRE` con «nombre». El sello `[ 00:05 → 01:35 ]` con «minutitos» / «mentira»; el reloj corre de `22:00` a `23:30` hasta «media» (17.36 s); la calculadora del celular gigante escribe `4 H / DÍA` con «Cuatro», `× 365` con «son» y cuenta hasta `= 1,460 H` con «mil… sesenta»; la tarjeta «no tengo tiempo» se tacha en «tiempo» (39.18 s); `SÍ TIENES TIEMPO` con «Sí» (42.48 s); el feed se quema con «quemando» (43.94 s); el candado se cierra con «Controla» (62.87 s); el golpe final cae en 69.1 s.
- **Paleta:** carbón `#08090C`, verde tóxico `#00FF85`, rojo peligro `#EC1D16`, crema `#F5F0E8`, azul pantalla `#1E5BFF` y oro kintsugi `#FFB703`.
- **Tipografía póster:**
  - Póster Flip #1 rojo: `¡2 MESES` / `ENTEROS!` → `AL AÑO!` (verde sobre negro), el calendario `60 DÍAS DE TU VIDA` que se quema, `REGALADOS A UN ALGORITMO` y `QUE NI SABE TU NOMBRE`, con el fondo `1,460 HORAS · 4 H × 365`.
  - Póster Flip #2 crema: el candado verde, `CANDADO DE HOY`, el sello `SIN NEGOCIACIÓN`, `1 · FUERA DE LA CAMA` / `2 · LÍMITE 30 MIN` / `3 · 1 HORA PARA TI` con ✓, y los sellos `DE PALABRA` y `ALGO TUYO`.
  - Etiquetas: `[ 00:05 → 01:35 ]`, `LA MENTIRA DEL SIGLO XXI`, el reloj `22:00 → 23:30`, `«SOLO UN MENSAJE»`, `VIDEO · VIDEO · CHISME · PELEA`, `1 H 30 MIN · ¡PUF!`, `SACA LA CALCULADORA`, `1,460 HORAS / AÑO`, `DE TU VIDA DESPIERTO`, `ENTRENAR` / `LEER` / `CONSTRUIR TU LIBERTAD`, `SÍ TIENES TIEMPO`, `¡LO ESTÁS QUEMANDO!`, `3 SEGUNDOS → OLVIDADO` y `CONTROLA LA PANTALLA` / `O ELLA TE CONTROLA A TI`.
  - Cierre: `RECUPERA TUS 2 MESES` (crema) / `SUELTA EL CELULAR HOY` (negro sobre verde tóxico).
- **Entorno 3D (reglas extra: rico y en capas) — el dormitorio azul de madrugada:** la cama deshecha con almohada y edredón, la mesita con el reloj, la ventana con la ciudad de noche y cortinas, la repisa de libros, ropa tirada, latas y pantuflas, el póster `SOLO 5 MIN`; el celular gigante de 2.1 m de pie frente a la cama, con la pantalla viva (el feed que sube con cada swipe, la calculadora, la pantalla `BLOQUEADO`) y el charco de luz azul en el piso; ocho pantallas flotantes del feed (videos, chismes, peleas, likes) que flotan y se queman con brasas y humo; la cadena cruzada y el candado verde 3D cuyo arco baja y se cierra; el escritorio de oro con libros, la lámpara que se enciende al final, la silla y el cartel `TU HORA · CONSTRUYE`.
- **Física y cámara (reglas 7–9):**
  - Sentado al borde de la cama con los pies plantados en el piso, encorvado sobre el celular; el pulgar sube en cada swipe (8–15 s).
  - Levanta la vista sobresaltado con «hora y media»; mira hacia arriba el celular gigante mientras hace la cuenta; se encoge de hombros con toda la cara dura.
  - Cierra el candado con la mano en contacto con el arco y camina **de perfil** hasta el escritorio de oro con chispas en cada pisada.
  - Primerísimos planos: la cara azul del zombi, las manos con el celular, la pantalla de la calculadora y la cara hipnotizada.
  - Sacudida de cámara en «minutitos», «mentira», «Ya», «mil», «sabes», «tiempo», «Sí», «quemando», «Controla» y el golpe final.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–4.98 s | El cuarto azul: sentado con el celular, el celular gigante; `[ 00:05 → 01:35 ]` | Zumbido, sello, golpe en «mentira» |
| 4.98–20.24 s | El scroll zombi: las manos y el pulgar, el reloj `22:00 → 23:30`, la cara hipnotizada | Notificaciones, swipes, golpe en «Ya» |
| 20.24–30.06 s | La calculadora en el celular gigante: `4 H / DÍA × 365 = 1,460 H`; la cara en «¿sabes cuánto?» | Teclas, contador |
| 30.06–36.60 s | Póster Flip #1 rojo: `¡2 MESES AL AÑO!`, el calendario que arde | Golpe «enteros», silencio seco, DROP (32.12 s), fuego |
| 36.60–46.78 s | «no tengo tiempo» tachado; `SÍ TIENES TIEMPO`; el feed se quema | Tachón, golpe, chisporroteo |
| 46.78–62.72 s | Póster Flip #2 crema: el candado de hoy | Flip, clic, checks |
| 62.72–70.0 s | Cierra el candado; camina de perfil al escritorio de oro; `RECUPERA TUS 2 MESES` / `SUELTA EL CELULAR HOY` | Clic del candado, pasos, golpe final (69.1 s) |

**Mezcla (QC sobre el MP4):** −13.6 LUFS integrados, pico −1.7 dBFS (audio AAC a 270 kbps), voz (stem) −14.0 LUFS; música bajo la voz −26.2..−25.1 dB; la voz 7.9–8.3 dB por encima; silencio seco a −40 dB; último segundo −12.0 dB. SFX clave (pico): golpe de «¡Dos meses enteros!» 30.15 s (30.14), drop 32.55 s (32.12; el pico cae en la entrada fuerte del beat), clic del candado 63.14 s (62.87) y golpe final 69.13 s (69.1). Tamaño 94.8 MB.

## 75. Temporada 7 · E10: ¿«NADIE CREE EN MÍ»? ¡MEJOR, ASÍ NADIE TE ESTORBA! — T7 PUNK, gran final de la temporada, formato narrado de alto voltaje (español, 100 % original) (`s7_e10/`)

- **Archivos:**
  - Vídeo: `output/s7_e10_nadie_cree_mejor_es.mp4` (87.2 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto (6x2): `output/preview_s7_e10_es.jpg`.
- **Voz:** `voces_t7/s7_e10_voz.mp3` (85.88 s) a −14 LUFS; tiempos por palabra de Whisper en `voz_palabras.json` (corregidos a mano: «duda ajena», «combustible» y «pueda»).
- **Música:** «58 - GigaChad Theme (Instrumental) - g3ox_em» [T7 Top], en tres tramos: la entrada (0–2.46 s), el archivo desde el principio para que su gran entrada (30.0 s del archivo) caiga sobre «¡No necesitas fans…!» (32.46 s), y otra vez desde 29.96 s tras el silencio para que la entrada caiga justo en el DROP (37.98 s, «El silencio de la gente…»).
  - Silencio seco de 36.61 a 37.94 s, con el póster rojo congelado. Es silencio digital total, no −40 dB como pedía el prompt.
  - La voz queda siempre 7.8–8.8 dB por encima de la música.
- **Ajuste a la voz real:** el grito «¡No necesitas fans, necesitas resultados!» suena antes del silencio, así que el Póster Flip #1 entra con «No» (32.4 s): `FANS` con «fans», el tachón dorado con el segundo «necesitas» y `RESULTADOS` con «resultados»; se congela en el silencio y tiembla en el drop. La tarjeta «nadie cree en mí» se tacha en «bendición»; el sello `[ SIN ESTORBOS ]` con «estorba» (5.44 s); la alfombra roja sale rodando con «alfombra» (19.86 s); los ojos se encienden de oro con «ganar» (31.62 s); los 90 bloques aterrizan de 44.2 a 51.35 s con el SFX de cada encaje; la torre entera se enciende con «luz» (51.5 s); las tarjetas «yo siempre supe que podías» con «yo», «supe» y «podías»; el golpe final cae en 86.4 s.
- **Paleta:** negro carbón `#08090C`, oro kintsugi `#FFB703`, rojo fuego `#EC1D16`, papel crema `#F5F0E8` y blanco relámpago `#FFFFFF`.
- **Tipografía póster:**
  - Póster Flip #1 rojo + oro: `NO NECESITAS` / `FANS` (tachado en oro) / `NECESITAS` / `RESULTADOS` (negro sobre oro), la tarjeta serif «el silencio de la gente», `CUANDO EMPIEZAS =` y el sello `TU VENTAJA INJUSTA`, con el fondo `RESULTADOS · NO FANS`.
  - Póster Flip #2 crema: `REGLA FINAL` / `DE LA TEMPORADA 7`, `1 · CALLA TUS PLANES` / `2 · USA SUS DUDAS` / `3 · HABLA CON HECHOS` con ✓ en «nada», «silencioso» y «bocas», y los sellos `DUDA = COMBUSTIBLE` y `HECHOS > PALABRAS`.
  - Etiquetas: «nadie cree en mí» (tachada), `ES UNA BENDICIÓN`, `[ SIN ESTORBOS ]`, `MIENTRAS TRABAJAS`, `AMIGOS: 0 LIKES`, `FAMILIA: «JA, JA, JA»`, `¿QUIERES APLAUSOS?` (tachado), `ALFOMBRA ROJA: NO`, `NO HAS DEMOSTRADO NADA`, `NO ES SU OBLIGACIÓN`, `LA VISIÓN ES TUYA`, `LO QUE NECESITAS`, `PARA GANAR`, `SIN PRESIÓN` / `SIN CÁMARAS` / `SIN APLAUSOS FALSOS` / `SIN EGO`, `SÓLO TIEMPO`, `EN LA SOMBRA`, `¡A LA LUZ!` → `IMPOSIBLE DE IGNORAR`, `LOS MISMOS QUE DUDAN`, tres tarjetas serif «yo siempre supe que podías», `CONSTRUYE EN SILENCIO` y `QUE EL ÉXITO HAGA EL RUIDO`.
  - Cierre: `CONSTRUYE EN SILENCIO` (crema) / `NOS VEMOS EN LA CIMA · FIN T7` (negro sobre oro).
- **Entorno 3D (reglas extra: rico y en capas):**
  - El taller en penumbra: concreto, vigas, el tablero de herramientas, el banco de trabajo con planos y sierra, estantes con cajas y botes, tablones apoyados, un caballete, virutas, el cartel `AQUÍ NO HAY PÚBLICO` y un único haz volumétrico de oro con motas flotando.
  - El pasillo de las gradas vacías: piso pulido con la franja dorada, cinco filas de gradas con 170 asientos rojos, el marcador `APLAUSOS 0`, los neones apagados `FANS` y `VIP`, luces de techo, doce burbujas rojas `0 LIKES` flotando y la alfombra roja enrollada en el camino.
  - La obra en la sombra: tierra apisonada, la losa con varillas, la grúa torre con balizas, andamios, sacos, carretilla, conos y vallas, la ciudad y las sierras al fondo, el palé de bloques y la torre escalonada de 90 bloques dorados kintsugi con el neón `EN SILENCIO`; en la cima, el bloque `CIMA`, el sol del amanecer y sus rayos.
- **Física y cámara (reglas 7–9):**
  - Camina **de perfil** por el pasillo (27 pasos con el SFX de cada pisada) y aparta la alfombra de un manotazo; la alfombra rueda contra las gradas sin atravesar nada.
  - Los grises están de pie sobre los asientos de las gradas: miran, se carcajean con «ríe» y lo señalan con «aplaudan».
  - De rodillas en el palé, las manos en contacto con el bloque (venas de oro); se levanta y lo alza sobre la cabeza mientras la torre crece; en la cima, de pie sobre el último escalón junto al bloque `CIMA`.
  - Primerísimos planos: la cara con media sonrisa en el haz, la cara al final del pasillo, los ojos de oro con chispas (dos veces), las manos que agarran el bloque y la cara en la cima al amanecer.
  - Sacudida de cámara en «estorba», la alfombra, «nada», «ganar», el agarre, cada bloque, «luz», «ruido», «sígueme» y el golpe final.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–7.65 s | El taller en penumbra con el haz de oro; «nadie cree en mí» tachado; `[ SIN ESTORBOS ]` | Sello, subida en «bendición» |
| 7.65–23.3 s | El pasillo de las gradas vacías: camina de perfil, los grises se ríen, `0 LIKES`, la alfombra roja sale rodando | Pasos, pops, risas, golpe, whoosh |
| 23.3–32.4 s | Los ojos de oro: primerísimos planos de la cara | Chisporroteo en «ganar» |
| 32.4–42.85 s | Póster Flip #1 rojo + oro: `NO NECESITAS FANS / NECESITAS RESULTADOS`; `TU VENTAJA INJUSTA` | Golpe «No», silencio seco, DROP (37.98 s), sello |
| 42.85–60.1 s | La obra en la sombra: agarra el bloque, la torre de 90 bloques crece y se enciende entera; «yo siempre supe que podías» | Encaje de cada bloque, subida en «luz», pops |
| 60.1–77.3 s | Póster Flip #2 crema: la regla final de la temporada | Flip, tres dings |
| 77.3–87.2 s | La cima al amanecer: la cara, la torre entera, el puño; `CONSTRUYE EN SILENCIO` / `NOS VEMOS EN LA CIMA · FIN T7` | Whoosh, boom en «ruido», golpe final (86.4 s) |

**Mezcla (QC sobre el MP4):** −13.6 LUFS integrados, pico −3.7 dBFS (audio AAC a 266 kbps), voz (stem) −14.0 LUFS; música bajo la voz −27.7..−24.7 dB; la voz 7.8–8.8 dB por encima; último segundo −12.7 dB. SFX clave (pico): golpe de «¡No necesitas fans!» 31.88 s (32.46; el pico cae en la entrada fuerte del beat, justo antes de la voz), drop 38.00 s (37.98), la torre que se enciende 51.60 s (51.5) y golpe final 86.41 s (86.4). Tamaño 86.5 MB (recodificado a 7.7 Mb/s en dos pasadas para quedar bajo el límite de 100 MB de GitHub).

## 76. Temporada 8 · E01: ¿«NO PUEDO CONCENTRARME»? ¡TU CEREBRO ESTÁ FRITO DE DOPAMINA BARATA! — T8 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s8_e01/`)

- **Archivos:**
  - Vídeo: `output/s8_e01_cerebro_frito_dopamina_es.mp4` (71.5 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto: `output/preview_s8_e01_es.jpg`.
- **Voz:** `voces_t8/s8_e01_voz.mp3` (70.27 s) a −14 LUFS; tiempos por palabra de Whisper en `voz_palabras.json` (corregidos a mano: «Reset» y el «Dos» de la regla 2).
- **Música:** «59 - Vendetta (Instrumental) - MUPP Sadfriendd» [T8 Punk], en dos tramos: el archivo desde el principio hasta el silencio y otra vez desde 14.83 s para que su gran entrada caiga justo en el DROP (32.92 s, «¡No tienes déficit de atención…!»).
  - Silencio seco de 32.20 a 32.87 s a unos −40 dB, sobre `EXACTO.` en negro.
- **Ajuste a la voz real:** el reloj `09:00` salta a `10:00` con «hora»; las pantallas cian se encienden con «proyecto», «notificación», «video», «música» y «chat», y las tres restantes con «hora»; el apagón cae en 36.4 s; el haz de oro y el neón `TOP 10% ENFOQUE` se encienden con «controla»; la palanca del MODO AVIÓN baja con «mente» (65.15 s); el golpe final cae en 70.6 s.
- **Paleta:** negro carbón `#08090C`, rojo alarma `#EC1D16`, cian neón `#00E5FF`, papel crema `#F5F0E8` y oro kintsugi `#FFB703`.
- **Tipografía póster:**
  - `EXACTO.` crema sobre negro puro en el silencio seco.
  - Póster Flip #1 rojo alarma: `NO TIENES` / `DÉFICIT` (tachado en cian) / `TIENES EL` / `CEREBRO` / `FRITO` / `DOPAMINA BARATA` (negro y rojo sobre cian), con sacudida de cámara y el fondo `DOPAMINA BARATA · CEREBRO FRITO`.
  - Póster Flip #2 papel crema: `RESET DE MAÑANA`, el sello `SIN EXCUSAS`, `1 · 1H SIN REDES` / `2 · MODO AVIÓN` / `3 · 45 MIN ENFOQUE` con ✓ en «redes», «cuarto» y «pestaña», y el sello `UNA SOLA TAREA`.
  - Etiquetas: el reloj 24 h `09:00` → `10:00` (dentro de x 130..950), `[ 500 ESTÍMULOS ]`, `2 MINUTOS`, la tarjeta serif «mi mente se distrae sola», `30 MIN · 1 COSA`, `SIN TOCAR EL CELULAR`, `¿AYER?` (tachado), `¿LA SEMANA PASADA?`, `PREMIO CADA 5 S`, `LO QUE TE HACE LIBRE`, «aburrida» (tachada), `SUPERPODER`, `EL 90 % YA LO PERDIÓ`, `RECUPERA TU MENTE` y `O ALGUIEN MÁS LA MONETIZA`.
  - Cierre: `RECUPERA TU MENTE` (crema) / `APAGA EL RUIDO HOY` (negro sobre cian neón).
- **Entorno 3D (reglas extra: rico y en capas):** el cuarto-escritorio futurista: paneles negros con tiras LED cian, piso con rejilla de neón, la ventana a la ciudad de neón, el rack de servidores con luces que parpadean, cables, el neón rojo `MULTITAREA`, el reloj de pared, el escritorio negro con borde cian, dos monitores, teclado, latas de energía, el banco; ocho pantallas cian flotantes (proyecto, notificación, video corto, música, chat) y doce burbujas de notificaciones; tras el apagón queda en rojo; al fondo, el haz volumétrico de oro con el neón `TOP 10% ENFOQUE` y el pedestal del `[ MODO AVIÓN ]` con la palanca de oro.
- **Física y cámara (reglas 7–9):**
  - Sentado en el banco (los pies en el piso), por delante de las pantallas; teclea, levanta la vista a cada pantalla que salta y pone cara de víctima.
  - Los ojos hipnotizados en espiral cian; golpea el escritorio y todo se apaga; se levanta y camina **de perfil** hacia el haz de oro (9 pasos con el SFX de cada pisada); en el haz baja la palanca de oro con la mano y alza el puño.
  - Primerísimos planos: la cara en «quinientos», los ojos hipnotizados en «cuándo» y en «semana», la cara de «aburrida» y la mano en la palanca del MODO AVIÓN.
  - Sacudida de cámara en «campeón», «quinientos», cada notificación, «¡Para!», el apagón, «superpoder», la palanca, «monetizar», «sígueme» y el golpe final.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–7.85 s | El escritorio bombardeado por notificaciones; reloj `09:00`; `[ 500 ESTÍMULOS ]` | Risa, sello |
| 7.85–21.4 s | Las pantallas cian se encienden y saltan; `10:00`; «mi mente se distrae sola» | Notificaciones rápidas (10–17 s) |
| 21.4–32.18 s | «¡Para!»: los ojos hipnotizados en cian | Golpe en «Para» |
| 32.18–32.87 s | `EXACTO.` sobre negro | Clic seco, silencio seco |
| 32.87–36.3 s | Póster Flip #1 rojo: `CEREBRO FRITO / DOPAMINA BARATA` | DROP (32.92 s) |
| 36.3–49.87 s | El golpe al escritorio y el apagón; camina de perfil al haz de oro `TOP 10% ENFOQUE` | Apagón eléctrico (36.4 s), pasos, subida |
| 49.87–64.5 s | Póster Flip #2 crema: el reset de mañana | Flip, tres dings |
| 64.5–71.5 s | La mano en la palanca del MODO AVIÓN; `RECUPERA TU MENTE` / `APAGA EL RUIDO HOY` | Zap, boom en «monetizar», golpe final (70.6 s) |

**Mezcla (QC sobre el MP4):** −13.7 LUFS integrados, pico −3.5 dBFS (audio AAC a 261 kbps), voz (stem) −14.0 LUFS; música bajo la voz −29.5..−24.4 dB; la voz 8.1–10.3 dB por encima; último segundo −12.0 dB; SFX clave: exacto 32.24 s / drop 32.93 s / palanca 65.16 s / golpe final 70.62 s. Vídeo de 88 MB (por debajo del límite de 100 MB de GitHub).

## 77. Temporada 8 · E02: ¿«NADIE ME AYUDA»? ¡NADIE VA A VENIR A SALVARTE! — T8 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s8_e02/`)

- **Archivos:**
  - Vídeo: `output/s8_e02_nadie_va_a_salvarte_es.mp4` (67.8 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto: `output/preview_s8_e02_es.jpg`.
- **Voz:** `voces_t8/s8_e02_voz.mp3` a −14 LUFS; tiempos por palabra de Whisper en `voz_palabras.json` (corregidos a mano: «Nadie.» del silencio y el «Tres» de la regla 3).
- **Música:** «60 - Kerosene (Instrumental) - Crystal Castles» [T8 Punk]; el DROP cae en 29.45 s («¡Nadie va a venir a salvarte!»).
  - Silencio seco de 28.64 a 29.40 s a unos −40 dB, con `NADIE.` monumental en blanco sobre negro y un eco hueco.
- **Ajuste a la voz real:** la puerta roja da un portazo a los 3 s; el sello `[ ESPERANDO RESCATE ]` cae con «puerta»; cada tarjeta serif entra con su «cuando»; las manos se encienden en amarillo eléctrico con «conviertes» y estallan con «héroe»; la subida de 12 escalones arranca en 42.4 s; los ✓ caen en «días», «concreta» y «pateando»; el motor del volante ruge con «sálvate»; el golpe final cae en 66.9 s.
- **Paleta:** negro carbón `#08090C`, amarillo eléctrico `#FFE600`, rojo sangre `#E51C23`, papel crema `#F5F0E8` y blanco.
- **Tipografía póster:**
  - `NADIE.` blanco sobre negro puro tras el silencio seco.
  - Póster Flip #1 rojo sangre: `NADIE VA A` / `VENIR A` / `SALVARTE` (amarillo sobre negro), «mala noticia» (tachada), `ES LA MEJOR` / `NOTICIA` y el sello `DE TU VIDA`, con sacudida de cámara y el fondo `NADIE VIENE · SÁLVATE TÚ`.
  - Póster Flip #2 amarillo eléctrico y negro: `DESDE HOY`, el sello `LEY DE ACERO`, `1 · 30 DÍAS SIN CULPAR` / `2 · QUEJA → ACCIÓN` / `3 · RESUELVE HOY` con ✓, y el sello `SIN PATEARLO MÁS`.
  - Etiquetas: `[ ESPERANDO RESCATE ]`, las cuatro tarjetas serif crema («cuando llegue una buena oportunidad», «cuando alguien reconozca mi talento», «cuando mi familia me apoye», «cuando el país mejore»), `EL VOLANTE DE TU VIDA`, `NI SABEN MANEJAR LA SUYA`, `VERDAD QUE DUELE`, `TE HACE INVENCIBLE`, `TOCAS FONDO`, `¿QUIÉN?`, `TU PROPIO HÉROE`, `NI UN JEFE` / `NI UN GOBIERNO` / `NI LA SUERTE` (tachadas), `TUS DOS MANOS · HOY`, `SÁLVATE TÚ MISMO` y `O QUÉDATE ESPERANDO` (tachada con «siempre»).
  - Cierre: `TOMA EL VOLANTE HOY` (crema) / `SÉ TU PROPIO HÉROE` (negro sobre amarillo eléctrico).
- **Entorno 3D (reglas extra: rico y en capas):** el pasillo sombrío: piso de piedra, zócalo, tubos fluorescentes que parpadean, tres puertas laterales `CERRADO`, el reloj de pared parado, el cartel `ESPERE SU TURNO`, papelera, planta muerta, papeles por el suelo, la silla metálica y al fondo la puerta roja con marco de neón y el letrero `SALIDA`; el volante luminoso 3D que gira solo en la oscuridad; el pozo de piedra (muro curvo, brocal, rocas, charco, musgo, cielo nocturno con estrellas) con 12 escalones de piedra que suben hacia el haz de luz amarilla y la meseta de la salida, donde espera el segundo volante.
- **Física y cámara (reglas 7–9):**
  - Sentado en la silla con los pies plantados en el piso, mirando la puerta; se encorva y mira al techo mientras gira el volante.
  - Al fondo del pozo, encorvado y luego mirando hacia arriba; se yergue, aprieta los puños, se le encienden las manos y sube los 12 escalones **de perfil** (con chispas en cada pisada); arriba alza el puño y agarra el volante con las dos manos.
  - Primerísimos planos: la cara mirando la puerta, el volante que gira solo, la cara al fondo del pozo mirando al cielo (dos veces), las manos que se encienden y las manos que agarran el volante.
  - Sacudida de cámara en el portazo, «puerta», «volante», «tocas», «pozo», «héroe», cada escalón, «manos», «sálvate», «siempre», «sígueme» y el golpe final.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–5.5 s | El pasillo y la puerta roja; `[ ESPERANDO RESCATE ]` | Portazo (3 s), sello |
| 5.5–20.76 s | El volante que gira solo; las cuatro tarjetas «cuando…» | Whoosh, sellos |
| 20.76–28.64 s | Al fondo del pozo mirando al cielo vacío; `¿QUIÉN?` | — |
| 28.64–30.45 s | `NADIE.` sobre negro | Silencio seco, eco hueco |
| 30.45–37.39 s | Póster Flip #1 rojo: `NADIE VA A / VENIR A SALVARTE` | DROP (29.45 s) |
| 37.39–48.39 s | Las manos se encienden; sube los 12 escalones de perfil hacia la luz | Chispa, pasos |
| 48.39–61.0 s | Póster Flip #2 amarillo: la ley de acero 1-2-3 | Flip, tres dings |
| 61.0–67.8 s | Las manos agarran el volante; `TOMA EL VOLANTE HOY` / `SÉ TU PROPIO HÉROE` | Motor (sálvate), golpe final (66.9 s) |

**Mezcla (QC sobre el MP4):** −13.7 LUFS integrados, pico −0.9 dBFS (audio AAC a 262 kbps), voz (stem) −14.0 LUFS; música bajo la voz −26.3..−24.2 dB; la voz 7.8–8.1 dB por encima; último segundo −12.0 dB; SFX clave: drop 29.46 s / chispa 41.40 s / motor 61.58 s / golpe final 66.91 s. Vídeo de 83 MB (por debajo del límite de 100 MB de GitHub).

## 78. Temporada 8 · E03: ¿«NO TENGO DINERO»? ¡PERO SÍ PARA FIN DE SEMANA! — T8 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s8_e03/`)

- **Archivos:**
  - Vídeo: `output/s8_e03_fugas_fin_de_semana_es.mp4` (77.4 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto: `output/preview_s8_e03_es.jpg`.
- **Voz:** `voces_t8/s8_e03_voz.mp3` (76.2 s) a −14 LUFS; tiempos por palabra de Whisper en `voz_palabras.json` (corregido a mano: el arranque de «¡Rápido!»).
- **Música:** «61 - Shadow Lady (Instrumental) - Portwave» [T8 Punk], en dos tramos: el archivo desde el principio hasta el silencio y otra vez desde 35.37 s para que su gran entrada caiga justo en el DROP (40.18 s, «¡No te falta dinero!»).
  - Silencio seco de 37.57 a 38.55 s a unos −40 dB; `TUS CAPRICHOS.` en rojo sobre negro con un golpe seco.
- **Ajuste a la voz real:** la billetera se abre en polvo al empezar; el neón `[ VIERNES · MAGIA $$$ ]` se enciende con «magia»; los recibos caen desde «comida» hasta «tarjeta»; la caja registradora suena en 24 s; las barras del estado de cuenta suben con «necesidades» y «caprichos»; cada fuga se sella con «cosas», «vida» y «ladrillo»; los ✓ caen en «nada», «cobres» y «vuelta»; los barrotes de tarjeta se rompen con «financiar» (71.0 s); la bóveda se abre con «respeta»; el golpe final cae en 76.5 s.
- **Paleta:** negro carbón `#08090C`, verde neón `#00FF85`, rojo peligro `#EC1D16`, papel crema `#F5F0E8` y oro kintsugi `#FFB703`.
- **Tipografía póster:**
  - `TUS CAPRICHOS.` rojo sobre negro puro tras el silencio seco.
  - Póster Flip #1 rojo peligro: `NO TE FALTA` / `DINERO` (verde sobre negro) / `TE SOBRAN` / `FUGAS` (con chorreones) y el sello `PARA TAPAR EL VACÍO`, con sacudida de cámara y el fondo `FUGAS · CAPRICHOS`.
  - Póster Flip #2 papel crema: `REGLA DE HIERRO`, el sello `ESTE MES`, `1 · CANCELA 2 FUGAS` / `2 · APARTA 10% PRIMERO` / `3 · INVIERTE EN TI` con ✓, y el sello `ANTES DE GASTAR`.
  - La tarjeta dividida (sin tapar cabeza ni piernas): `LIBRO / HABILIDAD` con «uy, qué caro» y «ahorita no» tachados y `✗ «MUY CARO»`, contra `DELIVERY + FIESTA + 4 APPS` con `+ DELIVERY`, `+ SALIDAS`, `+ 4 SUSCRIPCIONES` y `✓ «PASA LA TARJETA»`.
  - Etiquetas: `SALDO: $0,00`, `¡MAGIA!`, `POBREZA SELECTIVA`, `ABRE TUS GASTOS`, `¿PREMIO? NO: FUGA`, `GASTAS LO QUE NO TIENES`, `FUGA 1/3 · SELLADA` (y 2/3, 3/3), `CADA PESO = LIBERTAD`, `BARROTES DE CRÉDITO` y `TU PROPIA JAULA` (tachada).
  - Cierre: `RESPETA TU DINERO` (crema) / `NO FINANCIES TU JAULA` (negro sobre verde neón).
- **Entorno 3D (reglas extra: rico y en capas):**
  - El depa del viernes: piso de madera, alfombra, ventana a la ciudad de noche, sofá, repisa con libros, lámpara, cajas de delivery (`DELIVERY`, `PIZZA`, `SUSHI`), la mesa con la billetera de cuero que se abre vacía y el neón verde del viernes; 22 recibos 3D que caen aleteando y se quedan planos sobre la mesa y el piso.
  - La oficina negra con el estado de cuenta gigante (renglones de gastos en rojo) y sus barras 3D `NECESIDADES 22%` (verde) y `CAPRICHOS 78%` (roja, que aplasta a la verde), con monedas regadas al pie.
  - El sótano con la tubería dorada (bridas, pernos, tubos verticales, el manómetro en rojo) y tres fugas que escupen chorros rojos sobre charcos; cada una queda sellada con un anillo kintsugi que brilla en verde.
  - La jaula de barrotes gigantes de tarjeta de crédito (aros de oro arriba y abajo) y, en la pared del fondo, la bóveda de acero y oro `TU LIBERTAD` que se abre en luz verde.
- **Física y cámara (reglas 7–9):**
  - De pie frente a la mesa, los pies plantados; mira la billetera, se encoge de hombros, se emociona con el neón, rechaza el libro, festeja el viernes, levanta el celular y pasa la tarjeta.
  - Frente al estado de cuenta señala los gastos y retrocede al ver los caprichos.
  - En el sótano camina **de perfil** junto a la tubería (tres tramos de 4 pasos con su SFX) y sella cada fuga con las dos manos encendidas en verde neón y oro; alza el puño con «libertad».
  - En la jaula agarra un barrote, empuja y los barrotes del frente salen volando y caen girando; camina **de perfil** (6 pasos) hacia la bóveda y alza el puño.
  - Primerísimos planos: la billetera vacía, la cara al pasar la tarjeta, las barras del estado de cuenta (dos veces), la cara helada, las manos sellando la primera y la tercera fuga, y las manos en el barrote.
  - Sacudida de cámara en «magia», «viernes», la caja registradora, «tarjeta», «caprichos», cada fuga sellada, «libertad», «financiar», «respeta», «sígueme» y el golpe final.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–8.16 s | La billetera vacía en polvo; `SALDO: $0,00`; el neón `[ VIERNES · MAGIA $$$ ]` | Polvo, clic del neón |
| 8.16–28.92 s | La tarjeta dividida; los recibos 3D que caen | Sellos, papeles, caja registradora (24 s), tarjeta |
| 28.92–37.57 s | El estado de cuenta: `CAPRICHOS 78%` aplasta a `NECESIDADES 22%` | Whoosh |
| 37.57–40.13 s | `TUS CAPRICHOS.` sobre negro | Silencio seco, golpe seco |
| 40.13–43.91 s | Póster Flip #1 rojo: `NO TE FALTA DINERO / TE SOBRAN FUGAS` | DROP (40.18 s) |
| 43.91–55.6 s | Sella de perfil las tres fugas de la tubería dorada | Pasos, siseos |
| 55.6–70.4 s | Póster Flip #2 crema: la regla de hierro 1-2-3 | Flip, tres dings |
| 70.4–77.4 s | Rompe los barrotes de tarjeta y camina a la bóveda; `RESPETA TU DINERO` / `NO FINANCIES TU JAULA` | Metal que se rompe (71.0 s), pasos, bóveda, golpe final (76.5 s) |

**Mezcla (QC sobre el MP4):** −13.3 LUFS integrados, pico −3.5 dBFS (audio AAC a 260 kbps), voz (stem) −14.0 LUFS; música bajo la voz −26.9..−24.4 dB; la voz 7.9–8.3 dB por encima; último segundo −12.0 dB; SFX clave: golpe seco 38.57 s / drop 40.19 s / barrotes 71.05 s / golpe final 76.53 s. Vídeo de 94 MB (por debajo del límite de 100 MB de GitHub).

## 79. Temporada 8 · E04: ¿«ESTOY MUY OCUPADO»? ¡OCUPADO NO ES PRODUCTIVO! — T8 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s8_e04/`)

- **Archivos:**
  - Vídeo: `output/s8_e04_ocupado_no_productivo_es.mp4` (75.4 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto: `output/preview_s8_e04_es.jpg`.
- **Voz:** `voces_t8/s8_e04_voz.mp3` (74.1 s) a −14 LUFS; tiempos por palabra de Whisper en `voz_palabras.json` (corregido a mano: el arranque de «¡Frena!», «Cero.» y «Estar»).
- **Música:** «62 - Live Another Day (Instrumental) - Kordhell» [T8 Punk], en dos tramos: el archivo desde el principio hasta el silencio y otra vez desde 16.66 s para que su gran entrada caiga justo en el DROP (34.65 s, «¡Estar ocupado no es ser productivo!»).
  - Silencio seco de 33.83 a 34.62 s a unos −40 dB; `CERO.` gigante en naranja fuego sobre negro con un golpe seco (33.5 s).
- **Ajuste a la voz real:** la rueda chirría a los 3 s; el reloj pasa de `09:00` a `21:00` con «nueve»; los íconos giran más rápido con «irrelevantes» y «agotado»; la rueda se clava con chispas en «frena» (24.5 s); salta fuera de la rueda con «haces»; empuja la roca dorada en 4 pasos y la suelta con «única» (41.3 s); las 10 tareas caen desde «realmente», una cada 0.12 s; la mira se enfoca y suena el clic en 51.9 s; los ✓ caen en «pena», «correos» y «energía»; el marcador tacha la tarea #1 con «impacto»; el golpe final cae en 74.6 s.
- **Paleta:** negro carbón `#08090C`, naranja fuego `#FF5E00`, azul cobalto `#1E5BFF`, papel crema `#F5F0E8` y amarillo eléctrico `#FFE600`.
- **Tipografía póster:**
  - `CERO.` naranja sobre negro puro antes del silencio seco.
  - Póster Flip #1 naranja fuego: `OCUPADO` / `≠` / `PRODUCTIVO` / `ES HUIR DE` / `LO DIFÍCIL` (amarillo sobre negro) y el sello `BÁJATE DE LA RUEDA`, con sacudida de cámara y el fondo `OCUPADO · RUEDA`.
  - Póster Flip #2 papel crema: `REGLA DEL FRANCOTIRADOR`, la mira limpia que se enfoca con la etiqueta `MAÑANA`, y `1 · 1 TAREA CLAVE` / `2 · PRIMERO EN EL DÍA` / `3 · NO A LO URGENTE` con ✓ amarillos.
  - Reloj 24 h limpio `09:00` → `21:00` (x 310..770, dentro de 130..950).
  - Etiquetas: `¿«MUY OCUPADO»?`, `[ AVANCE: 0.0 CM ]` (parpadea con «centímetro»), `HÁMSTER MÁS VELOZ`, `MISMO CENTÍMETRO`, `40 MENSAJES IRRELEVANTES`, `ORDENAR CARPETAS`, `COLOR DE LA AGENDA`, `3 REUNIONES = 1 AUDIO`, `AGOTADO`, `0 PIEDRAS MOVIDAS`, `¡FRENA!`, `UNA SOLA COSA`, `DE TODO LO QUE HICISTE`, `¿CUÁNTO TE ACERCÓ?`, `A TU META MÁS GRANDE`, `10 TAREAS FÁCILES`, `LA ÚNICA INCÓMODA`, `MOVIMIENTO SIN DIRECCIÓN` (tachada), `= AGOTAMIENTO DISFRAZADO`, `MENOS RUIDO` y `TAREA #1 · HECHA`.
  - Cierre: `MENOS RUIDO, MÁS IMPACTO` (crema) / `BÁJATE DE LA RUEDA HOY` (negro sobre naranja fuego).
- **Entorno 3D (reglas extra: rico y en capas):**
  - La nave oscura con tiras de neón cobalto y naranja, pedestales y la rueda de hámster gigante (aros naranja, 40 travesaños alternos naranja/cobalto, rayos, buje y patas de acero) que gira en sentido contrario a la carrera.
  - La oficina del caos: alfombra, pared cobalto, escritorio con laptop encendida, papeles y taza; la roca gigante intacta `[ META REAL ]` con piedras sueltas; 14 sobres, carpetas y relojes 3D que giran en órbita alrededor del héroe.
  - La nave del empujón: la misma rueda (con un hueco abierto para salir), la roca dorada kintsugi `[ 1 TAREA CLAVE ]` y una fila de 10 tareas de papel en dominó (`RESPONDER MAILS`, `ORDENAR CARPETAS`, `COLOR AGENDA`, `REUNIÓN`, `NOTIFICACIONES`, `CHAT DEL GRUPO`, `PESTAÑAS`, `ARCHIVAR`, `LIMPIAR ESCRITORIO`, `REVISAR REDES`) que salen volando y quedan planas en el piso.
  - La sala de la pizarra: piso de madera, neones, cajas de distracciones apagadas y la pizarra `MAÑANA · #1 LA TAREA QUE ASUSTA` donde el trazo amarillo eléctrico crece de izquierda a derecha.
- **Física y cámara (reglas 7–9):**
  - Corre **de perfil** a toda velocidad dentro de la rueda: las pisadas resbalan hacia atrás sobre los travesaños y nunca avanza.
  - En la oficina, agotado junto a la roca: mira el celular, teclea, mira el reloj, se encoge de hombros, se apoya en las rodillas y levanta la vista hacia la roca.
  - Con «¡Frena!» la rueda se clava con chispas naranjas; trastabilla, jadea, se seca la frente y se queda helado con «Cero.».
  - Salta por el hueco de la rueda, aterriza y empuja la roca **de perfil** (4 pasos con su SFX) con las manos pegadas a la roca y encendidas en amarillo y naranja; la roca rueda dejando una estela de oro y derriba las 10 tareas.
  - Tacha la tarea #1 con el marcador (la mano sigue el trazo) y alza el puño.
  - Primerísimos planos: los pies en la rueda, la rueda que se clava con chispas, la cara en «¿cuánto?», las manos en la roca dorada y la mano tachando la tarea #1.
  - Sacudida de cámara durante la carrera, en «hámster», «agotado», «frena», «cuánto», el aterrizaje, «única», «realmente», «impacto», «sígueme» y el golpe final.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–7.4 s | Corre de perfil en la rueda gigante; `[ AVANCE: 0.0 CM ]` | Engranajes, chirrido (3 s) |
| 7.4–24.42 s | La oficina del caos: íconos en órbita, reloj `09:00` → `21:00`, la roca `[ META REAL ]` | Sellos por cada tarea |
| 24.42–33.4 s | La rueda se clava con chispas; la cara en «¿cuánto?» | Frenazo (24.4 s) |
| 33.4–34.62 s | `CERO.` sobre negro | Golpe seco (33.5 s), silencio seco |
| 34.62–38.69 s | Póster Flip #1 naranja: `OCUPADO ≠ PRODUCTIVO / ES HUIR DE LO DIFÍCIL` | DROP (34.65 s) |
| 38.69–49.33 s | Salta de la rueda, empuja la roca dorada y tumba las 10 tareas | Whoosh, pasos, roca (41.3 s), papeles |
| 49.33–68.57 s | Póster Flip #2 crema: la mira y la regla 1-2-3 | Clic de enfoque (51.9 s), tres dings |
| 68.57–75.4 s | Tacha la tarea #1 en amarillo; `MENOS RUIDO, MÁS IMPACTO` / `BÁJATE DE LA RUEDA HOY` | Marcador, golpe final (74.6 s) |

**Mezcla (QC sobre el MP4):** −13.5 LUFS integrados, pico −3.4 dBFS (audio AAC a 268 kbps), voz (stem) −14.0 LUFS; música bajo la voz −26.1..−24.0 dB; la voz 7.8–8.5 dB por encima; último segundo −12.1 dB; SFX clave: golpe en CERO. 33.50 s / drop 34.67 s / roca 41.29 s / golpe final 74.62 s. Vídeo de 92 MB (por debajo del límite de 100 MB de GitHub).

## 80. Temporada 8 · E05: ¿«NO CONFÍO EN MÍ»? ¡PORQUE NUNCA CUMPLES LO QUE TE PROMETES! — T8 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s8_e05/`)

- **Archivos:**
  - Vídeo: `output/s8_e05_cumple_tu_palabra_es.mp4` (67.0 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto: `output/preview_s8_e05_es.jpg`.
- **Voz:** `voces_t8/s8_e05_voz.mp3` (65.8 s) a −14 LUFS; tiempos por palabra de Whisper en `voz_palabras.json` (corregido a mano: el arranque de «Jamás.»).
- **Música:** «63 - Phonky Town (Instrumental) - PlayaPhonk» [T8 Punk], en dos tramos: el archivo desde el principio hasta el silencio y otra vez desde 15.86 s para que su gran entrada caiga justo en el DROP (30.44 s, «Tu confianza...»).
  - Silencio seco de 29.86 a 30.42 s a unos −40 dB, tras «...lo que haces contigo».
- **Ajuste a la voz real:** en la voz real «Jamás.» cae en 26.8 s (no en 29.9 s), así que `JAMÁS.` entra ahí con su golpe seco y el negro sigue con `ESO HACES CONTIGO.` hasta el silencio; el cristal se agrieta con «porque» (2.8 s); la alarma suena con «mañana»; los 5 manotazos al despertador caen desde «apagas» (9.5 s); las tarjetas caen con «mañana», «hoy» y «esta»; las X de la barra de confianza aparecen de «fallara» a «10»; cada día kintsugi se suelda con «reputación», «hechos» y «acero» (la forja); los ✓ caen en «horas», «ganas» y «caminar»; el golpe final cae en 66.3 s.
- **Paleta:** negro carbón `#08090C`, magenta ácido `#FF006E`, oro kintsugi `#FFB703`, papel crema `#F5F0E8` y blanco puro `#FFFFFF`.
- **Tipografía póster:**
  - `JAMÁS.` blanco con halo magenta sobre negro puro, y `ESO HACES` / `CONTIGO.`.
  - Póster Flip #1 magenta ácido: `CONFIANZA =` / `CUMPLIR` (oro sobre negro) / `TU PALABRA`, la tarjeta «frases bonitas» tachada y el sello `FRENTE AL ESPEJO: NO`, con sacudida de cámara y el fondo `PALABRA · CUMPLE`.
  - Póster Flip #2 papel crema: `RECONSTRUYE TU PALABRA`, el sello `HOY MISMO`, `1 · 1 PROMESA EN 24H` / `2 · CÚMPLELA SIN EXCUSAS` / `3 · 7 DÍAS DE ACERO` con ✓ y el sello `MIRA TU POSTURA`.
  - Despertador 24 h limpio `06:00` (x 310..770, dentro de 130..950) que tiembla y destella en cada manotazo.
  - Etiquetas: `¿NO CONFÍAS EN TI?`, `[ PROMESAS ROTAS ]`, `HISTORIAL DE PROMESAS ROTAS`, `5 ALARMAS APAGADAS`, `0 ENTRENOS`, `MARTES: TOALLA TIRADA`, `TU MENTE: «NO TE CREO»`, `SI UN AMIGO...`, `TE FALLA 9 DE 10`, `¿CONFIARÍAS EN ÉL?`, `LA CONFIANZA REAL`, `[ DÍA 1 ✓ · DÍA 2 ✓ · DÍA 3 ✓ ]` (se va llenando), `REPUTACIÓN CONTIGO MISMO`, `DE ACERO` y `CADA PROMESA ROTA TE PUDRE`.
  - Cierre: `TU PALABRA VALE ORO` (crema) / `CUMPLE HOY` (negro sobre oro kintsugi).
- **Entorno 3D (reglas extra: rico y en capas):**
  - La sala del espejo: piso de piedra, neones magenta y oro, mesita con vela, perchero, cajas; el espejo de pared gigante con marco de acero y neón magenta, cristal oscuro semitransparente y, detrás, el reflejo del héroe; las grietas 3D en blanco que luego se sueldan en oro kintsugi brillante.
  - El cuarto al amanecer: ventana con el cielo magenta-naranja, la cama con la cobija revuelta, el buró con el despertador LED `06:00` que se aplasta en cada golpe, el sillón con cojín, la lámpara de pie, la alfombra, la toalla magenta que vuela al piso y las tres tarjetas de promesas en serif cursiva («mañana sí», «hoy entreno», «esta semana no fallo») que caen y se parten en dos al tocar el piso.
  - La sala negra con el tablero gigante `CONFIANZA`: 10 celdas, solo la primera encendida y parpadeando en rojo y magenta, 9 X rojas que aparecen una a una y el marcador LED `1 / 10 · 10%`.
  - El camino de oro: piso negro con vetas kintsugi doradas encendidas, faroles de oro y neones magenta al fondo.
- **Física y cámara (reglas 7–9):**
  - Frente al espejo retrocede cuando el cristal se agrieta y se tapa la cara; su reflejo niega con la cabeza, decepcionado.
  - Sentado en la cama aplasta 5 veces el despertador con la mano (la mano llega a la tapa del despertador en cada golpe); se hunde en el sillón; se levanta prometiendo con el brazo arriba, se encorva y tira la toalla.
  - Frente al tablero mira la barra y se encoge de hombros con «¿confiarías?».
  - En la sala del espejo, con las grietas soldándose en oro (también las venas kintsugi de su cuerpo), camina **de perfil** 4 pasos hacia el espejo (su reflejo lo imita en espejo), alza el puño con «acero» y se tapa la cara con «te pudre por dentro».
  - Camina **de perfil** 8 pasos por el camino de oro con aura dorada y alza el puño con «cumple».
  - Primerísimos planos: el cristal que se agrieta, la mano que aplasta el despertador, la barra de confianza 1/10, la cara en «¿confiarías?», el espejo soldado en oro y la caminata de oro de perfil.
  - Sacudida de cámara en «porque», cada manotazo, «sillón», «tiraste», «9», «confiarías», cada día soldado, «acero», «rompes», «sígueme» y el golpe final.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–5.0 s | El espejo se agrieta; el reflejo niega con la cabeza; `[ PROMESAS ROTAS ]` | Zumbido del espejo, cristal (2.8 s) |
| 5.0–21.45 s | El despertador `06:00` aplastado 5 veces, el sillón, la toalla y las tarjetas de promesas que se parten | Alarma, manotazos, tarjetas, sillón, toalla |
| 21.45–26.7 s | La barra de confianza `1 / 10 · 10%` con las 9 X; la cara en «¿confiarías?» | Zumbido de error |
| 26.7–30.42 s | `JAMÁS.` y `ESO HACES CONTIGO.` sobre negro | Golpe seco, silencio seco (29.86–30.42 s) |
| 30.42–33.85 s | Póster Flip #1 magenta: `CONFIANZA = CUMPLIR TU PALABRA` | DROP (30.44 s) |
| 33.85–44.35 s | El espejo y el héroe se sueldan en oro, día 1, 2 y 3; camina de perfil y alza el puño | Forja dorada, pasos kintsugi |
| 44.35–60.4 s | Póster Flip #2 crema: la regla 1-2-3 | Flip, tres checks dorados |
| 60.4–67.0 s | Camina de perfil por el camino de oro; `TU PALABRA VALE ORO` / `CUMPLE HOY` | Pasos, golpe final (66.3 s) |

**Mezcla (QC sobre el MP4):** −13.4 LUFS integrados, pico −3.6 dBFS (audio AAC a 267 kbps), voz (stem) −14.0 LUFS; música bajo la voz −26.1..−24.6 dB; la voz 8.0–8.4 dB por encima; último segundo −12.1 dB; SFX clave: cristal 2.88 s / golpe de JAMÁS. 26.64 s / drop 30.52 s / golpe final 66.33 s. Vídeo de 82 MB (por debajo del límite de 100 MB de GitHub).

## 81. Temporada 8 · E06: ¿«NO PUEDO MADRUGAR»? ¡TE ACUESTAS A LAS DOS VIENDO BASURA! — T8 PUNK, formato narrado de alto voltaje (español, 100 % original) (`s8_e06/`)

- **Archivos:**
  - Vídeo: `output/s8_e06_gana_la_noche_es.mp4` (76.4 s, 1080x1920, 30 fps; stickman a 12 fps).
  - Hoja de contacto: `output/preview_s8_e06_es.jpg`.
- **Voz:** `voces_t8/s8_e06_voz.mp3` (75.2 s) a −14 LUFS; tiempos por palabra de Whisper en `voz_palabras.json` (corregidos a mano: «Anoche.» en 37.19–37.58 s y «una alarma»).
- **Música:** «64 - Prince of Darkness (Instrumental) - SHADXWBXRN» [T8 Punk], en dos tramos: el archivo desde el principio hasta el silencio y otra vez desde 15.52 s para que su gran entrada caiga justo en el DROP (38.28 s, «Tu mañana...»).
  - Silencio seco de 37.58 a 38.24 s a unos −40 dB, justo después de «Anoche.».
- **Ajuste a la voz real:** «Anoche.» suena en 37.19 s (Whisper lo marcaba en 37.54 s), así que el negro con `ANOCHE.` entra en 37.08 s y la pantalla del celular se apaga con su clic en 36.9 s.
- **Paleta:** negro carbón `#08090C`, rojo alarma `#EC1D16`, amarillo eléctrico `#FFE600`, papel crema `#F5F0E8` y azul noche `#1E5BFF`.
- **Tipografía póster:**
  - `ANOCHE.` en rojo alarma con halo sobre negro puro.
  - Póster Flip #1 rojo alarma: `TU MAÑANA`, la tarjeta «se gana al despertar» tachada, `GANA LA NOCHE` (amarillo sobre negro), `GANA TU VIDA`, el sello `GUERRERO A LAS 06:00` y la tarjeta «adolescente sin control» tachada, con sacudida en el drop.
  - Póster Flip #2 papel crema: `PROTOCOLO DE ESTA NOCHE`, el sello `SIN EXCUSAS`, `1 · ALARMA PARA DORMIR` / `2 · 30 MIN SIN PANTALLAS` / `3 · PIES AL SUELO EN 5S` con ✓ y el sello `SIN NEGOCIAR`.
  - Reloj 24 h limpio (x 310..770): `02:00` → `23:00` → `00:00` → `02:00` → `06:00` en rojo alarma; `22:30` y `06:00` en amarillo eléctrico.
  - Etiquetas: `ODIAS LAS CONSECUENCIAS`, `[ 02:00 AM · BASURA ]`, `SABOTAJE NOCTURNO`, «solo un episodio más», «5 minutos el celular», «memes que ni dan risa», `MEDIO MUERTO`, «mi cuerpo no está hecho para madrugar» (tachada), `¡PARA!`, `¿A QUÉ HORA PERDISTE TU MAÑANA?`, `06:00 · LA ALARMA` (tachada), `ANOCHE · LA PANTALLA`, `DOMINA TU NOCHE`, `[ PANTALLA: OFF ]`, `DOMINA TU MAÑANA`, `DOMINA TU VIDA`, `CELULAR LEJOS DE LA CAMA`, `LUZ FUERA · A DORMIR`.
  - Cierre: `GANA LA NOCHE` (crema) / `APAGA LA PANTALLA HOY` (negro sobre amarillo eléctrico).
- **Entorno 3D (reglas extra: rico y en capas):**
  - El cuarto de las 2 AM bañado en luz azul de pantalla: la cama con edredón azul revuelto y almohada, el buró con el despertador LED que cambia de hora y latas, la tele al pie de la cama con un "episodio" animado, la ventana con la ciudad de noche y la luna (gris azulada a las 6), la cortina, el escritorio con monitor y latas, la pila de ropa, la repisa con libros, los pósters `NO SLEEP` y `24/7`, la alfombra y, lejos de la cama, la cómoda con la lámpara cálida.
  - La azotea al amanecer: piso de concreto, barandal, tinaco, caseta, antenas con luces rojas, franjas de luz, dos capas de ciudad recortada y el sol gigante amarillo eléctrico que sube detrás.
- **Física y cámara (reglas 7–9):**
  - En la cama con las piernas sobre el edredón: el celular ilumina su cara; a las 11 mira la tele; a las 2 se frota los ojos rojos; a las 6 aplasta el despertador con la mano (la mano llega al despertador del buró), queda medio muerto y se queja con los brazos abiertos.
  - Con «¡Para!» levanta la cabeza; en el interrogatorio vuelve al celular con los ojos rojos irritados que reflejan la pantalla.
  - A las 22:30 apaga el celular y lo deja en el buró (la mano llega a la tapa del buró) y se relaja.
  - Camina **de perfil** 6 pasos por la azotea bajo el amanecer amarillo.
  - En la cómoda deja el celular (la mano llega a la tapa) y apaga la lámpara; en la azotea alza el puño con «apaga».
  - Primerísimos planos: la cara con los ojos ardiendo, los ojos rojos que reflejan la pantalla en el interrogatorio, y las manos dejando el celular y apagando la lámpara.
  - Sacudida de cámara en cada cambio de hora, la alarma, el manotazo, «¡Para!», el apagado del celular, «vida», la lámpara, «sígueme» y el golpe final.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–9.3 s | El cuarto azul a las `02:00`; `[ 02:00 AM · BASURA ]` | Notificaciones del celular |
| 9.3–28.45 s | El reloj `23:00 → 00:00 → 02:00 → 06:00` con las tarjetas; la tele, el celular, los ojos rojos, el despertador aplastado y la queja | Cambios de hora, alarma (23.3 s), manotazo |
| 28.45–37.08 s | `¡PARA!` y el primerísimo plano de los ojos rojos; `ANOCHE · LA PANTALLA` | Golpe de ¡PARA!, clic de la pantalla (36.9 s) |
| 37.08–38.28 s | `ANOCHE.` sobre negro | Golpe seco, silencio seco (37.58–38.24 s) |
| 38.28–47.72 s | Póster Flip #1 rojo: `GANA LA NOCHE / GANA TU VIDA` | DROP (38.28 s), tachones, sello |
| 47.72–52.8 s | 22:30: apaga el celular; 06:00: camina de perfil bajo el sol amarillo | Clic del celular, pasos |
| 52.8–69.42 s | Póster Flip #2 crema: el protocolo 1-2-3 | Tres checks |
| 69.42–76.4 s | Deja el celular en la cómoda y apaga la lámpara; en la azotea, `GANA LA NOCHE` / `APAGA LA PANTALLA HOY` | Clic de la lámpara, golpe final (75.2 s) |

**Mezcla (QC sobre el MP4):** −13.8 LUFS integrados, pico −2.7 dBFS (audio AAC a 273 kbps), voz (stem) −14.0 LUFS; música bajo la voz −26.8..−24.1 dB; la voz 7.9–8.3 dB por encima; último segundo −12.1 dB; SFX clave: alarma y manotazo 24.16 s / clic y ANOCHE 36.90 s / drop 38.29 s / final 75.23 s.

## 82. S8 E07 — «¿"No tengo talento"? ¡El talento sin disciplina se pudre!» (`s8_e07/`, 84.9 s, Temporada 8 · modo PUNK)

- **Salida:** `output/s8_e07_talento_sin_disciplina_es.mp4` (1080×1920, 30 fps, 84.9 s, 83 MB) + `output/preview_s8_e07_es.jpg`.
- **Voz:** `voces_t8/s8_e07_voz.mp3` (83.69 s), transcrita con Whisper en `s8_e07/voz_palabras.json`. «Obsesión.» se ajustó a mano a 38.48–39.24 s (su energía real) y «supere» se corrigió a «supera».
- **Música:** `beats edit/65 - Override (Instrumental) - KSLV Noh [T8 Punk].mp3`, en dos tramos: el archivo desde 0.00 s hasta 39.24 s (su gran entrada de 21.68 s cae en «alguien menos inteligente»), silencio seco a −40 dB en 39.24–40.20 s, y el archivo desde 44.81 s, de modo que su gran entrada (44.86 s) cae en el DROP (40.25 s, «El talento sin disciplina…»).
- **Paleta:** negro carbón `#08090C`, cian neón `#00E5FF`, rojo sangre `#E51C23`, papel crema `#F5F0E8`, oro kintsugi `#FFB703`.
- **Gráfica 2D (pósters y rótulos):**
  - `OBSESIÓN.` monumental en oro sobre negro puro, con grietas de oro que se abren.
  - Póster Flip #1 rojo sangre: `DISCIPLINA >` / `TALENTO FLOJO`, el sello `SE PUDRE EN EL SOFÁ` y un sofá crema con el trofeo agrietado tirado encima.
  - Póster Flip #2 papel crema: `TU VENTAJA DESDE HOY`, `1 · 90 DÍAS EN 1 HABILIDAD` / `2 · 1 HORA DIARIA` / `3 · MIDE REPETICIONES` con ✓, y los sellos `AUNQUE DEN PENA` → `REPS > APLAUSOS`.
  - Contador cian `REP #001 → #500 → #1,000` (2D y en la cara del bloque), que destella con cada golpe.
  - Etiquetas: «NO NACÍ CON TALENTO», `¡QUÉ ALIVIO!`, `[ TALENTO DESPERDICIADO ]`, `GENIOS QUE NUNCA TRABAJARON`, `LA EXCUSA FAVORITA`, `SEMANA 2: SE RINDE`, las tres excusas en serif tachadas, `TÚ: EN LA GRADA`, `COMPADECIÉNDOTE`, `MENOS TALENTO · MÁS REPS`, `EL MISMO GOLPE · MIL VECES`, `TE VA A PASAR POR ENCIMA`, `IMPARABLE`, `¿QUÉ LO PUSO AHÍ ARRIBA?`, `¿GENÉTICA MÁGICA?` (tachada), `MIL HORAS QUE NADIE VIO`, `EL MÁS BRILLANTE` (tachada), `EL QUE SIGUE`, `LOS DEMÁS SE CANSARON`, `LA DISCIPLINA SIEMPRE...`, `APLASTA AL TALENTO FLOJO`.
  - Cierre: `OBSESIÓN > TALENTO` (crema, sobre un velo oscuro) / `90 DÍAS SIN PARAR` (negro sobre cian neón).
- **Entorno 3D (reglas extra: rico y en capas):**
  - La galería del talento desperdiciado: piso de piedra pulida, muro y columnas con grietas rojas que brillan, seis pedestales con trofeos polvorientos (copas, estrellas, esferas) y placas `GENIO 2009`, `PRODIGIO`, `TALENTO NATO`…, conos de luz, telarañas, cintas rojas y el neón roto `SALÓN DE LA FAMA` que parpadea.
  - El gimnasio: piso de caucho con la pista roja y sus líneas, muro de concreto con tiras de neón cian y el letrero `REPETIR · REPETIR · REPETIR`, la grada de tres filas con butacas rojas, el bloque cian con su base de acero, aristas de neón y el contador en su cara, el marcador de repeticiones, la torre-podio de tres bloques con filos dorados y el `1`, el reflector, bancas con toallas y botellas, conos y pesas.
  - El estudio de la gráfica: piso con rejilla cian, panel negro con rejilla y ejes crema, el eje `DÍA 1 · MES 2 · AÑO 1 · AÑO 5 · VIDA`, la línea roja `TALENTO` (alta el día 1, desplomada en el mes 2) y la dorada `CONSTANCIA` que sube hasta `CIMA`, con sus etiquetas siguiendo la punta.
- **Física y cámara (reglas 7–9):**
  - En la galería se burla, ríe, señala los trofeos e imita las tres excusas; en la grada se hunde con la cabeza entre las manos.
  - **De perfil** golpea el bloque 14 veces (el puño llega a la cara del bloque; el bloque retrocede, brilla y suelta chispas cian en cada golpe).
  - En la cima de la torre-podio alza los brazos bajo el reflector dorado; señala la gráfica y alza el puño con «vida».
  - Camina **de perfil** 13 pasos por la pista.
  - El bloque #1,000 se agrieta en oro con «aplasta» y estalla: 14 pedazos vuelan con gravedad y rebotan en el piso, entre chispas de oro kintsugi.
  - Primerísimos planos: la cara burlona («nació con un don»), el puño contra el bloque, la cara sudada con ojos de oro y el puño que rompe el bloque #1,000.
  - Sacudida de cámara en cada golpe, «cementerio», las excusas, «Obsesión», «constancia», «vida», el bloque, «sígueme» y el golpe final.

| Tiempo | Imagen | Audio |
|---|---|---|
| 0–18.96 s | La galería de trofeos polvorientos; `[ TALENTO DESPERDICIADO ]`; las tres excusas tachadas | Sello (4.63 s), golpes de las excusas |
| 18.96–21.6 s | Hundido en la grada | — |
| 21.6–28.47 s | De perfil golpea el bloque cian; `REP #001 → #1,000` | Golpes rítmicos (21.7–27.7 s) |
| 28.47–34.63 s | En la cima de la torre-podio; `IMPARABLE` | — |
| 34.63–38.4 s | Primerísimo plano: sudor y ojos de oro; `MIL HORAS QUE NADIE VIO` | — |
| 38.4–40.25 s | `OBSESIÓN.` sobre negro | Golpe seco (38.38 s), silencio seco (39.24–40.20 s) |
| 40.25–44.1 s | Póster Flip #1 rojo: `DISCIPLINA > / TALENTO FLOJO` | DROP (40.25 s), sello |
| 44.1–52.56 s | La gráfica: el talento se desploma y la constancia sube | Desplome, subida |
| 52.56–59.6 s | Camina de perfil por la pista | Pasos, tachón |
| 59.6–75.18 s | Póster Flip #2 crema: la ventaja 1-2-3 | Tres checks |
| 75.18–78.32 s | Primerísimo plano: rompe el bloque #1,000 | Explosión (76.7 s) |
| 78.32–84.9 s | `OBSESIÓN > TALENTO` / `90 DÍAS SIN PARAR` | Golpe final (83.95 s) |

**Mezcla (QC sobre el MP4):** −13.6 LUFS integrados, pico −2.2 dBFS, voz (stem) −14.0 LUFS; música bajo la voz −27.4..−24.5 dB; la voz 7.9–10.1 dB por encima; pausas −17/−16 dB; último segundo −12.0 dB. SFX clave (pico): `OBSESIÓN.` 38.38 s, DROP 40.26 s, bloque 76.78 s, golpe final 83.97 s.

**Nota de codificación:** el primer render pesó 103 MB (sobre el límite de 100 MB de GitHub); se recodificó a 7.6 Mbps (83 MB) y `render.cjs` usa ahora `-maxrate 8.5M -bufsize 17M`.

## 83. S8E08 — «¿Esperando el momento perfecto? ¡El momento perfecto es un mito!»

- **Vídeo:** `output/s8_e08_momento_perfecto_mito_es.mp4` (60,9 s, 1080×1920, 30 fps) · vista previa `output/preview_s8_e08_es.jpg`.
- **Audio:** −12,4 LUFS, pico −2,5 dBFS; voz 7,9–10,1 dB por encima de la música «66 - Slay (Instrumental)» [T8 Punk]. Martillazo en «Nunca.» (23,24 s), silencio seco 23,71–24,48 s, drop con acelerón en 24,52 s, la línea `[ HOY ]` se rompe en 54,0 s y golpe final en 59,95 s.
- **Escenas:** avenida mojada de noche con fachadas de neón y faroles de sodio; él sentado en la caja `ESPERANDO` bajo la tormenta mientras caen las cuatro tarjetas «cuando…»; primerísimo plano de la cara fiera en «Nunca.»; `NUNCA.` rojo sobre negro; póster naranja `EL MOMENTO PERFECTO / NO EXISTE` con los sellos `ES UN MITO` e `INVENTADO POR TU MIEDO`; carrera de perfil bajo la lluvia en la que cada semáforo pasa a verde a su paso (`CANSADOS`, `SIN DINERO`, `CON DUDAS`, `EN EL CAOS`, `ARRANCARON`); póster amarillo y negro `REGLA DE COMBATE` 1-2-3; primerísimo plano del pie que rompe la línea `[ HOY ]` entre chispas amarillas; cierre `ARRANCA EN EL CAOS` / `EMPIEZA HOY MISMO`.
- **Fuentes:** `s8_e08/` (`scene.js`, `audio.py`, `render.cjs`, `qc.py`, `voz_palabras.json`).

## 84. S8E09 — «¿"Qué van a pensar de mí"? ¡Nadie está pensando en ti!»

- **Vídeo:** `output/s8_e09_nadie_piensa_en_ti_es.mp4` (83,5 s, 1080×1920, 30 fps) · vista previa `output/preview_s8_e09_es.jpg`.
- **Audio:** −13,4 LUFS, pico −3,3 dBFS; voz 8,1–10,7 dB por encima de la música «67 - Warning (Instrumental)» [T8 Punk]. Aplauso solitario con eco en «Nadie compró boleto», silencio seco de 1,40 s (35,09–36,49 s), golpe seco en «No te acuerdas.» (36,48 s), drop en 38,36 s, risas de 10 segundos, puerta metálica en «puerta» (52,26 s), palanca que apaga el foco en «Hazlo» (76,2 s) y golpe final en 82,3 s.
- **Escenas:** teatro vacío de 500 butacas (20 filas × 25) con foco magenta desde la cabina, proscenio con neón y la marquesina `[ 0 ESPECTADORES ]`; él paralizado en el escenario; plano de la sala vacía; fantasmas translúcidos en las butacas que se disuelven en humo mientras caen las tres tarjetas «qué van a pensar»; primerísimo plano a cámara en la prueba rápida; `NO TE / ACUERDAS.` sobre negro; póster magenta `NADIE ESTÁ / PENSANDO EN TI` con las tres cabezas que solo piensan «YO»; la jaula con el cronómetro `RISAS: 10 s`, `SEGUNDO 11`, `PRISIONERO` y la puerta que se abre (`ESTUVO ABIERTA`); sale de perfil hacia la salida cian; póster crema `LIBÉRATE HOY` 1-2-3; primerísimo plano de la mano que jala la palanca del foco; cierre `HAZLO SIN PERMISO` / `ROMPE LA JAULA MENTAL`.
- **Fuentes:** `s8_e09/` (`scene.js`, `audio.py`, `render.cjs`, `qc.py`, `voz_palabras.json`).

## 85. T8 E10 — «¿"Y si me quedo solo por cambiar"? ¡Mejor solo subiendo que acompañado hundiéndote!» (gran final de la T8)

- **Vídeo:** `output/s8_e10_mejor_solo_subiendo_es.mp4` (88,1 s, 1080×1920, −13,0 LUFS, pico −3,4 dBFS; voz 7,8–10,2 dB sobre la música). Hoja de contacto: `output/preview_s8_e10_es.jpg`.
- **Fuentes:** `s8_e10/` (`scene.js`, `audio.py`, `render.cjs`, `qc.py`, `voz_palabras.json`).
- **Música:** «Psycho Cruise (Instrumental)» (`beats edit/68`), empalmada: silencio seco 47,33–48,51 s y la gran entrada del archivo (95,06 s) cae en el DROP (48,55 s, «No puedes escalar una montaña…»).
- **Escenas:** la escalera monumental de piedra negra con columnas de grietas de oro; él en el piso de abajo entre su círculo gris (`[ ¿Y SI ME QUEDO SOLO? ]`, `[ FILTRA TU CÍRCULO ]`) mientras se enciende el primer peldaño de oro → sube de perfil los 20 peldaños, que se encienden bajo cada pisada, y los braseros prenden a su paso; los de abajo le lanzan «exagerado» y «uy, ya cambiaste mucho», que se queman → arriba se da la vuelta y el círculo gris se tapa la cara (`YA NO ERES SU ESPEJO`) → camina solo por la niebla dorada hacia el arco de luz (`ETAPA SILENCIOSA`) → primerísimos planos (`NO ES UN CASTIGO`, `TE LIMPIA EL CAMINO`, `SOLO · HACIA ARRIBA`) → silencio con una flecha de oro → póster rojo `SOLO SUBIENDO >` / `ACOMPAÑADO HUNDIÉNDOTE` con la montaña kintsugi y el sello `GENTE QUE AMA QUEDARSE ABAJO` → al pie de la montaña, encorvado, suelta las cadenas grises, que caen al piso con gravedad (`¡SUÉLTALOS!`) → sube las terrazas de roca con vetas de oro hasta la meseta, donde lo reciben tres siluetas de oro (`TU GENTE`, `TU MISMO IDIOMA`) → póster crema `LEY FINAL · T8` (1-2-3 con ✓ y `RESPETO, NO LÁSTIMA`) → primer plano en la cima frente al amanecer y el boom de `CON ORGULLO` → título `SIGUE SUBIENDO` / `SIN MIRAR ATRÁS · FIN T8`.
- **SFX:** escalón de oro, sello, pasos en piedra, tarjetas y fuego, latido, drop, cadenas, pasos en la montaña, coro de oro, checks, boom épico y golpe final (picos clave: drop 48,56 s, cadenas 53,82 s, orgullo 82,03 s, final 87,21 s).
