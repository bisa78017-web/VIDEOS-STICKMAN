Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Vamos a producir el **Piloto #08 en ESPAÑOL**: **`output/piloto_08_lampara_oscuridad_es.mp4`** (**22 segundos exactos**, 1080x1920, H.264 + AAC), manteniendo nuestra identidad visual (**Noir Ámbar + grietas doradas Kintsugi + stickman 2D con trazo de tinta a 12 fps sobre escena 3D con iluminación volumétrica a 30 fps**).

### 1. REFERENCIA VISUAL Y AUDIO EXACTO
- **Referencia visual (solo el recurso de escritorio nocturno con lámpara cálida + reloj pasando horas, SIN escuela, SIN exámenes A+, SIN ecuaciones ni etiquetas EGO/TALENT):** `videos virales/drleonkessel/01 - 5.4M - Orgueil carburant.mp4` (extrae 6 frames con `ffmpeg` primero para ver la composición de la lámpara nocturna y el reloj).
- **Audio exacto:** `beats edit/05 - BEHEMOTH (Slowed & Reverbed) - CHIEF DORO.mp3` cortado EXACTAMENTE desde **`13.0s` hasta `35.0s`** (22 segundos):
  - **0.0s – 5.5s:** música desde el segundo 0 (`13.0s–18.5s`, ligero `lowpass ~750 Hz`) + SFX tenues de murmullos/risas lejanas y papel arrugándose.
  - **5.75s – 6.20s (SILENCIO NATIVO DE `-44.3 dB` en `18.75s–19.00s` del MP3):** respeta ese silencio absoluto y mete únicamente un **CLIC mecánico seco y nítido de interruptor de lámpara en `6.05s`**.
  - **6.25s – 22.0s (DROP NUCLEAR en `19.25s` del MP3 — salto de +41 dB!):** abre el filtro al 100%, pegada máxima (normalizado a `-12` / `-13 LUFS`), con *beat-sync* visual exacto en cada bombo fuerte (`6.25s`, `7.00s`, `8.00s`, `8.75s`, etc.: cambios de día/noche en la ventana, pulso cálido de la lámpara y micro-zoom).

### 2. HISTORIA LINEAL 100% ENTENDIBLE SIN LEER (ESPAÑOL)
Usa tipografía limpia con soporte completo de tildes (`Á, É, Í, Ó, Ú, Ñ`) dentro de zonas seguras de TikTok:

- **0.0s – 4.5s (La mesa fría — Subestimado):**
  - Plano 3D de una mesa oscura iluminada en **azul-gris frío**. Nuestro stickman coloca con ilusión una hoja/boceto sencillo sobre la mesa.
  - Tres siluetas alrededor miran el boceto, **se echan a reír, niegan con la cabeza y vuelven a mirar sus celulares azules**.
  - Nuestro stickman recoge su hoja, le aparecen **grietas doradas Kintsugi tenues** en el pecho y se aleja en silencio.
  - Texto superior limpio (`0–4.3s`): `SE RÍEN CUANDO APENAS EMPIEZAS.`

- **4.5s – 6.25s (Cuarto oscuro + El clic en el silencio total):**
  - Corte a su habitación completamente a oscuras. Se sienta frente a un escritorio solitario con una lámpara apagada y una ventana oscura detrás.
  - Plano cercano en `5.5s–6.15s` (durante el silencio real `-44.3 dB` del track): apoya la mano sobre el interruptor de la lámpara… **`CLIC` en `6.05s`**.

- **6.25s – 16.0s (EL DROP en `6.25s` — Time-lapse hipnótico en luz Ámbar):**
  - Exacto en `6.25s`: **estallido cálido de luz ámbar dorada** desde la lámpara iluminando el escritorio, el polvo 3D flotando y las grietas *Kintsugi* del stickman.
  - La cámara 3D orbita lentamente alrededor del escritorio mientras ocurren 3 evoluciones sincronizadas al beat:
    1. En la ventana detrás **pasan velozmente noches con luna, lluvia y amaneceres dorados** + un reloj minimalista en la pared gira a toda velocidad.
    2. Sobre el escritorio, el boceto arrugado se multiplica en planos, piezas y prototipos hasta convertirse en una **obra/escultura geométrica dorada brillante**.
    3. Las grietas *Kintsugi* del protagonista se intensifican en oro sólido mientras trabaja concentrado sin distraerse.

- **16.0s – 22.0s (Regreso a la mesa — Contraste silencioso sin soberbia):**
  - Corte a la misma mesa azul fría del inicio: los 3 personajes siguen exactamente en la misma postura pegados a sus celulares.
  - Entra nuestro stickman erguido, irradiando luz ámbar con sus grietas *Kintsugi* completas, **pasa de largo sereno sin discutir ni buscar su aprobación** hacia una puerta bañada en luz dorada; al sentir su brillo, los 3 de la mesa bajan los celulares y lo miran irse en silencio.
  - Texto final en 2 golpes sincronizados al beat:
    `NO DISCUTAS EN LA MESA.`
    `TRABAJA EN LA OSCURIDAD.`

### 3. CONTROL DE CALIDAD OBLIGATORIO
1. Verifica con `ffprobe` (1080x1920, 22s, H.264 `yuv420p`, AAC 192 kbps) y confirma en la curva RMS el silencio exacto en `5.75s–6.00s` y el drop masivo en `6.25s`.
2. Extrae una hoja de contacto de **12 fotogramas** (`output/preview_piloto_08_es.jpg`) e inspecciónala visualmente para confirmar:
   - Que la transición de mesa azul fría → cuarto negro → explosión cálida de lámpara ámbar en `6.25s` se ve cinematográfica.
   - Que se entienden sin leer: las burlas iniciales, el clic de la lámpara, el paso del tiempo en la ventana/reloj y el cierre pasando de largo sin discutir.
   - Tildes perfectas (`RÍEN`).
3. Guarda los scripts en `piloto_08/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
