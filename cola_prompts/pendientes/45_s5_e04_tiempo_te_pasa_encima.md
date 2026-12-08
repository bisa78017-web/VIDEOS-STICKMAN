# S5E04 — «¡El Tiempo Te Está Pasando por Encima!» (Temporada 5 · Modo PUNK · Fusión `@liesyoutell2` + 3D Multicolor)

## 0. INSPECCIÓN OBLIGATORIA DE REFERENCIA ANTES DE PROGRAMAR
Antes de escribir `scene.js`, **inspecciona estos 3 archivos ya presentes en el repositorio**:
- `referencias_t5/storyboard_liesyoutell2_ref1.jpg` (reloj alarma rojo, flip-clock y tarjetas crema)
- `referencias_t5/storyboard_liesyoutell2_ref2.jpg` (reloj en esquina, cuenta regresiva y flashcards crema/negro/rojo)
- `referencias_t5/ref_liesyoutell2_10M.mp4`

**OBJETIVO EXPERIMENTAL DE TEMPORADA 5 (PRUEBA Y ERROR):**
Tipografía póster cinética estilo `@liesyoutell2` + **paleta multicolor tipo afiche suizo punk (Amarillo Peligro + Rojo Alarma + Azul Cobalto + Papel Crema + Negro)** + **NUESTRO STICKMAN 2D ORGÁNICO DE SIEMPRE** (12 fps) en **entornos 3D ricos (30 fps)**. Es el episodio más corto y frenético (`39.3 s`): puro ritmo metralla sin un segundo muerto.
- Formato: **1080×1920 vertical (9:16), 30 fps**.
- Duración total: **`39.3 s`** (voz dura `38.06 s`, cierre explosivo hasta `39.3 s`).
- Voz obligatoria: **`voces_t5/s5_e04_voz.mp3`** (`38.06 s`, 48 kHz mono).
- Música obligatoria: **`beats edit/34 - Future Club - Perturbator [T5 Punk].mp3`** (seleccionar segmento con pulso acelerado estilo reloj industrial y drop explosivo en `23.68 s`).
- Salida final: `output/s5_e04_tiempo_te_pasa_encima_es.mp4` + `output/preview_s5_e04_es.jpg`.

---

## 1. PALETA MULTICOLOR PUNK DE ESTE EPISODIO (AFICHE SUIZO DE ALARMA)
1. **Negro Carbón (`#090A0E`)** — base de alto contraste.
2. **Amarillo Peligro (`#FFE600`)** — advertencia industrial, rayos y Poster Flips eléctricos.
3. **Rojo Alarma (`#FF1E27`)** — relojes, sellos `¡MENTIRA!` y urgencia extrema.
4. **Azul Cobalto Vibrante (`#1E5BFF`)** — cristal monumental del reloj de arena 3D y calendario gigante.
5. **Papel Crema Editorial (`#F4EFEA`)** — tarjetas sarcásticas de excusas y flashes secos.

---

## 2. SUBTÍTULOS CINÉTICOS ESTILO `@liesyoutell2` (OBLIGATORIO)
Usa Whisper (`s5_e04/voz_palabras.json`) sobre `voces_t5/s5_e04_voz.mp3`.
- **Tipografía póster integrada en escena** (zona segura estricta `left >= 90px, right >= 150px, top >= 190px, bottom >= 300px`, nunca encima de la cabeza del stickman ni cortada en bordes).
- **Contraste brutal de 2 fuentes:**
  - En `0.00–4.82 s`, las 4 excusas (`«Mañana.»`, `«¿El lunes?»`, `«Cuando tenga ganas.»`, `«Cuando esté todo listo.»`) aparecen en **serif cursiva editorial en comillas** sobre tarjetas Papel Crema que se apilan como hojas de calendario.
  - Desde `5.20 s` en adelante, **Sans-serif ULTRA-BOLD ALL-CAPS** gigante en bloques de **2–4 palabras** con palabra clave en **Rojo Alarma `#FF1E27`** o **Amarillo Peligro `#FFE600`**.
- **Sellos Punk:** sello rojo estampado con golpe `[ ¡MENTIRA! ]`, contador de años `2024 → 2025 → 2026 → 2027` y badge `[ HOY ]`.

---

## 3. GUION EXACTO Y PLANIFICACIÓN VISUAL SINCRONIZADA (`0.0 s` → `39.3 s`)

### Escena 1 (`0.00–5.20 s`) — HOOK METRALLA: LAS 4 EXCUSAS EN PAPEL CREMA
- **Voz:** `0.00–4.82`: *"«Mañana.» «¿El lunes?» «Cuando tenga ganas.» «Cuando esté todo listo.»"* (pausa `4.82–5.20 s`).
- **Visual (Homenaje directo a `@liesyoutell2`):** Fondo **Papel Crema `#F4EFEA`** con textura de papel. A cada frase (`0.0 s`, `1.1 s`, `2.3 s`, `3.5 s`) cae con golpe una tarjeta negra/cobalto tipo calendario mientras nuestro stickman en tinta negra las empuja despreocupado con un dedo y arriba un reloj rojo empieza a girar peligrosamente rápido.

### Escena 2 (`5.20–13.60 s`) — ¡MENTIRA! EL CALENDARIO TE DEVORA
- **Voz:** `5.20–13.05`: **EXPLOSIÓN:** *"¡MENTIRA! ¡TODO ESO ES MENTIRA! Llevas diciendo «el lunes» desde hace tres años. Y mientras tú te preparas el calendario te está devorando vivo."* (pausa `13.05–13.60 s`).
- **Visual:** En `5.20 s`, un sello gigantesco rojo `[ ¡MENTIRA! ]` aplasta las tarjetas con *camera-shake* y rompe el fondo crema revelando nuestro **mundo 3D**: el interior de un **reloj de arena monumental de cristal cobalto y acero amarillo** donde hojas gigantes de calendario (`LUNES`, `2024`, `2025`, `2026`) caen desde arriba como una avalancha sepultando al stickman hasta las rodillas.

### Escena 3 (`13.60–23.68 s`) — EL RELOJ NO ESPERA + HARD SILENCE DROP
- **Voz:** `13.60–14.83`: *"¡EL RELOJ NO ESPERA A NADIE!"* · `15.37–22.84`: *"No le importa tu miedo, no le importa tu trauma, no le importa que hoy no tengas motivación. Cada segundo que dudas... ¡NO VUELVE JAMÁS!"* (pausa `22.84–23.68 s` — **HARD SILENCE DROP: música cae a `-40 dB` en `22.90–23.62 s`**).
- **Visual:**
  - En `13.60 s`: **Poster Flip #1 en Amarillo Peligro `#FFE600` y Negro** — reloj alarma gigante rojo latiendo con `¡EL RELOJ / NO ESPERA / A NADIE!`.
  - `15.37–22.84 s`: vuelve al reloj de arena 3D; engranajes gigantes cobalto y amarillo giran implacables en el fondo mientras nuestro stickman corre **de perfil** intentando no ser enterrado por la arena gris. En `21.7 s` (`¡NO VUELVE JAMÁS!`), **Extreme Close-Up** de un grano brillante evaporándose al caer entre sus dedos.
  - En `22.90 s`, silencio seco: **Extreme Close-Up** del rostro decidido de nuestro stickman mirando la pared de cristal del reloj; sus venas Kintsugi se encienden en amarillo eléctrico.

### Escena 4 (`23.68–34.12 s`) — EMPIEZA MAL, HAZLO TEMBLANDO
- **Voz:** `23.68–25.90`: *"¿No sabes cómo empezar? ¡EMPIEZA MAL!"* · `26.61–28.55`: *"¿Te tiemblan las manos? ¡HAZLO TEMBLANDO!"* · `29.25–33.45`: *"Un paso feo hoy vale mil veces más que el plan perfecto que nunca vas a ejecutar."* (pausa `33.45–34.12`).
- **Visual:** **DROP SYNTH-PUNK EN `23.68 s`!**
  - En `24.5 s` (`¡EMPIEZA MAL!`): **Poster Flip #2 en Rojo Alarma `#FF1E27`** + stickman dando el primer puñetazo imperfecto pero feroz contra el cristal (`¡EMPIEZA MAL!` en amarillo gigante).
  - En `27.3 s` (`¡HAZLO TEMBLANDO!`): el stickman levanta los puños temblando ligeramente (micro-shake real en brazos!) y golpea otra vez: el cristal cobalto se raja en una telaraña luminosa amarilla y blanca.
  - En `29.25–33.45 s`: split-card rápido estilo `@liesyoutell2`: izquierda gris `PLAN PERFECTO = 0` vs derecha amarilla/cobalto `PASO FEO HOY = x1000` ganando por aplastamiento.

### Escena 5 (`34.12–39.30 s`) — CLÍMAX: ¡ROMPE EL CRISTAL!
- **Voz:** `34.12–35.01`: **GRITO:** *"¡ROMPE EL CRISTAL!"* · `35.54–38.06`: *"¡Deja de ensayar y sal a matarla hoy mismo!"* (`38.06–39.30` golpe final).
- **Visual:** En `34.12 s`, nuestro stickman salta de perfil atravesando de lleno la pared del reloj de arena 3D: cientos de fragmentos de cristal cobalto y arena convertida en chispas amarillo eléctrico y dorado estallan hacia la cámara (física 3D real, Regla 9) con *camera-shake*. Aterriza firme afuera en una plataforma luminosa multicolor mientras la cámara cierra en póster final:
  `ROMPE EL CRISTAL` (amarillo eléctrico) / `HOY MISMO` (crema sobre barra roja alarma).

---

## 4. LAS 12 REGLAS TÉCNICAS OBLIGATORIAS
Cumplir estrictamente las **12 reglas** (zona segura TikTok `left>=90, right>=150, top>=190, bottom>=300`, cero relojes/carteles cortados en bordes `x: 130..950`, tipografía `@liesyoutell2` con tildes impecables, `depthTest` + rim-light, actuación punk orgánica a 12 fps, entornos 3D ricos, caminatas/saltos de perfil o 3/4, cero clipping verificado, mínimo 2 *Extreme Close-Ups*, *camera-shake* en golpes, separación cabeza-texto).
- **Mezcla Audio Punk:** voz `voces_t5/s5_e04_voz.mp3` a `~-14.0 LUFS` (true peak `<= -0.8 dBFS`), beat `34 - Future Club - Perturbator` en `-23` a `-25 dB` bajo voz, **Hard Cut Silence `-40 dB` en `22.90–23.62 s`**, drop explosivo en `23.68 s` (`voz >= +7.5 dB` siempre), SFX de tic-tac rápido (`0.0–4.8 s`), sello golpeado (`5.20 s`), grieta de cristal (`27.3 s`) y gran explosión de cristal rompiéndose (`34.12 s`).
