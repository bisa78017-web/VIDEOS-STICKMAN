# S5E03 — «¡Que Te Duela, Pero No Te Rindas!» (Temporada 5 · Modo PUNK · Fusión `@liesyoutell2` + 3D Multicolor)

## 0. INSPECCIÓN OBLIGATORIA DE REFERENCIA ANTES DE PROGRAMAR
Antes de escribir `scene.js`, **inspecciona estos 3 archivos ya presentes en el repositorio**:
- `referencias_t5/storyboard_liesyoutell2_ref1.jpg`
- `referencias_t5/storyboard_liesyoutell2_ref2.jpg`
- `referencias_t5/ref_liesyoutell2_10M.mp4`

**OBJETIVO EXPERIMENTAL DE TEMPORADA 5 (PRUEBA Y ERROR):**
Tipografía cinética tipo póster de `@liesyoutell2` + **paleta ardiente multicolor de forja** + **NUESTRO STICKMAN 2D ORGÁNICO DE SIEMPRE** (12 fps) en **entornos 3D ricos (30 fps)**. Esta pista de voz tiene respiración agitada real y gritos brutales (`¡BIEN!`, `¡PERFECTO!`, `¡QUE DUELA!`, `¡LEVÁNTATE!`): el montaje visual debe golpear al milisegundo con cada exhalación y grito.
- Formato: **1080×1920 vertical (9:16), 30 fps**.
- Duración total: **`46.2 s`** (voz dura `44.92 s`, cierre con impacto hasta `46.2 s`).
- Voz obligatoria: **`voces_t5/s5_e03_voz.mp3`** (`44.92 s`, 48 kHz mono).
- Música obligatoria: **`beats edit/33 - Turbo Killer - Carpenter Brut [T5 Punk].mp3`** (segmento punk-metal synth agresivo, drop salvaje en `19.63 s` y remate furioso en `37.51 s`).
- Salida final: `output/s5_e03_que_te_duela_es.mp4` + `output/preview_s5_e03_es.jpg`.

---

## 1. PALETA MULTICOLOR PUNK DE ESTE EPISODIO (TORMENTA → FORJA INCANDESCENTE)
1. **Obsidiana Nocturna (`#09090B`)** — asfalto mojado y cielo de tormenta.
2. **Rojo Sangre Señal (`#E51C23`)** — furia, alertas de esfuerzo y Poster Flips de guerra.
3. **Naranja Forja (`#FF6B00`)** — chispas fundidas, calor y adrenalina.
4. **Papel Crema Flash (`#F6F1EA`)** — cortes secos de alto contraste tipo `@liesyoutell2`.
5. **Oro Incandescente + Azul Tormenta (`#FFC300` / `#2855FF`)** — contraste lluvia fría vs Kintsugi ardiendo en el cuerpo del stickman.

---

## 2. SUBTÍTULOS CINÉTICOS ESTILO `@liesyoutell2` (OBLIGATORIO)
Usa Whisper (`s5_e03/voz_palabras.json`) sobre `voces_t5/s5_e03_voz.mp3`.
- **Tipografía póster integrada en la pantalla** (zona segura estricta `left >= 90px, right >= 150px, top >= 190px, bottom >= 300px`, cero solapamiento con la cabeza del stickman).
- **Sans-serif ULTRA-BOLD ALL-CAPS** gigante en bloques de **1 a 4 palabras** que golpean con `slam` + micro-temblor en los gritos (`¡BIEN!`, `¡PERFECTO!`, `¡QUE DUELA!`, `¡LEVÁNTATE!`).
- **Serif cursiva editorial entre comillas** en la burla a los que se rinden: `«una excusa bonita»` sobre fondo crema.
- **Sellos/Medidores Punk:** barra de fatiga roja parpadeando `[ RESISTENCIA: 1% → OVERDRIVE ]` y badge `[ SIN NEGOCIAR ]`.

---

## 3. GUION EXACTO Y PLANIFICACIÓN VISUAL SINCRONIZADA (`0.0 s` → `46.2 s`)

### Escena 1 (`0.00–9.67 s`) — HOOK DE ADRENALINA: «¿ESTÁS CANSADO? ¡BIEN!»
- **Voz:** `0.00–1.30`: *"¿Estás cansado?"* · `1.99–2.54`: **GRITO:** *"¡BIEN!"* · `3.12–7.64`: *"¿Te arden las piernas? ¿Te duele la cabeza? ¿Sientes que no puedes más?"* · `8.23–9.03`: **GRITO:** *"¡PERFECTO!"* (pausa `9.03–9.67 s`).
- **Visual:** Arranque en lluvia azul tormentosa 3D sobre una pista industrial oscura: nuestro stickman con una rodilla en el suelo mojado jadeando (pecho subiendo y bajando fuerte, gotas cayendo).
  - En **`1.99 s` (`¡BIEN!`)**: flash de 0.7 s a **Papel Crema `#F6F1EA`** con la palabra `¡BIEN!` gigante en Rojo Sangre + nuestro stickman levantando la mirada feroz.
  - `3.12–7.64 s`: 3 cortes ultra-rápidos (*Extreme Close-Ups*): piernas temblando con rayo naranja, sien palpitando en rojo, manos clavadas en el asfalto mojado.
  - En **`8.23 s` (`¡PERFECTO!`)**: **Poster Flip #1 en Rojo Sangre `#E51C23` sólido** con `¡PERFECTO!` en blanco gigante y *camera-shake* brutal.

### Escena 2 (`9.67–19.63 s`) — DONDE SE RINDEN LOS DEMÁS + HARD SILENCE DROP
- **Voz:** `9.67–18.94`: *"Porque ahí es exactamente donde se rinden todos los demás. Ahí es donde vuelven a la cama. Ahí es donde se inventan una excusa bonita para dormir tranquilos."* (pausa `18.94–19.63 s` — **HARD SILENCE DROP: música cae a `-40 dB` en `19.00–19.58 s`**).
- **Visual:** Plano lateral 3D en la tormenta: decenas de siluetas grises dan media vuelta y caminan de perfil hacia una cama/almohada gigante (guiño visual a la almohada boxeadora de `storyboard_liesyoutell2_ref1.jpg`!) mientras un sello crema imprime `«una excusa bonita»` en serif cursiva. Nuestro stickman es el ÚNICO que se queda mirando el muro de acero delante de él bajo la lluvia. En `19.00 s`, silencio total + **Extreme Close-Up** de sus ojos ardiendo en naranja forja.

### Escena 3 (`19.63–29.86 s`) — EXPLOSIÓN DE FORJA: «¡QUE DUELA!»
- **Voz:** `19.63–20.43`: **GRITO SALVAJE:** *"¡QUE DUELA!"* · `20.94–23.46`: *"¡El dolor no te está matando, te está forjando!"* · `24.10–29.30`: *"¿Querías que fuera fácil? Si fuera fácil lo tendría cualquiera. Si fuera cómodo no valdría nada."* (pausa `29.30–29.86`).
- **Visual:** **DROP BRUTAL EN `19.63 s`!**
  - En `19.63 s`: **Poster Flip #2 en Naranja Forja `#FF6B00` y Negro** con `¡QUE DUELA!` explotando en toda la zona central y chispas de yunque saltando por toda la pantalla.
  - `20.94 s`: transición *Match Cut* a una forja 3D ardiente; nuestro stickman aguanta impactos de meteoros/chispas incandescentes y con cada golpe sus grietas **Kintsugi oro/naranja** brillan más fuertes, convirtiéndose en armadura viva.
  - `24.10–29.30 s`: contraste gráfico rápido estilo `@liesyoutell2` (tarjeta crema `FÁCIL = CUALQUIERA` tachada en rojo → tarjeta negra `CÓMODO = 0 VALOR` partida en dos).

### Escena 4 (`29.86–37.51 s`) — GRÍTALE MÁS FUERTE A TU MENTE
- **Voz:** `29.86–33.33`: *"No te quejes. No llores. No negocies con tu debilidad."* · `33.79–37.12`: *"Cuando tu mente te grite que pares, ¡GRÍTALE MÁS FUERTE QUE SIGUES!"* (pausa `37.12–37.51`).
- **Visual:** Sombras rojas/azules con burbujas `[ PARA YA ]` `[ RÍNDETE ]` rodean al stickman. En `33.79 s`, nuestro stickman inclina el torso hacia adelante y **GRITA con la boca abierta** desatando una onda expansiva dorada/roja que hace añicos todas las burbujas de rendición en el aire 3D.

### Escena 5 (`37.51–46.20 s`) — 3 GOLPES FINALES + MURO REVENTADO
- **Voz:** `37.51–38.18`: *"¡LEVÁNTATE!"* · `38.67–39.62`: *"¡LIMPIA EL POLVO!"* · `40.46–41.37`: *"¡DALE UN GOLPE MÁS!"* · `41.89–44.92`: *"¡Que te duela todo... menos haberte rendido!"* (`44.92–46.20` remate épico).
- **Visual:**
  - **`37.51 s` (`¡LEVÁNTATE!`)**: Poster Flip Crema/Rojo + stickman poniéndose de pie de golpe.
  - **`38.67 s` (`¡LIMPIA EL POLVO!`)**: se sacude los hombros lanzando polvo encendido en oro.
  - **`40.46 s` (`¡DALE UN GOLPE MÁS!`)**: carrera de perfil a toda velocidad y puñetazo/embestida brutal contra el muro de acero 3D que se agrieta en rojo/naranja y estalla en pedazos reales (colisión Regla 9) revelando un cielo de fuego dorado.
  - **`41.89–46.20 s`**: plano heroico del stickman de pie entre los escombros humeantes con aura dorada incandescente y póster tipográfico final:
    `QUE DUELA TODO` (blanco ultra-bold) / `MENOS RENDIRTE` (oro sobre bloque rojo sangre).

---

## 4. LAS 12 REGLAS TÉCNICAS OBLIGATORIAS
Cumplir estrictamente las **12 reglas** (safe-zone TikTok `left>=90, right>=150, top>=190, bottom>=300`, tipografía cinética `@liesyoutell2` con tildes impecables, `depthTest` + rim-light, actuación punk orgánica a 12 fps con jadeos y gritos visibles, entornos 3D ricos, caminatas/carreras siempre de perfil o 3/4, cero clipping, mínimo 2 *Extreme Close-Ups*, *camera-shake* en golpes, separación cabeza-texto).
- **Mezcla Audio Punk:** voz `voces_t5/s5_e03_voz.mp3` a `~-14.0 LUFS` (mantener intactas las respiraciones agitadas naturales, true peak `<= -0.8 dBFS`), beat `33 - Turbo Killer` en `-23` a `-25 dB` bajo voz, **Hard Cut Silence `-40 dB` en `19.00–19.58 s`**, explosión en `19.63 s` y segundo pico en `37.51 s` (`voz >= +7.5 dB` siempre), SFX de yunque metálico (`19.63 s`), onda expansiva (`35.5 s`) y muro de acero reventando (`40.46 s`).
