# S6E02 — «¿"Mala Suerte"? ¡Es Matemática!» (Temporada 6 · Modo PUNK · `@liesyoutell2` + 3D Multicolor)

## 0. REFERENCIAS Y FORMATO
Seguir la estética ganadora de Temporada 5 (`referencias_t5/storyboard_liesyoutell2_ref1.jpg`, `ref2.jpg`, `ref3.jpg`): tipografía póster cinética + Poster Flips + paleta multicolor vibrante + **nuestro stickman 2D orgánico a 12 fps** en **entornos 3D ricos a 30 fps**.
- Formato: **1080×1920 vertical (9:16), 30 fps** · Duración total: **`72.6 s`** (voz real `71.35 s`).
- Voz obligatoria: **`voces_t6/s6_e02_voz.mp3`** (`71.35 s`, 48 kHz mono).
- Música obligatoria: **`beats edit/42 - Hang Em All - Carpenter Brut [T6 Punk].mp3`** (stomp implacable desde `0.0 s`, Hard Silence Drop en `29.95–30.85 s`, explosión en `30.91 s`).
- Salida final: `output/s6_e02_mala_suerte_matematica_es.mp4` + `output/preview_s6_e02_es.jpg`.

## 1. PALETA MULTICOLOR PUNK
1. **Negro Carbón (`#08090D`)** · 2. **Verde Esmeralda Neón (`#00FF85`)** · 3. **Rojo Alarma (`#FF1E27`)** · 4. **Papel Crema (`#F5F0E8`)** · 5. **Oro Kintsugi (`#FFB703`)**.

## 2. GUION Y SINCRONIZACIÓN VISUAL EXACTA (`0.0 s` → `72.6 s`)
Usa Whisper (`s6_e02/voz_palabras.json`) sobre `voces_t6/s6_e02_voz.mp3`.
- **`0.00–5.46 s` (Hook):** *"¿Mala suerte? ¡Qué cómodo echarle la culpa al universo, genio!"* → Un dado gigante rojo cae en `1` sobre Papel Crema mientras nuestro stickman señala culpando al cielo y arriba estalla `¿«MALA SUERTE»?` en serif cursiva roja.
- **`6.82–20.30 s` (Staccato de la rutina repetida):** *"Mírate bien: mismos amigos que solo se quejan, mismo sofá todas las tardes, mismo viernes gastando dinero que no tienes, mismas excusas cada domingo... ¡ESO NO ES MALA SUERTE, ES MATEMÁTICA!"* → 4 cortes rápidos en bucle visual (mesa de quejas, sofá hundido, billetes quemándose en verde/rojo, sello domingo) → en `18.31 s`, **Poster Flip #1 en Verde Esmeralda Neón `#00FF85` y Negro**: fórmula monumental `0 ESFUERZO = 0 RESULTADOS` + *camera-shake*.
- **`20.30–30.91 s` (La factura + HARD SILENCE DROP `29.95–30.85 s`):** *"Si siembras cero esfuerzo, cosechas cero resultados. No es una maldición, es la factura de tus hábitos repetidos."* → Ticket gigante impreso estilo `@liesyoutell2` con la factura de hábitos (`TOTAL: 0`) → silencio seco `29.95–30.85 s` (**música a `-40 dB`**).
- **`30.91–51.43 s` (Clímax: 100 PUERTAS + DROP en `30.91 s`):** *"¡LA SUERTE NO TOCA PUERTAS CERRADAS! Lo que tú llamas «suerte» es el nombre bonito que le ponen los flojos a diez mil intentos... Se expuso cien veces más, tocó cien puertas más, aguantó cien rechazos más... ¡y por eso «tuvo suerte»!"* → **DROP BRUTAL EN `30.91 s`!** Pasillo 3D monumental infinito de puertas metálicas iluminadas en verde esmeralda y oro: nuestro stickman corre **de perfil** tocando puerta tras puerta (`#1`, `#27`, `#84`, `#100`) aguantando portazos rojos con chispas Kintsugi hasta que la puerta `#100` estalla en luz verde/oro (`¡10,000 INTENTOS!`). En `49.0 s`, **Extreme Close-Up** de su puño golpeando la puerta con venas doradas.
- **`51.43–72.60 s` (Protocolo 3 cambios × 30 días + Cierre):** *"Regla de los tres cambios por treinta días: un hábito diario que te suba, una fuga que cortes hoy, una habilidad nueva sin fallar. Deja de esperar un boleto ganador. ¡CONVIÉRTETE EN TU PROPIA SUERTE! Sígueme."* → **Poster Flip #2 en Papel Crema**: 3 tarjetas limpias (`[1] HÁBITO`, `[2] CORTA FUGA`, `[3] HABILIDAD`) marcándose en verde esmeralda → nuestro stickman rompe un boleto de lotería en el aire y camina erguido en una avenida 3D luminosa + póster final: `3 CAMBIOS · 30 DÍAS` (crema) / `SÉ TU PROPIA SUERTE` (negro sobre barra verde esmeralda).

## 3. LAS 12 REGLAS + REGLA 12B
Cumplir estrictamente las 12 reglas + 12b (safe-zone TikTok `left>=90, right>=150, top>=190, bottom>=300`, cero solapamiento con tarjetas/cabeza/piernas, tildes impecables `ÁÉÍÓÚÑ¿¡`, `depthTest` + rim-light, 12 fps orgánico, 3D rico 30 fps, caminatas de perfil, cero clipping, 2+ Extreme Close-Ups, camera-shake). Mezcla: voz `~-14.0 LUFS`, beat `42 - Hang Em All` en `-23..-25 dB`, Hard Silence `-40 dB` en `29.95–30.85 s`, `voz >= +7.5 dB` siempre, SFX de dados, golpes de puertas y papel rasgado.
