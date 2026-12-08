# S5E09 — «¿"Estoy Planeando"? ¡Estás Jugando a la Oficina!» (Temporada 5 · Modo PUNK · Estilo `@liesyoutell2` + 3D)

## 0. INSPECCIÓN OBLIGATORIA DE REFERENCIA ANTES DE PROGRAMAR
Antes de escribir `scene.js`, **inspecciona estos archivos ya presentes en el repositorio**:
- `referencias_t5/ref_liesyoutell2_1.8M.mp4` y `referencias_t5/storyboard_liesyoutell2_ref2.jpg`
- `referencias_t5/ref_liesyoutell2_626K.mp4` y `referencias_t5/storyboard_liesyoutell2_ref3.jpg`

**MISIÓN:** Destrozar el perfeccionismo y los 40 tutoriales con el humor ácido y el ritmo cinético de `@liesyoutell2` + **paleta multicolor vibrante (Azul Cobalto Eléctrico + Naranja Peligro + Lima Neón + Papel Crema + Negro)** + **NUESTRO STICKMAN 2D ORGÁNICO DE SIEMPRE** (12 fps) en **entornos 3D ricos (30 fps)**.
- Formato: **1080×1920 vertical (9:16), 30 fps**.
- Duración total: **`68.9 s`** (voz real `67.69 s`, golpe final hasta `68.9 s`).
- Voz obligatoria: **`voces_t5/s5_e09_voz.mp3`** (`67.69 s`, 48 kHz mono — risita incrédula, voz burlona en «estoy investigando» y grito en «¡DESPIERTA!»).
- Música obligatoria: **`beats edit/39 - Roller Mobster - Carpenter Brut [T5 Punk].mp3`** (ritmo frenético de alta energía desde `0.0 s`, Hard Silence Drop en `30.25–30.98 s` y drop explosivo en `31.01 s`).
- Salida final: `output/s5_e09_jugando_a_la_oficina_es.mp4` + `output/preview_s5_e09_es.jpg`.

---

## 1. PALETA MULTICOLOR PUNK DE ESTE EPISODIO
1. **Negro Carbón (`#08090E`)** — ring de combate y contraste.
2. **Azul Cobalto Eléctrico (`#1B5CFF`)** — pantallas de tutoriales, carpetas infinitas y Poster Flips.
3. **Naranja Peligro (`#FF5500`)** — sellos de alerta, el grito `¡DESPIERTA!` y la pelea real.
4. **Lima Neón (`#B8FF00`)** — la versión fea publicada que gana por goleada.
5. **Papel Crema + Oro Kintsugi (`#F4EFEA` / `#FFC300`)** — flashcards `@liesyoutell2` y victoria en el ring.

---

## 2. SUBTÍTULOS CINÉTICOS ESTILO `@liesyoutell2` + REGLA 12B
Usa Whisper (`s5_e09/voz_palabras.json`) sobre `voces_t5/s5_e09_voz.mp3`.
- Sans-serif **ULTRA-BOLD ALL-CAPS** gigante (2–4 palabras por golpe) + **serif cursiva en comillas** para `«planeando»`, `«estoy investigando»`, `«maestro»`, `«genio»`.
- **Regla 12B:** cero solapamiento de subtítulos con tarjetas comparativas, cabeza o piernas del stickman; todo elemento de fondo dentro de `x: 130..950`.

---

## 3. GUION EXACTO Y PLANIFICACIÓN VISUAL SINCRONIZADA (`0.0 s` → `68.9 s`)

### Escena 1 (`0.00–6.08 s`) — HOOK BURLÓN: «¿PLANEANDO? ¡SEIS MESES Y CERO BORRADORES!»
- **Voz:** `0.00–5.73`: *"¿Planeando? ¡Llevas seis meses planeando y no has sacado ni un borrador, maestro!"* (pausa `5.73–6.08`).
- **Visual:** Oficina 3D iluminada en azul cobalto: una pizarra gigante detrás de nuestro stickman llena de flechas absurdas, post-its multicolor y diagramas enredados, pero en su escritorio una hoja totalmente en blanco marcada `[ BORRADORES: 0 ]` mientras un calendario marca `6 MESES`.

### Escena 2 (`6.08–18.07 s`) — STACCATO «TUTORIAL. LIBRETA.» → «¡JUGANDO A LA OFICINA!»
- **Voz:** `6.08–17.35`: *"Otro tutorial, otra libreta nueva, otro calendario con colores bonitos. Tutorial, libreta, tutorial, libreta. ¡No estás construyendo un imperio, ESTÁS JUGANDO A LA OFICINA, GENIO!"* (pausa `17.35–18.07`).
- **Visual:** Cortes relámpago estilo `ref_liesyoutell2_1.8M.mp4`: `TUTORIAL` (pantalla azul Play `▶`) → `LIBRETA` (cuaderno crema nuevo sin abrir) → `TUTORIAL` → `LIBRETA`, acumulándose en una pila absurda. En `14.5 s`, **Poster Flip #1 en Azul Cobalto `#1B5CFF` y Crema**: nuestro stickman sentado en un escritorio de juguete diminuto con una corbatita de papel y un sello naranja gigante `[ JUGANDO A LA OFICINA ]`.

### Escena 3 (`18.07–31.01 s`) — PÁNICO AL RIDÍCULO + HARD SILENCE DROP (`30.25–30.98 s`)
- **Voz:** `18.07–30.19`: *"¡NO TE FALTA INFORMACIÓN! Tienes todo el conocimiento del mundo en el bolsillo. Lo que tienes es pánico de empezar, que te quede feo y hacer el ridículo. Así que te escondes detrás de «estoy investigando»."* (pausa `30.19–31.01 s` — **HARD SILENCE DROP: música a `-40 dB` en `30.25–30.98 s`!**).
- **Visual:**
  - `18.07 s`: **Extreme Close-Up** de un celular abriéndose como biblioteca holográfica infinita azul/lima.
  - `25.0 s`: nuestro stickman se esconde literalmente detrás de una pared gigante de papel crema que dice en serif cursiva burlona `«Estoy investigando...»` mientras asoma un ojo asustado. En `30.25 s`, silencio total + grieta naranja partiendo la pared por la mitad.

### Escena 4 (`31.01–41.01 s`) — ¡DESPIERTA! EL OTRO YA TE SACÓ 2 AÑOS DE VENTAJA
- **Voz:** `31.01–40.19`: **EXPLOSIÓN:** *"¡DESPIERTA! El tipo que sabe la mitad que tú ya publicó diez veces, ya se equivocó diez veces, y ya te sacó dos años de ventaja mientras tú elegías la tipografía del título."* (pausa `40.19–41.01`).
- **Visual:** **DROP SYNTH-PUNK EN `31.01 s`!**
  - `31.01 s`: **Poster Flip #2 en Naranja Peligro `#FF5500`** con `¡DESPIERTA!` gigante en negro/crema + *camera-shake*.
  - `32.5 s`: carrera 3D **de perfil** en pista industrial: el corredor «novato» (lima neón) tropieza, se levanta (`#1`, `#3`, `#10 PUBLICADOS`) y sale disparado con ventaja de `+2 AÑOS`, mientras atrás en un escritorio azul oscuro el perfeccionista sigue moviendo con lupa las letras de un título (`A / A / A`).

### Escena 5 (`41.01–53.42 s`) — LO FEO PUBLICADO APLASTA A LO PERFECTO EN TU CABEZA
- **Voz:** `41.01–52.37`: *"¡LO FEO PUBLICADO APLASTA A LO PERFECTO EN TU CABEZA! El primer intento siempre da vergüenza. El primero de todos dio vergüenza. Pero nadie llega al intento cien sin tragarse el intento uno."* (pausa `52.37–53.42`).
- **Visual:**
  - `41.01 s`: dos tarjetas limpias (sin texto encima!): arriba nube gris transparente `PERFECTO EN TU CABEZA = 0` aplastada de golpe por un bloque sólido **Lima Neón `#B8FF00`** gigante `FEO PUBLICADO = REAL`.
  - `46.5 s`: escalera 3D monumental donde el escalón `#1` es tosco, chueco y humeante (`INTENTO 1`), pero al pisarlo firme nuestro stickman con aura Kintsugi sube de perfil hacia los escalones brillantes `#10 → #50 → #100`.

### Escena 6 (`53.42–68.90 s`) — PROTOCOLO `48 HORAS` + SUBE AL RING
- **Voz:** `53.42–64.22`: *"Cierra los tutoriales hoy. Cuarenta y ocho horas. Saca una versión fea y real al mundo. Arreglas en el camino. ¡DEJA DE PREPARARTE PARA UNA PELEA A LA QUE NI HAS SUBIDO!"* (pausa `64.22–65.29`) · `65.29–67.69`: *"Sígueme. Mañana te quito otra excusa."* (`67.69–68.90` remate).
- **Visual:**
  - `53.42 s`: nuestro stickman cierra de golpe 10 ventanas de tutoriales azules (`X`) y activa un temporizador limpio **`48:00`** en lima/naranja.
  - `59.5 s`: **Extreme Close-Up** de sus puños vendados en naranja/oro subiendo entre las cuerdas de un **ring de boxeo 3D** iluminado con reflectores cobalto, naranja y lima neón (guiño brutal al ring de `ref_liesyoutell2_10M.mp4`!).
  - `62.5–68.90 s`: plano heroico en el centro del ring listo para pelear + póster final limpio arriba:
    `48 HORAS · VERSIÓN 1` (crema) / `SUBE AL RING HOY` (lima neón sobre barra naranja).

---

## 4. LAS 12 REGLAS TÉCNICAS + REGLA 12B
Cumplir estrictamente las **12 reglas** + **12b** (safe-zone TikTok `left>=90, right>=150, top>=190, bottom>=300`, cero solapamiento con tarjetas/cabeza/piernas, tildes impecables `ÁÉÍÓÚÑ¿¡`, `depthTest` + rim-light, 12 fps orgánico, 3D rico 30 fps, caminatas/carreras siempre de perfil, cero clipping, 2+ Extreme Close-Ups, camera-shake).
- **Mezcla Audio Punk:** voz `voces_t5/s5_e09_voz.mp3` a `~-14.0 LUFS` (`true peak <= -0.8 dBFS`), beat `39 - Roller Mobster` en `-23` a `-25 dB` bajo voz, **Hard Cut Silence `-40 dB` en `30.25–30.98 s`**, drop en `31.01 s` (`voz >= +7.5 dB` siempre), SFX de clics/hojas (`7–12 s`), pared rompiéndose (`31.01 s`), bloque cayendo (`41.0 s`) y campana de ring de boxeo (`61.0 s`)!
