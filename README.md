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
