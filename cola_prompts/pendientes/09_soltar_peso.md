Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Vamos a producir el **Piloto #09 en ESPAÑOL**: **`output/piloto_09_soltar_peso_es.mp4`** (**22 segundos exactos**, 1080x1920, H.264 + AAC), manteniendo nuestra firma visual (**Noir Ámbar + grietas doradas Kintsugi + stickman 2D con trazo de tinta a 12 fps sobre escena 3D con focos volumétricos a 30 fps**).

### 1. REFERENCIA VISUAL Y AUDIO EXACTO
- **Referencia visual (solo el escenario 3D de barras horizontales sobre el abismo + haces de luz volumétricos, SIN etiquetas TALENT/MOTIVATION/OBSESSION ni brazo rojo):** `videos virales/drleonkessel/05 - 2.5M - Talent Motivation Obsession.mp4` (extrae 6 frames con `ffmpeg` primero para ver la geometría de barras, plataforma y focos).
- **Audio exacto:** `beats edit/03 - DOOMTEKK (Slowed) - Vincce.mp3` cortado EXACTAMENTE desde **`2.25s` hasta `24.25s`** (22 segundos):
  - **0.0s – 7.5s:** música desde el segundo 0 (`2.25s–9.75s`, ligero `lowpass ~750 Hz`) + SFX metálicos de cadenas pesadas tensándose y viento profundo en el abismo.
  - **7.50s – 7.95s:** aprovecha el bajón natural del track en `7.75s` (`-17.2 dB`) justo antes del primer golpe.
  - **8.00s – 22.0s (DROP EXACTO en `10.25s` del MP3 — salto de +14.4 dB!):** abre el filtro al 100%, pegada máxima (normalizado a `-12` / `-13 LUFS`), y mete **3 impactos metálicos secos de cadena rompiéndose exactamente en `8.00s`, `8.75s` y `9.25s`** (coincidiendo con los 3 golpes fuertes de `-2.8 dB`, `-3.4 dB` y `-2.8 dB` del beat), más *beat-sync* visual al cruzar las barras desde `10.00s`.

### 2. HISTORIA LINEAL 100% ENTENDIBLE SIN LEER (ESPAÑOL)
Usa fuente limpia con tildes perfectas (`Á, É, Í, Ó, Ú, Ñ`) dentro de zonas seguras de TikTok:

- **0.0s – 5.2s (El peso invisible sobre el abismo):**
  - Encuadre lateral 3D sobre un abismo oscuro atravesado por filas de barras metálicas horizontales y haces de luz **azul-gris fríos**.
  - Nuestro stickman *Kintsugi* avanza con enorme dificultad de barra en barra porque **arrastra 3 cadenas gruesas atadas a sus tobillos con bloques oscuros pesados** (con etiquetas discretas grabadas en los bloques: `PASADO`, `CULPA`, `MIEDO`).
  - En `4.0s`, el peso lo jala hacia abajo: pierde una mano y **queda colgando de un solo brazo**, temblando sobre el abismo.
  - Texto superior limpio (`0–5.0s`): `NO TE FALTA FUERZA.`

- **5.2s – 7.95s (Tensión límite — Decisión):**
  - Plano más cercano: colgando de una mano sobre el vacío, mira hacia abajo las 3 cadenas tensas color azul frío.
  - Sus **grietas doradas Kintsugi** arden intensamente en pecho y brazo; sube la otra mano/pie para agarrar el primer eslabón tenso justo en el respiro de `7.75s`.

- **8.00s – 10.00s (TRIPLE GOLPE EN BEAT-SYNC — Romper las 3 cadenas):**
  - **`8.00s` (DROP):** flash dorado + shake → **rompe la 1.ª cadena (`PASADO`)**, que se precipita al vacío entre chispas doradas.
  - **`8.75s`:** segundo impacto → **rompe la 2.ª cadena (`CULPA`)**, cae al abismo.
  - **`9.25s`:** tercer impacto → **rompe la 3.ª cadena (`MIEDO`)**, explosión de chispas *Kintsugi* doradas.

- **10.00s – 17.5s (Liberación en luz Ámbar — Cruce imparable):**
  - Exacto en `10.00s` (pico máximo `-2.3 dB`): los haces de luz 3D cambian de azul frío a **ámbar dorado cálido** con polvo luminoso flotando.
  - Ya libre del peso, se balancea con fuerza y fluidez épica cruzando barra tras barra al ritmo del bombo (cámara 3D haciendo tracking lateral rápido + estela sutil de partículas doradas).

- **17.5s – 22.0s (Aterrizaje + Remate):**
  - Da un último salto limpio y aterriza firme sobre la plataforma iluminada en oro ámbar del otro lado. Mira atrás un segundo hacia el abismo oscuro donde cayeron las cadenas, respira erguido y camina hacia la luz.
  - Texto final en 2 golpes sincronizados al beat:
    `TE SOBRA PESO`
    `QUE YA NO ES TUYO.`

### 3. CONTROL DE CALIDAD OBLIGATORIO
1. Verifica con `ffprobe` (1080x1920, 22s, H.264 `yuv420p`, AAC 192 kbps) y confirma en la curva RMS el respiro en `7.75s` y los golpes en `8.00s`, `8.75s`, `9.25s` y `10.00s`.
2. Extrae una hoja de contacto de **12 fotogramas** (`output/preview_piloto_09_es.jpg`) e inspecciónala visualmente para confirmar:
   - Que las 3 cadenas y bloques colgando de los tobillos se ven clarísimos en celular en `0–7.5s`.
   - Que se entiende **100% sin leer** cuando rompe las cadenas en `8–9.5s` y luego vuela ligero por las barras bañadas en luz ámbar.
   - Sin tildes rotas y respetando zonas seguras de TikTok.
3. Guarda los scripts en `piloto_09/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
