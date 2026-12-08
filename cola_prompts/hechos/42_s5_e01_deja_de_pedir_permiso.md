# S5E01 — «¡Deja de Pedir Permiso!» (Temporada 5 · Modo PUNK · Fusión `@liesyoutell2` + 3D Multicolor)

## 0. INSPECCIÓN OBLIGATORIA DE REFERENCIA ANTES DE PROGRAMAR
Antes de escribir `scene.js`, **inspecciona estos 3 archivos ya presentes en el repositorio**:
- `referencias_t5/storyboard_liesyoutell2_ref1.jpg` (video viral de 10M views de `@liesyoutell2`)
- `referencias_t5/storyboard_liesyoutell2_ref2.jpg` (video viral de 1.8M views de `@liesyoutell2`)
- `referencias_t5/ref_liesyoutell2_10M.mp4` (referencia completa de ritmo, cortes de polaridad y tipografía cinética)

**OBJETIVO EXPERIMENTAL DE TEMPORADA 5 (PRUEBA Y ERROR):**
Fusionar la **tipografía cinética tipo póster y los cambios bruscos de color/polaridad** de `@liesyoutell2` + **UNA PALETA CON MÁS COLORES VIBRANTES** con **NUESTRO STICKMAN 2D ORGÁNICO DE SIEMPRE** (trazo de tinta vivo a 12 fps, rim-light, Kintsugi, actuación visceral) dentro de **entornos 3D ricos a 30 fps**.
- Formato: **1080×1920 vertical (9:16), 30 fps** (stickman animado a 12 fps).
- Duración total: **`49.5 s`** (voz real dura `48.26 s`, dejar `1.24 s` de cierre explosivo con golpe de música).
- Archivo de voz obligatorio: **`voces_t5/s5_e01_voz.mp3`** (`48.26 s`, 48 kHz mono — tono PUNK rápido y gritado).
- Archivo de música obligatorio: **`beats edit/31 - The Rebel Path Cello - Cyberpunk 2077 [T5 Punk].mp3`** (seleccionar un segmento de alta energía con cello industrial + batería agresiva desde el segundo `0.0 s` y drop potente en `31.1 s`).
- Salida final: `output/s5_e01_deja_de_pedir_permiso_es.mp4` + `output/preview_s5_e01_es.jpg` (contact sheet 4×3 o 6×2).

---

## 1. PALETA MULTICOLOR PUNK DE ESTE EPISODIO
No nos quedamos solo en azul/ámbar ni solo en rojo/negro. Usamos **5 colores de alto voltaje**:
1. **Negro Mate Carbón (`#0A0A0C`)** — base industrial oscura.
2. **Papel Crema Editorial (`#F4EFEA`)** — para flashes de polaridad ("Poster Flips") tipo `@liesyoutell2`.
3. **Rojo Señal (`#EC1D16`)** — rabia, urgencia, palabras gritadas y sellos de alerta.
4. **Amarillo Eléctrico Punk (`#FFD600`)** — descargas, etiquetas rebeldes y chispas de ruptura.
5. **Ámbar Kintsugi + Cobalto Frío (`#FF9E00` / `#2E6BFF`)** — contraste 3D en iluminación del taller y grietas doradas del protagonista.

---

## 2. SISTEMA DE SUBTÍTULOS CINÉTICOS ESTILO `@liesyoutell2` (OBLIGATORIO)
Usa Whisper (o alineación palabra por palabra en `s5_e01/voz_palabras.json`) sobre `voces_t5/s5_e01_voz.mp3`.
- **NO pongas una barrita aburrida fija siempre abajo.** Los subtítulos son **TIPOGRAFÍA PÓSTER INTEGRADA EN LA COMPOSICIÓN** (arriba, centro-izquierda o bloque inferior limpio, cambiando de zona según el plano, siempre dentro de la zona segura `left >= 90px, right >= 150px, top >= 190px, bottom >= 300px` y **NUNCA encima de la cabeza del stickman**).
- **Fuente Principal (Grito / Narración):** Sans-serif geométrica **ULTRA-BOLD ALL-CAPS** (Montserrat Black / Anton / Impact, tracking apretado, sin contorno negro sucio, puro contraste cromático). Bloques cortos de **2 a 4 palabras gigantes** apiladas en 1–3 líneas que aparecen con golpe (`scale pop` / `slam`) al compás exacto de cada palabra. Palabras clave en **Rojo Señal `#EC1D16`** o **Amarillo Eléctrico `#FFD600`**.
- **Fuente Secundaria (Excusas / Preguntas sarcásticas):** **Serif cursiva editorial entre comillas** (estilo `"I'm awake."` de `storyboard_liesyoutell2_ref1.jpg`) para `«¿Un aplauso?»`, `«¿Ya estás listo?»`, `«¿Caer mal?»`.
- **Sellos / Tarjetas Punk:** Badges sólidos de alto contraste (`[ PERMISO ]`, `[ ADORNO ]`, `[ SIN EXCUSA ]`) con inclinación `-2°` a `+2°` y micro-vibración en los gritos.
- **Tildes y signos impecables en español:** `Á, É, Í, Ó, Ú, Ñ, ¿, ¡`.

---

## 3. GUION EXACTO Y PLANIFICACIÓN VISUAL SINCRONIZADA (`0.0 s` → `49.5 s`)

### Escena 1 (`0.00–8.37 s`) — HOOK EXPLOSIVO EN LA CÁPSULA DE CEMENTO
- **Voz:** `0.00–0.80`: *"¡Basta ya!"* · `1.30–7.58`: *"¿Qué demonios estás esperando? ¿Un aplauso? ¿Una señal del cielo? ¿Que alguien venga a decirte que ya estás listo?"* (pausa `7.58–8.37 s`).
- **Visual 3D + Póster:** Arranque *in media res* (`0.00 s`) con golpe seco: **Extreme Close-Up** de nuestro stickman golpeando con el puño el interior de una cápsula/bloque de concreto y vidrio industrial agrietado en un taller 3D iluminado con neón cobalto y focos amarillos colgantes. Al sonar `«¿Un aplauso?»`, `«¿Una señal del cielo?»`, `«¿Que alguien venga a decirte...?»`, aparecen **3 tarjetas gráficas tipo `@liesyoutell2`** (fondo crema/negro con serif cursiva sarcástica e íconos vectoriales: manos aplaudiendo, nube con flecha, sello verde `APROBADO`) mientras nuestro stickman las mira con rabia contenida.

### Escena 2 (`8.37–10.13 s`) — POSTER FLIP #1: «¡DESPIERTA!»
- **Voz:** `8.37–9.30`: **GRITO:** *"¡DESPIERTA!"* (pausa `9.30–10.13 s`).
- **Visual (Corte Polaridad `@liesyoutell2`):** Flash brutal a **fondo Rojo Señal sólido `#EC1D16`** con textura sutil de grano de papel. Nuestro stickman en tinta negra/blanca ultra-nítida en primer plano gritando hacia la cámara, con **tipografía gigante apilada** `¡DESPIERTA!` en **Amarillo Eléctrico `#FFD600`** y `camera-shake` real + onda expansiva concéntrica.

### Escena 3 (`10.13–23.97 s`) — LA JAULA DE LAS MIRADAS (3D + TARJETAS CREMA)
- **Voz:** `10.13–18.81`: *"Te pasas la vida pidiendo permiso para respirar. Mirando de reojo a ver si les gusta. Encogiéndote para no incomodar a gente que ni siquiera paga tus cuentas."* (pausa `18.81–19.68`) · `19.68–22.98`: *"¡Te están robando los años y tú les estás dando las gracias!"* (pausa `22.98–23.97`).
- **Visual:** Pasillo industrial 3D con jaulas metálicas y siluetas grises de público observándolo desde arriba (ojos estilizados tipo `@liesyoutell2` en rojo y amarillo). Nuestro stickman camina **de perfil** encogido sosteniendo un cartel negro `[ PERMISO ]`. En `19.68 s`, **Poster Flip #2 a fondo Papel Crema `#F4EFEA`**: reloj gigante rojo girando hacia atrás robándole años mientras el stickman en tinta negra hace una reverencia ridícula y la tipografía gigante apila: `TE ESTÁN / ROBANDO / LOS AÑOS` (rojo) + `"gracias"` en serif cursiva sarcástica.

### Escena 4 (`23.97–31.10 s`) — EL MIEDO REAL + HARD SILENCE DROP
- **Voz:** `23.97–26.65`: *"¿Te da miedo caer mal? ¿Te da miedo equivocarte?"* (pausa `26.65–27.47`) · `27.47–30.36`: *"¡Que te dé miedo llegar a los sesenta sin haber intentado NADA!"* (pausa `30.36–31.10 s` — **HARD SILENCE DROP: música cae a `-40 dB` en `30.40–31.05 s`**).
- **Visual:** Corte rápido a negro carbón con **Extreme Close-Up** de los ojos de nuestro stickman encendiéndose en amarillo eléctrico (`23.97 s`). En `27.47 s`, un contador gigante flip-clock estilo `@liesyoutell2` corre frenético `20 → 30 → 45 → 60` en Rojo Señal sobre un calendario 3D ardiendo; la palabra **`NADA`** golpea la pantalla en rojo enorme con vibración. En `30.40 s`, silencio seco: el protagonista toma un martillo pesado 3D que chispea en ámbar/amarillo.

### Escena 5 (`31.10–45.15 s`) — CLÍMAX PUNK: REVENTAR EL MOLDE Y LA PUERTA
- **Voz:** `31.10–34.71`: *"¡Nadie te va a dar el permiso! ¡Nadie va a venir a abrirte la jaula!"* · `35.49–37.35`: *"Si el molde te queda chico, ¡RÓMPELO!"* · `37.89–39.94`: *"Si la puerta está cerrada, ¡TÍRALA ABAJO!"* · `40.59–44.23`: *"No viniste aquí a ser un adorno educado. ¡Viniste a hacer ruido!"* (pausa `44.23–45.15`).
- **Visual:** **EXPLOSIÓN DEL BEAT EN `31.10 s`!** Nuestro stickman con grietas **Kintsugi doradas y descargas amarillas** sale de perfil atacando el molde/jaula 3D:
  - En **`36.8 s` (`¡RÓMPELO!`)**: martillazo brutal con colisión real (Regla 9); bloques de cemento y vidrio vuelan en 3D con chispas rojas, amarillas y doradas + *camera-shake* + flash crema de 3 frames.
  - En **`39.2 s` (`¡TÍRALA ABAJO!`)**: patada frontal de perfil que derriba una puerta metálica gigantesca 3D hacia una explosión de luz amarilla, roja y naranja; las bisagras saltan con física real.
  - En **`42.8 s` (`¡VINISTE A HACER RUIDO!`)**: **Poster Flip #3 en Amarillo Eléctrico `#FFD600` y Negro** — ondas sonoras punk saliendo de nuestro stickman gritando con los brazos en alto, sello tachado en rojo `[ ADORNO EDUCADO ]`.

### Escena 6 (`45.15–49.50 s`) — CIERRE PÓSTER INOLVIDABLE
- **Voz:** `45.15–48.26`: *"¡Deja de pedir permiso y toma lo que es tuyo HOY!"* (`48.26–49.50` golpe final de música).
- **Visual:** Travelling lateral de perfil del stickman saliendo del taller en ruinas hacia una ciudad 3D nocturna teñida de neón rojo, ámbar y cobalto, mientras la cámara cierra en composición póster: nuestro stickman erguido con aura Kintsugi y arriba en tipografía gigante apilada:
  `SIN PERMISO` (blanco ultra-bold) / `TOMA LO TUYO HOY` (amarillo eléctrico sobre barra roja).

---

## 4. LAS 12 REGLAS TÉCNICAS OBLIGATORIAS (T2 + REGLAS EXTRA + T5 PUNK)
1. **Zona segura estricta:** todo texto, subtítulo, sello y reloj diegético dentro de `left >= 90px, right >= 150px, top >= 190px, bottom >= 300px`. Nunca espejar textos 3D ni cortar relojes/carteles en los bordes (`x: 130..950`).
2. **Tipografía cinética `@liesyoutell2`:** sans-serif ultra-bold all-caps + serif cursiva en excusas, máximo 2–4 palabras por bloque, sin encoger fuente, tildes impecables.
3. **Oclusión 3D real (`depthTest`) + rim-light:** el stickman nunca queda plano ni invertido contra luces fuertes.
4. **Legibilidad al 40% de brillo:** rim-light brillante (amarillo/cian/blanco según escena) incluso en fondos negros.
5. **Actuación orgánica punk (12 fps):** puños apretados, boca gritando, ceño furioso, respiración agitada, codos curvados — cero rigidez.
6. **Mezcla Audio Punk (Regla 6 + Regla 10):**
   - Voz `voces_t5/s5_e01_voz.mp3` en `~-14.0 LUFS` (compresión suave estilo rock 3:1 para controlar picos de gritos sin distorsión, true peak `<= -0.8 dBFS`).
   - Beat `31 - The Rebel Path Cello` con ducking agresivo: `-23` a `-25 dB` bajo voz normal, **Hard Cut Silence (`-40 dB`) en `30.40–31.05 s`** justo antes de *"¡Nadie te va a dar el permiso!"*, subiendo a `-16`/`-18 dB` en pausas y en el clímax `31.10–49.50 s` (manteniendo siempre `voz >= +7.5 dB` sobre música).
   - SFX punk (`-16` a `-19 dB`): golpe de martillo metálico (`36.8 s`), puerta derribada (`39.2 s`), vidrio rompiéndose, *whoosh* rápido en cada Poster Flip.
7. **Entornos 3D ricos (Regla 7):** taller con vigas, cables, focos colgantes, partículas de polvo/chispas, profundidad en 3 planos (excepto durante los 3 Poster Flips gráficos intencionales de 1–2 s).
8. **Caminatas de perfil / 3/4 (Regla 8):** jamás caminando de espaldas con zancadas laterales.
9. **Cero clipping (Regla 9):** pies apoyados en el suelo, martillo agarrado de verdad, escombros con física real; verificar recortes de contacto antes del render final.
10. **Audio Punk de Impacto (Regla 10):** Hard Cut Silence + sub-bajo + impactos sincronizados al frame con los gritos.
11. **Cinematografía Visceral (Regla 11):** mínimo 2 *Extreme Close-Ups* (puño en cápsula `0.0 s`, ojos encendidos `24.0 s`), *camera-shake* real en gritos/golpes y cortes rápidos cada `2–4 s`.
12. **Separación Cabeza-Texto (Regla 12):** ningún subtítulo, tarjeta o badge puede solaparse con la cabeza del stickman.
