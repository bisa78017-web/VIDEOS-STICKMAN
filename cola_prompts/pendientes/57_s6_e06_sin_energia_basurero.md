# S6E06 — «¿"Sin Energía"? ¡Tratas Tu Cuerpo Como Basurero!» (Temporada 6 · Modo PUNK · `@liesyoutell2` + 3D Multicolor)

## 0. REFERENCIAS Y FORMATO
Estética ganadora de Temporada 5 (`referencias_t5/storyboard_liesyoutell2_ref1.jpg`, `ref2.jpg`, `ref3.jpg`): tipografía póster cinética + Poster Flips + paleta multicolor vibrante + **nuestro stickman 2D orgánico a 12 fps** en **entornos 3D ricos a 30 fps**.
- Formato: **1080×1920 vertical (9:16), 30 fps** · Duración total: **`71.3 s`** (voz real `70.07 s`).
- Voz obligatoria: **`voces_t6/s6_e06_voz.mp3`** (`70.07 s`, 48 kHz mono).
- Música obligatoria: **`beats edit/46 - Run - Hotline Miami [T6 Punk].mp3`** (adrenalina pura desde `0.0 s`, Hard Silence Drop en `30.80–31.48 s` y drop explosivo en `33.36 s`).
- Salida final: `output/s6_e06_sin_energia_basurero_es.mp4` + `output/preview_s6_e06_es.jpg`.

## 1. PALETA MULTICOLOR PUNK
1. **Negro Carbón (`#08090C`)** · 2. **Verde Lima Radioactivo (`#B8FF00`)** · 3. **Rojo Alarma (`#FF1E27`)** · 4. **Azul Agua Neón (`#00D4FF`)** · 5. **Papel Crema + Oro Sol (`#F5F0E8` / `#FFB703`)**.

## 2. GUION Y SINCRONIZACIÓN VISUAL EXACTA (`0.0 s` → `71.3 s`)
Usa Whisper (`s6_e06/voz_palabras.json`) sobre `voces_t6/s6_e06_voz.mp3`.
- **`0.00–7.91 s` (Hook burlón):** *"¿No tienes energía? ¡Claro que no tienes energía, genio, mira cómo tratas tu cuerpo!"* → Nuestro stickman con batería roja `[ 8% ]` desplomado sobre una silla mientras un foco lima/rojo señala su silueta.
- **`7.91–23.80 s` (Staccato de tu día normal):** *"Mírate un día normal: celular apenas abres los ojos, cero agua, azúcar en la mañana, ocho horas sentado encorvado sin ver un rayo de sol, tres cafés encima para tapar el cansancio, y a las tres de la tarde dices «no sé por qué ando tan agotado»."* → Cortes ultrarrápidos tipo `ref_liesyoutell2_1.8M.mp4`: `CELULAR` → `0 AGUA` → `AZÚCAR` → `8 HRS ENCORVADO` → `3 CAFÉS` (sobre tarjetas Papel Crema y Rojo), cerrando con reloj `15:00` limpio y la queja en serif cursiva `«no sé por qué ando tan agotado»`.
- **`23.80–33.36 s` (Interrogatorio + HARD SILENCE DROP `30.80–31.48 s`):** *"¡Rápido! Contéstame esto: ¿cuántos vasos de agua tomaste hoy antes de quejarte de estar cansado? ¿Cero? ¿Uno?"* → silencio seco `30.80–31.48 s` (**música a `-40 dB`**) → `31.51 s`: *"Exacto."* → **Extreme Close-Up** de un vaso de cristal vacío con polvo adentro; en `31.51 s` corte a negro puro con `EXACTO.` gigante.
- **`33.36–51.00 s` (Clímax: MOTOR DE FERRARI + DROP en `33.36 s`):** *"¡NO ESTÁS ENFERMO! ¡Estás tratando a tu cuerpo como un basurero y exigiéndole rendimiento de Ferrari! Tu mente no puede volar si el motor está ahogado en basura y sedentarismo... ¡La energía se FABRICA moviendo el cuerpo!"* → **DROP EN `33.36 s`!** **Poster Flip #1 en Rojo Alarma `#FF1E27`**: motor mecánico estilizado ahogado en humo gris vs pistones encendiéndose en **Verde Lima Radioactivo `#B8FF00`**! Corte 3D a nuestro stickman entrenando/corriendo **de perfil** en pista nocturna encendiendo su columna y brazos en Kintsugi lima y oro (`ENERGÍA = MOVIMIENTO`).
- **`51.00–71.30 s` (Protocolo de mañana + Cierre):** *"Protocolo de mañana sin excusas: dos vasos de agua al despertar, diez minutos de luz del sol en la cara, veinte minutos de movimiento real que te haga sudar. Hazlo siete días y no te vas a reconocer. Guarda esto, sígueme y enciende el motor hoy."* → **Poster Flip #2 en Papel Crema**: 3 bloques limpios con íconos vibrantes (`[ 2 VASOS AGUA ]` azul neón, `[ 10 MIN SOL ]` oro, `[ 20 MIN SUDOR ]` lima) → **Extreme Close-Up** del rostro de nuestro stickman recibiendo luz dorada del amanecer 3D con batería subiendo al `[ 100% OVERDRIVE ]` + póster final: `AGUA · SOL · SUDOR` (azul/oro) / `ENCIENDE EL MOTOR HOY` (negro sobre barra lima).

## 3. LAS 12 REGLAS + REGLA 12B
Cumplir estrictamente las 12 reglas + 12b (safe-zone TikTok `left>=90, right>=150, top>=190, bottom>=300`, cero solapamiento con tarjetas/cabeza/piernas, relojes limpios `x: 130..950`, tildes impecables, `depthTest` + rim-light, 12 fps orgánico, 3D rico 30 fps, caminatas/carreras de perfil, cero clipping, 2+ Extreme Close-Ups, camera-shake). Mezcla: voz `~-14.0 LUFS`, beat `46 - Run` en `-23..-25 dB`, Hard Silence `-40 dB` en `30.80–31.48 s`, `voz >= +7.5 dB` siempre, SFX de vaso de agua (`54.5 s`), rugido de motor (`36 s`) y latidos.
