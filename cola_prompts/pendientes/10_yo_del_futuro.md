Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Vamos a producir el **Piloto #10 en ESPAÑOL**: **`output/piloto_10_yo_del_futuro_es.mp4`** (**23 segundos exactos**, 1080x1920, H.264 + AAC), manteniendo nuestra identidad de marca (**Noir Ámbar + grietas doradas Kintsugi + stickman 2D con trazo de tinta a 12 fps sobre escaleras monolíticas 3D con lluvia y reflejos a 30 fps**).

### 1. REFERENCIA VISUAL Y AUDIO EXACTO
- **Referencia visual 3D (solo la estética de escaleras monolíticas 3D con bordes luminosos + lluvia + multitud abajo; SIN etiqueta BRO y SIN superdeportivos al final):** `videos virales/rise.of.within/01 - 2.4M - Leaving the crowd.mp4` (extrae 6 frames con `ffmpeg` primero para ver la perspectiva isométrica 3D, los bordes iluminados de cada escalón y la lluvia).
- **Audio exacto:** `beats edit/08 - Apathetic - Lxzt.mp3` cortado EXACTAMENTE desde **`0.0s` hasta `23.0s`** (23 segundos):
  - **0.0s – 7.5s:** música desde el segundo 0 (melodía clara, filtro muy leve `lowpass ~1100 Hz` solo los primeros 5s para dar textura atmosférica) + SFX realistas de lluvia cayendo sobre piedra y pasos mojados.
  - **7.75s – 9.25s:** aprovecha el bajón emocional natural del track (`-17.6 dB`) mientras el protagonista cae de rodillas; deja respirar la lluvia suave y un latido calmo.
  - **9.50s – 23.0s (DROP EMOCIONAL EXACTO en `9.50s` del MP3):** abre el filtro al 100%, mezcla cálida y envolvente (normalizado a `-12` / `-13 LUFS`), con *beat-sync* suave en las gotas de lluvia doradas y el brillo de las grietas Kintsugi.

### 2. HISTORIA LINEAL EMOCIONAL 100% ENTENDIBLE SIN LEER (ESPAÑOL)
Usa fuente limpia con soporte completo de tildes (`Á, É, Í, Ó, Ú, Ñ`) dentro de zonas seguras de TikTok:

- **0.0s – 5.2s (Salir de la multitud — Escaleras 3D bajo lluvia fría):**
  - Perspectiva isométrica 3D: abajo en la oscuridad azulada camina una multitud gris en suelo plano.
  - Nuestro stickman *Kintsugi* (con etiqueta sutil opcional `HOY`, grietas doradas tenues) se separa solo y comienza a subir unos **escalones monolíticos 3D enormes cuyos bordes se iluminan suavemente en ámbar** a medida que sube bajo lluvia diagonal azul fría.
  - Texto superior limpio (`0–5.0s`): `SUBIR SOLO DUELE AL PRINCIPIO.`

- **5.2s – 9.45s (La tormenta — Casi se rinde + La mano desde arriba):**
  - A gran altura, la lluvia y el viento azul frío se intensifican. El stickman resbala y **cae agotado de rodillas sobre un escalón mojado** (`7.2s–8.5s`), bajando la cabeza y mirando hacia atrás la multitud cómoda que dejó abajo.
  - Justo en **`8.5s–9.45s`** (en el silencio/bajón `-17.5 dB` del beat): un rayo de luz **ámbar cálido** cae desde el escalón superior y **una mano luminosa dorada se extiende hacia abajo ofreciéndole ayuda**.

- **9.50s – 16.5s (EL DROP en `9.50s` — Toma la mano y revelación):**
  - Exacto en `9.50s`: flash cálido sutil → agarra la mano; al contacto, **la lluvia fría azul se transforma en lluvia de gotas doradas cayendo suavemente** y las luces de los escalones arden en oro ámbar.
  - Sube al escalón y la cámara hace un plano medio revelador (`11.0s–14.0s`): quien lo levantó es una versión más erguida, serena y **completamente iluminada en oro Kintsugi de él mismo**, con etiqueta limpia y elegante: `TU YO DEL FUTURO`.
  - Entre `14.0s` y `16.5s`, ambos suben juntos los últimos escalones iluminados hacia la cima.

- **16.5s – 23.0s (La cima sin clichés — Libertad y fusión):**
  - Llegan arriba: **NO hay carros ni mansión**. Hay una gran plataforma serena abierta frente a un **amanecer ámbar inmenso con cielo abierto y polvo dorado flotando en 3D**.
  - `TU YO DEL FUTURO` le apoya la mano en el hombro en gesto de orgullo tranquilo y **se disuelve suavemente en luz dorada que envuelve a nuestro stickman**, dejándolo erguido, completo y mirando el horizonte.
  - Texto final en 2 golpes sincronizados al beat:
    `NO TE RINDAS EN LA TORMENTA.`
    `TU YO DEL FUTURO TE ESPERA ARRIBA.`

### 3. CONTROL DE CALIDAD OBLIGATORIO
1. Verifica con `ffprobe` (1080x1920, 23s, H.264 `yuv420p`, AAC 192 kbps) y confirma en la curva RMS la caída en `8.0–9.25s` y el drop limpio en `9.50s`.
2. Extrae una hoja de contacto de **12 fotogramas** (`output/preview_piloto_10_es.jpg`) e inspecciónala visualmente para confirmar:
   - Que la profundidad 3D de las escaleras con bordes luminosos y reflejos se ve espectacular en celular.
   - Que se entiende **100% sin leer**: subir solo → caer bajo la lluvia → mano dorada desde arriba → lluvia que se vuelve oro → amanecer abierto.
   - Tildes perfectas (`PRINCIPIO`, `TORMENTA`, `ESPERA`) y márgenes seguros de TikTok.
3. Guarda los scripts en `piloto_10/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
