# S6E08 — «¿"Un Descanso"? ¡Gánate el Descanso!» (Temporada 6 · Modo PUNK · `@liesyoutell2` + 3D Multicolor)

## 0. REFERENCIAS Y FORMATO
Estética ganadora de Temporada 5 (`referencias_t5/storyboard_liesyoutell2_ref1.jpg`, `ref2.jpg`, `ref3.jpg`): tipografía póster cinética + Poster Flips + paleta multicolor vibrante + **nuestro stickman 2D orgánico a 12 fps** en **entornos 3D ricos a 30 fps**.
- Formato: **1080×1920 vertical (9:16), 30 fps** · Duración total: **`74.0 s`** (voz real `72.76 s`).
- Voz obligatoria: **`voces_t6/s6_e08_voz.mp3`** (`72.76 s`, 48 kHz mono).
- Música obligatoria: **`beats edit/48 - Knock Knock - Scattle [T6 Punk].mp3`** (ritmo adictivo y afilado desde `0.0 s`, Hard Silence Drop en `43.20–43.88 s` y drop potente en `43.91 s`).
- Salida final: `output/s6_e08_ganate_el_descanso_es.mp4` + `output/preview_s6_e08_es.jpg`.

## 1. PALETA MULTICOLOR PUNK
1. **Negro Carbón (`#08080C`)** · 2. **Naranja Fuego (`#FF5E00`)** · 3. **Magenta Eléctrico (`#FF006E`)** · 4. **Papel Crema (`#F5F0E8`)** · 5. **Oro Kintsugi + Blanco Neón (`#FFB703` / `#FFFFFF`)**.

## 2. GUION Y SINCRONIZACIÓN VISUAL EXACTA (`0.0 s` → `74.0 s`)
Usa Whisper (`s6_e08/voz_palabras.json`) sobre `voces_t6/s6_e08_voz.mp3`.
- **`0.00–5.74 s` (Hook):** *"¿Necesitas un descanso? ¿Descanso de qué, campeón? ¡Si todavía no has empezado!"* → Sofá 3D enorme en penumbra donde nuestro stickman se tira dramáticamente secándose sudor imaginario mientras una lista de tareas marca `[ 0 / 5 COMPLETADAS ]`.
- **`5.74–21.65 s` (Staccato de tu jornada de «alto rendimiento»):** *"Mírate tu jornada de «alto rendimiento»: quince minutos de trabajo, cuarenta minutos de «pausa merecida» viendo redes, dos horas sintiéndote culpable mirando el techo, y al final del día dices «uf, estoy agotadísimo»."* → **Poster Flip #1 en Papel Crema `#F5F0E8`** con gráfico de barras ridículo (`15m TRABAJO` diminuto vs `40m PAUSA` magenta vs `120m CULPA` gigante negro/rojo) + serif cursiva `«pausa merecida»` y `«uf, estoy agotadísimo»`.
- **`21.65–36.05 s` (Cansado de evitar el trabajo):** *"¡NO ESTÁS CANSADO DE TRABAJAR, ESTÁS CANSADO DE EVITAR EL TRABAJO! Nada quema más el cerebro que pasar diez horas posponiendo una tarea que tomaba una hora. Eso no es estrés productivo, es culpa acumulada."* → Reloj gigante `10 HORAS` aplastando una cajita chiquita `[ TAREA: 1 HR ]` mientras humo magenta de culpa sale de la cabeza del stickman sentado (Regla 9 `pull` real).
- **`36.05–43.91 s` (El descanso falso + HARD SILENCE DROP `43.20–43.88 s`):** *"El descanso que no te ganaste no relaja: te pudre la cabeza de remordimiento. Te acuestas cansado y te levantas igual de vacío."* → **Extreme Close-Up** de nuestro stickman acostado mirando el techo con sombras de tareas pendientes colgando arriba → silencio seco `43.20–43.88 s` (**música a `-40 dB`**).
- **`43.91–55.44 s` (Clímax: ¡GÁNATE EL DESCANSO! + DROP en `43.91 s`):** *"¡GÁNATE EL DESCANSO! Cuando de verdad das el cien por ciento y cierras tus pendientes, descansar se siente glorioso, limpio y sin una gota de culpa."* → **DROP EN `43.91 s`!** **Poster Flip #2 en Naranja Fuego `#FF5E00` y Negro**: `¡GÁNATE EL / DESCANSO!` con *camera-shake* → nuestro stickman en taller 3D iluminado en naranja y oro tachando con checks dorados `[✓]` las 5 tareas a toda velocidad hasta llenar `[ 100% HECHO ]`.
- **`55.44–74.00 s` (Protocolo 90 minutos + Cierre):** *"Regla de hoy: primero noventa minutos de enfoque total. Sin celular. Sin pausitas cada diez minutos. Terminas lo que prometiste y DESPUÉS descansas como un rey. ¡Primero el sudor, luego el sofá! Guarda esto, sígueme y gánate tu descanso hoy."* → Temporizador limpio `90:00` en naranja/oro mientras el stickman trabaja concentrado **de perfil**; en `64.0 s`, suena la campana de victoria, la sala se inunda de luz cálida dorada y ahora SÍ se sienta en paz con corona luminosa `[ 0% CULPA ]` + póster final: `90 MIN ENFOQUE TOTAL` (crema) / `PRIMERO SUDOR · LUEGO SOFÁ` (negro sobre barra naranja).

## 3. LAS 12 REGLAS + REGLA 12B
Cumplir estrictamente las 12 reglas + 12b (safe-zone TikTok `left>=90, right>=150, top>=190, bottom>=300`, cero solapamiento con gráficos/cabeza/piernas, relojes limpios `x: 130..950`, tildes impecables, `depthTest` + rim-light, 12 fps orgánico, 3D rico 30 fps, caminatas de perfil, cero clipping, 2+ Extreme Close-Ups, camera-shake). Mezcla: voz `~-14.0 LUFS`, beat `48 - Knock Knock` en `-23..-25 dB`, Hard Silence `-40 dB` en `43.20–43.88 s`, `voz >= +7.5 dB` siempre, SFX de suspiro/techo, golpes de checks dorados (`48–52 s`) y campana limpia (`64 s`).
