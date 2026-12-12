# S8E08 — «¿"Espero El Momento Perfecto"? ¡El Momento Perfecto Es Un Mito!» (Temporada 8 · Modo PUNK · `@liesyoutell2` + 3D)

## 0. REFERENCIAS Y FORMATO
Estética ganadora de Temporadas 5–8 (`referencias_t5/storyboard_liesyoutell2_ref1.jpg`, `ref2.jpg`, `ref3.jpg`): tipografía póster cinética + Poster Flips + paleta multicolor vibrante + **nuestro stickman 2D orgánico a 12 fps** en **entornos 3D ricos a 30 fps**.
- Formato: **1080×1920 vertical (9:16), 30 fps** · Duración total: **`60.9 s`** (voz real `59.68 s`).
- Voz obligatoria: **`voces_t8/s8_e08_voz.mp3`** (`59.68 s`, 48 kHz mono — burla en «doce planetas», martillazo seco en «Nunca.» y explosión en «¡EL MOMENTO PERFECTO ES UN MITO!»).
- Música obligatoria: **`beats edit/66 - Slay (Instrumental) - Eternxlkz [T8 Punk].mp3`** (phonk frenético ultra-viral — Hard Silence Drop en `23.71–24.48 s` y drop demoledor en `24.52 s`).
- Salida final: `output/s8_e08_momento_perfecto_mito_es.mp4` + `output/preview_s8_e08_es.jpg`.

## 1. PALETA MULTICOLOR PUNK
1. **Negro Carbón (`#08090C`)** · 2. **Naranja Fuego (`#FF5E00`)** · 3. **Rojo Alarma (`#EC1D16`)** · 4. **Papel Crema (`#F5F0E8`)** · 5. **Amarillo Eléctrico (`#FFE600`)**.

## 2. GUION Y SINCRONIZACIÓN VISUAL EXACTA (`0.0 s` → `60.9 s`)
Usa Whisper (`s8_e08/voz_palabras.json`) sobre `voces_t8/s8_e08_voz.mp3`.
- **`0.00–8.18 s` (Hook):** *"¿Sigues esperando «el momento perfecto» para empezar? ¡Avisa cuando se alineen los doce planetas, campeón, porque te vas a morir esperando!"* → Avenida 3D nocturna bajo semáforos eternamente en rojo; nuestro stickman sentado sobre una caja esperando inmóvil (pies plantados, cero clipping Regla 9) bajo el sello `[ ESPERANDO PERFECCIÓN ]`.
- **`8.18–23.19 s` (Staccato condiciones imposibles):** *"Mírate poniendo condiciones imposibles para no dar el primer paso: «Cuando tenga menos estrés.» «Cuando me sobre tiempo libre.» «Cuando ya no tenga deudas ni problemas.» «Cuando todo esté tranquilo.» ¿Y sabes cuándo la vida real está completamente tranquila y sin problemas?"* → Tarjetas crema en serif cursiva cayendo como lluvia mientras nubes de tormenta naranja y roja rodean la avenida.
- **`23.19–24.48 s` (HARD SILENCE DROP `23.71–24.48 s`):** *"Nunca."* → **Extreme Close-Up** del rostro fiero del stickman → **Hard Silence Drop (`-40 dB`)** en `23.71–24.48 s` → `NUNCA.` monumental rojo sobre negro.
- **`24.52–40.33 s` (Clímax: ARRANCA EN EL CAOS + DROP BRUTAL):** *"¡EL MOMENTO PERFECTO ES UN MITO INVENTADO POR TU MIEDO! Todos los que hoy admiras empezaron cansados, sin dinero, con dudas y en medio del caos. No esperaron a que todos los semáforos de la ciudad estuvieran en verde para sacar el auto del garaje: arrancaron... y fueron resolviendo en el camino."* → **DROP PHONK EN `24.52 s`!** **Poster Flip #1 en Naranja Fuego `#FF5E00`**: `EL MOMENTO PERFECTO / NO EXISTE` con *camera-shake* → escena 3D visceral donde el stickman salta directo a correr **de perfil** atravesando lluvia, escombros y semáforos cambiando a verde a medida que avanza!
- **`40.33–60.90 s` (Regla de combate 1-2-3 + Cierre):** *"Regla de combate para hoy: Uno: empieza con lo que tienes, donde estás y con el tiempo roto que tengas hoy. Dos: acepta que el primer paso siempre es incómodo y desordenado. Tres: haz una acción concreta en los próximos diez minutos que te saque de la espera. ¡EMPIEZA EN MEDIO DEL CAOS O QUÉDATE ESPERANDO UNA VIDA QUE NO LLEGA! Guarda esto, sígueme... y arranca hoy mismo."* → **Poster Flip #2 en Amarillo Eléctrico `#FFE600` y Negro**: `1 · EMPIEZA CON LO QUE TIENES` / `2 · ACEPTA EL CAOS` / `3 · 1 ACCIÓN EN 10 MIN` → **Extreme Close-Up** del stickman dando el primer paso rompiendo la línea `[ HOY ]` + póster final: `ARRANCA EN EL CAOS` (crema) / `EMPIEZA HOY MISMO` (negro sobre naranja fuego).

## 3. LAS 12 REGLAS + REGLA 12B
Cumplir estrictamente las 12 reglas + 12b (safe-zone TikTok `left>=90, right>=150, top>=190, bottom>=300`, cero solapamiento con tarjetas/cabeza/piernas, textos limpios `x: 130..950`, tildes impecables `ÁÉÍÓÚÑ¿¡`, `depthTest` + rim-light, 12 fps orgánico, 3D rico 30 fps, caminatas de perfil, cero clipping, 2+ Extreme Close-Ups, camera-shake). Mezcla: voz `~-14.0 LUFS`, beat `66 - Slay` en `-23..-25 dB`, Hard Silence `-40 dB` en `23.71–24.48 s`, `voz >= +7.5 dB` siempre, SFX de martillazo seco en `NUNCA.` (`23.7 s`) y acelerón en `24.52 s`.
