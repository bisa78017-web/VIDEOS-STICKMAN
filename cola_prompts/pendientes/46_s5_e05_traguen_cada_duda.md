# S5E05 — «¡Haz Que Se Traguen Cada Duda!» (Temporada 5 · Modo PUNK · Fusión `@liesyoutell2` + 3D Multicolor)

## 0. INSPECCIÓN OBLIGATORIA DE REFERENCIA ANTES DE PROGRAMAR
Antes de escribir `scene.js`, **inspecciona estos 3 archivos ya presentes en el repositorio**:
- `referencias_t5/storyboard_liesyoutell2_ref1.jpg`
- `referencias_t5/storyboard_liesyoutell2_ref2.jpg`
- `referencias_t5/ref_liesyoutell2_10M.mp4`

**OBJETIVO EXPERIMENTAL DE TEMPORADA 5 (PRUEBA Y ERROR):**
Tipografía póster cinética estilo `@liesyoutell2` + **paleta de concierto punk explosiva (Violeta Eléctrico + Lima Ácido + Rojo Furia + Papel Crema + Dorado)** + **NUESTRO STICKMAN 2D ORGÁNICO DE SIEMPRE** (12 fps) en **entornos 3D ricos (30 fps)**. Cierre salvaje de la primera tanda de Temporada 5.
- Formato: **1080×1920 vertical (9:16), 30 fps**.
- Duración total: **`43.8 s`** (voz dura `42.60 s`, cierre explosivo hasta `43.8 s`).
- Voz obligatoria: **`voces_t5/s5_e05_voz.mp3`** (`42.60 s`, 48 kHz mono).
- Música obligatoria: **`beats edit/35 - Close Eyes (Instrumental) - DVRST [T5 Punk].mp3`** (phonk oscuro instrumental con golpe salvaje en `12.07 s` y clímax en `30.23 s`).
- Salida final: `output/s5_e05_traguen_cada_duda_es.mp4` + `output/preview_s5_e05_es.jpg`.

---

## 1. PALETA MULTICOLOR PUNK DE ESTE EPISODIO (CONCIERTO PUNK + GASOLINA ÁCIDA)
1. **Negro Escenario (`#08070D`)** — penumbra de sala underground.
2. **Violeta Eléctrico (`#8A2BE2`)** — reflectores laterales y atmósfera rebelde.
3. **Lima Ácido Neón (`#C8FF00`)** — combustible, alertas rebeldes y Poster Flips radioactivos.
4. **Rojo Furia (`#FF1F3D`)** — burlas convertidas en fuego, llamas y sellos de impacto.
5. **Papel Crema + Oro Explosivo (`#F4EFEA` / `#FFB703`)** — flashes gráficos `@liesyoutell2` y torre final de resultados.

---

## 2. SUBTÍTULOS CINÉTICOS ESTILO `@liesyoutell2` (OBLIGATORIO)
Usa Whisper (`s5_e05/voz_palabras.json`) sobre `voces_t5/s5_e05_voz.mp3`.
- **Tipografía póster integrada en escena** (zona segura estricta `left >= 90px, right >= 150px, top >= 190px, bottom >= 300px`, cero solapamiento con la cabeza del stickman).
- **Sans-serif ULTRA-BOLD ALL-CAPS** en bloques de **2 a 4 palabras gigantes** con palabra clave alternando **Lima Ácido `#C8FF00`**, **Rojo Furia `#FF1F3D`** y **Violeta Eléctrico `#A855F7`**.
- **Serif cursiva editorial en comillas** para las burlas de los demás: `«estás loco»`, `«no vas a durar»` sobre tarjetas de comentarios grises/crema.
- **Sellos / Medidores Punk:** indicador de tanque `[ COMBUSTIBLE: 100% → 1000% ]`, burbujas de comentarios tachadas y badge `[ MODO ANIMAL ]`.

---

## 3. GUION EXACTO Y PLANIFICACIÓN VISUAL SINCRONIZADA (`0.0 s` → `43.8 s`)

### Escena 1 (`0.00–9.26 s`) — HOOK: LAS BURLAS EN EL ESCENARIO SUBTERRÁNEO
- **Voz:** `0.00–8.60`: *"Se rieron de ti. Te dijeron que estabas loco. Te miraron por encima del hombro cuando contaste tu idea. Dijeron que no ibas a durar ni una semana."* (pausa `8.60–9.26 s`).
- **Visual:** Arranque en un escenario underground 3D iluminado con haces violetas y humo denso: nuestro stickman está de perfil sosteniendo un plano/idea luminosa mientras un semicírculo de siluetas grises lo señala riéndose; sobre ellas flotan tarjetas estilo `@liesyoutell2` en serif cursiva (`«estás loco»`, `«1 semana máximo»`, `«jajaja»`) con íconos rojos de burla.

### Escena 2 (`9.26–14.40 s`) — HARD SILENCE DROP + «¡ÚSALO COMO GASOLINA!»
- **Voz:** `9.26–11.43`: *"¿Y sabes qué? ¡No te enojes con ellos!"* (pausa `11.43–12.07 s` — **HARD SILENCE DROP: música cae a `-40 dB` en `11.45–12.02 s`**) · `12.07–13.75`: **EXPLOSIÓN:** *"¡ÚSALO COMO GASOLINA!"* (pausa `13.75–14.40 s`).
- **Visual:** En `9.26 s`, **Extreme Close-Up** de nuestro stickman: en vez de agachar la cabeza, suelta una **media sonrisa rebelde** y sus ojos se prenden en **Lima Ácido `#C8FF00`**. En `12.07 s` (**DROP PHONK BRUTAL!**): **Poster Flip #1 en Lima Ácido `#C8FF00` y Negro** — bidón gráfico vertiendo fuego violeta/rojo y tipografía gigantesca `¡ÚSALO COMO / GASOLINA!` con *camera-shake*.

### Escena 3 (`14.40–23.65 s`) — ¡AL FUEGO! LA MÁQUINA SE ENCIENDE
- **Voz:** `14.40–15.93`: *"Cada burla, ¡AL FUEGO!"* · `16.33–18.50`: *"Cada puerta en la cara, ¡AL FUEGO!"* · `19.12–22.85`: *"Cada vez que te subestimaron, ¡MÁS COMBUSTIBLE PARA LA MÁQUINA!"* (pausa `22.85–23.65`).
- **Visual:** Nuestro stickman frente a una caldera/turbina punk 3D iluminada en violeta y rojo furia:
  - En **`15.3 s` (`¡AL FUEGO!`)**: agarra una tarjeta `«ESTÁS LOCO»` y la arroja a la caldera → llamarada roja/lima + flash crema 3 frames.
  - En **`17.8 s` (`¡AL FUEGO!`)**: parte una puerta cerrada gris y la arroja al horno → llamarada violeta/oro + medidor sube `[ 300% ]`.
  - En **`20.8 s` (`MÁS COMBUSTIBLE`)**: la máquina ruge con engranajes girando a máxima velocidad, chispas lima/oro inundan la nave y el medidor revienta `[ OVERDRIVE ]`.

### Escena 4 (`23.65–33.50 s`) — NO DISCUTAS · ¡CALLA Y TRABAJA COMO UN ANIMAL!
- **Voz:** `23.65–29.51`: *"No discutas en comentarios. No pierdas saliva explicándole tu visión a gente que le tiene miedo a su propia sombra."* (pausa `29.51–30.23`) · `30.23–32.69`: *"¡CALLA LA BOCA y trabaja como un animal!"* (pausa `32.69–33.50`).
- **Visual:**
  - `23.65–29.51 s`: **Poster Flip #2 en Papel Crema `#F4EFEA`** — una torre de burbujas de comentarios tóxicos (`"te equivocas"`, `"imposible"`) intentando provocarlo; nuestro stickman ni las mira y pasa **de perfil** caminando con determinación hacia su taller mientras una gran `X` roja tacha la caja de comentarios.
  - En **`30.23 s` (`¡CALLA LA BOCA!`)**: corte a negro/violeta, **Extreme Close-Up** de nuestro stickman poniéndose un dedo en los labios (`SHHH`) con ojos en lima ácido y al segundo siguiente trabajando frenético construyendo bloques luminosos gigantes a velocidad acelerada.

### Escena 5 (`33.50–43.80 s`) — CLÍMAX: LA ONDA EXPANSIVA DE TUS RESULTADOS
- **Voz:** `33.50–38.91`: *"¡NO LES EXPLIQUES NADA! ¡Construye tan grande que el ruido de tus resultados les tape la boca!"* (pausa `38.91–39.78`) · `39.78–42.60`: *"¡Haz que se traguen cada maldita duda!"* (`42.60–43.80` golpe final).
- **Visual:** La obra 3D dorada y multicolor detrás de nuestro stickman crece hasta convertirse en un rascacielos/escenario colosal iluminado en oro, violeta y lima ácido. En `36.5 s`, una onda expansiva luminosa sale disparada desde la obra y barre en el aire todas las siluetas burlonas y tarjetas de dudas que salen volando derrotadas (física real, Regla 9). En **`39.78–43.80 s`**: **Poster Flip #3 final en Negro + Rojo Furia + Lima Ácido** con nuestro stickman erguido en la cima con aura Kintsugi y tipografía gigante apilada:
  `CERO EXPLICACIONES` (crema) / `QUE SE TRAGUEN CADA DUDA` (lima ácido sobre bloque rojo furia).

---

## 4. LAS 12 REGLAS TÉCNICAS OBLIGATORIAS
Cumplir estrictamente las **12 reglas** (zona segura TikTok `left>=90, right>=150, top>=190, bottom>=300`, cero carteles cortados en bordes `x: 130..950`, tipografía `@liesyoutell2` con tildes impecables, `depthTest` + rim-light legible al 40%, actuación punk orgánica a 12 fps, entornos 3D ricos, caminatas siempre de perfil o 3/4, cero clipping verificado, mínimo 2 *Extreme Close-Ups*, *camera-shake* en golpes, separación cabeza-texto).
- **Mezcla Audio Punk:** voz `voces_t5/s5_e05_voz.mp3` a `~-14.0 LUFS` (true peak `<= -0.8 dBFS`), beat `35 - Close Eyes (Instrumental)` en `-23` a `-25 dB` bajo voz, **Hard Cut Silence `-40 dB` en `11.45–12.02 s`**, drop phonk salvaje en `12.07 s` y remate en `30.23 s` (`voz >= +7.5 dB` siempre), SFX de ignición/llamarada (`12.07 / 15.3 / 17.8 s`), `X` seca (`28.0 s`) y gran onda expansiva sub-grave (`36.5 s`).
