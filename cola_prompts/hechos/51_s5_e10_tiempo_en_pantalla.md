# S5E10 — «¿"No Tengo Tiempo"? ¡Abre Tiempo en Pantalla!» (GRAN FINAL TEMPORADA 5 · Modo PUNK · `@liesyoutell2` + 3D)

## 0. INSPECCIÓN OBLIGATORIA DE REFERENCIA ANTES DE PROGRAMAR
Antes de escribir `scene.js`, **inspecciona estos archivos ya presentes en el repositorio**:
- `referencias_t5/ref_liesyoutell2_10M.mp4` y `referencias_t5/storyboard_liesyoutell2_ref1.jpg`
- `referencias_t5/ref_liesyoutell2_1.8M.mp4` y `referencias_t5/storyboard_liesyoutell2_ref2.jpg`
- `referencias_t5/ref_liesyoutell2_626K.mp4` y `referencias_t5/storyboard_liesyoutell2_ref3.jpg`

**MISIÓN (GRAN FINAL DE TEMPORADA 5):** El golpe más demoledor y viral de toda la temporada: la prueba en vivo de «Tiempo en Pantalla» (`4 HORAS AL DÍA` = `60 DÍAS AL AÑO`). Paleta multicolor épica de cierre + tipografía póster `@liesyoutell2` + **NUESTRO STICKMAN 2D ORGÁNICO DE SIEMPRE** (12 fps) en **entornos 3D ricos (30 fps)**.
- Formato: **1080×1920 vertical (9:16), 30 fps**.
- Duración total: **`67.4 s`** (voz real `66.09 s`, cierre épico de temporada hasta `67.4 s`).
- Voz obligatoria: **`voces_t5/s5_e10_voz.mp3`** (`66.09 s`, 48 kHz mono).
- Música obligatoria: **`beats edit/40 - Humans Are Such Easy Prey - Perturbator [T5 Punk].mp3`** (tensión cyberpunk implacable desde `0.0 s`, Hard Cut Silence en `11.98–12.60 s`, explosión nuclear en `12.63 s` y elevación heroica en `42.67 s`).
- Salida final: `output/s5_e10_tiempo_en_pantalla_es.mp4` + `output/preview_s5_e10_es.jpg`.

---

## 1. PALETA MULTICOLOR PUNK DE ESTE EPISODIO (GRAN FINAL)
1. **Negro Total (`#07070B`)** — vacío del algoritmo y máximo contraste.
2. **Rojo Alarma (`#FF1E27`)** — gráfica de Tiempo en Pantalla (`4 HRS/DÍA`), sellos de mentira y urgencia.
3. **Amarillo Eléctrico (`#FFE600`)** — advertencias gigantes, `1,400 HORAS` y chispas de despertar.
4. **Violeta Neón (`#9D4EDD`)** — hipnosis del algoritmo y contraste 3D nocturno.
5. **Papel Crema + Oro Kintsugi (`#F5F0E8` / `#FFB703`)** — flashcards `@liesyoutell2` y la `1 HORA SAGRADA` final al amanecer.

---

## 2. SUBTÍTULOS CINÉTICOS ESTILO `@liesyoutell2` + REGLA 12B
Usa Whisper (`s5_e10/voz_palabras.json`) sobre `voces_t5/s5_e10_voz.mp3`.
- Sans-serif **ULTRA-BOLD ALL-CAPS** gigante (2–4 palabras por golpe) + **serif cursiva en comillas** para `«no tienes tiempo»`, `«ocupadísimo»`, `«no encuentras»`.
- **Regla 12B:** cero solapamiento de subtítulos con gráficas de Tiempo en Pantalla, tarjetas centrales, cabeza ni piernas del stickman; dígitos de relojes y contadores siempre limpios y dentro de `x: 130..950`.

---

## 3. GUION EXACTO Y PLANIFICACIÓN VISUAL SINCRONIZADA (`0.0 s` → `67.4 s`)

### Escena 1 (`0.00–6.60 s`) — HOOK SARCÁSTICO: «¿NO TIENES TIEMPO? ¡POBRECITO!»
- **Voz:** `0.00–6.12`: *"¿No tienes tiempo? ¡Pobrecito! El trabajo, el cansancio, el tráfico, el universo entero contra ti..."* (pausa `6.12–6.60`).
- **Visual:** Fondo **Papel Crema `#F5F0E8`**: caen 4 sellos exagerados sobre nuestro stickman teatralmente dramático (`TRABAJO`, `CANSANCIO`, `TRÁFICO`, `EL UNIVERSO`) mientras arriba aparece en serif cursiva sarcástica `«No tengo tiempo...»` y abajo el sello rojo `[ ¡POBRECITO! ]`.

### Escena 2 (`6.60–12.63 s`) — PRUEBA EN VIVO + HARD SILENCE DROP (`11.98–12.60 s`)
- **Voz:** `6.60–11.95`: *"¡Rápido! Saca el celular. Abre ajustes. Entra a Tiempo en pantalla. Míralo."* (silencio `11.95–12.63 s` — **HARD SILENCE DROP: música cae a `-40 dB` en `11.98–12.60 s`!**).
- **Visual:** **Extreme Close-Up** 3D de la mano de nuestro stickman tocando una interfaz estilizada limpia de smartphone negro/violeta: `AJUSTES` → `TIEMPO EN PANTALLA` → barra cargando en suspenso… en `11.98 s` silencio absoluto justo antes de revelar el número.

### Escena 3 (`12.63–25.12 s`) — GOLPE NUCLEAR: `4 HORAS AL DÍA` = `60 DÍAS AL AÑO`
- **Voz:** `12.63–24.37`: **EXPLOSIÓN:** *"¡CUATRO HORAS AL DÍA! ¡Más de mil cuatrocientas horas al año! ¡Sesenta días enteros sin dormir regalados a un algoritmo mientras le juras a todo el mundo que estás «ocupadísimo»!"* (pausa `24.37–25.12`).
- **Visual:** **DROP BRUTAL EN `12.63 s`!**
  - `12.63 s`: **Poster Flip #1 en Rojo Alarma `#FF1E27` y Negro** — barras verticales de uso disparándose hasta el techo + cifra monumental en **Amarillo Eléctrico**: `4 HRS / DÍA` con *camera-shake*.
  - `14.7 s`: el contador salta `4 HRS → 1,460 HRS/AÑO → 60 DÍAS ENTEROS` mientras un enorme ojo-algoritmo violeta/rojo 3D absorbe 60 hojas de calendario en llamas que salen del cuerpo del stickman (`«ocupadísimo»` en serif cursiva flotando tachada).

### Escena 4 (`25.12–42.67 s`) — NO TE FALTA TIEMPO, TE FALTA RESPETO
- **Voz:** `25.12–41.72`: *"¡DEJA DE MENTIRTE! No te falta tiempo. Te falta respetar tu propia vida. Encuentras tiempo para series, para chismes, para peleas en comentarios... pero no encuentras una maldita hora para construir el futuro que dices querer. ¡DEJA DE REGALAR TU VIDA A UNA PANTALLA!"* (pausa `41.72–42.67`).
- **Visual:**
  - `25.12 s`: nuestro stickman frente a 3 pantallas 3D flotantes violeta/rojo (`SERIES`, `CHISMES`, `PELEAS`) que brillan llenas, y al lado un cofre/proyecto dorado con el letrero apagado `[ 00:00 — TU FUTURO ]`.
  - `39.77 s` (`¡DEJA DE REGALAR TU VIDA A UNA PANTALLA!`): **Poster Flip #2 en Amarillo Eléctrico `#FFE600` y Rojo** — nuestro stickman levanta los brazos con venas Kintsugi encendidas y revienta las 3 pantallas parásitas en mil fragmentos de cristal (física real Regla 9) con *camera-shake*.

### Escena 5 (`42.67–55.77 s`) — LA `1 HORA SAGRADA` (`365 HORAS AL AÑO`)
- **Voz:** `42.67–54.75`: *"Una hora sagrada al día. Sin celular. Sin ruido. Sin negociar. Trescientas sesenta y cinco horas en un año construyen un físico, un negocio o una habilidad que te cambia el destino entero."* (pausa `54.75–55.77`).
- **Visual:**
  - `42.67 s`: reloj 3D monumental dorado/crema marcando limpiamente **`01:00`** con aura cálida Kintsugi mientras el celular queda encerrado en una caja negra atrás (`MODO AVIÓN`).
  - `48.2 s`: montaje rápido 3D **de perfil** mostrando los `365` bloques luminosos dorados/amarillos/violetas levantando sucesivamente 3 siluetas/obras monumentales (`FÍSICO` → `NEGOCIO` → `HABILIDAD`) en un horizonte que pasa de noche violeta a amanecer dorado intenso.

### Escena 6 (`55.77–67.40 s`) — CIERRE DE TEMPORADA 5: «¡CIERRA ESTA APP Y PONTE A CONSTRUIR!»
- **Voz:** `55.77–61.94`: *"No necesitas un milagro. Necesitas recuperar tus horas hoy. ¡CIERRA ESTA APP Y PONTE A CONSTRUIR!"* (pausa `61.94–62.81`) · `62.81–66.09`: *"Sígueme... si ya te cansaste de tus propias mentiras."* (`66.09–67.40` golpe final de temporada).
- **Visual:**
  - `59.5 s`: **Extreme Close-Up** del dedo de nuestro stickman deslizando y cerrando de golpe la ventana de la app hacia arriba (desaparece en chispas amarillas y doradas!).
  - `62.8–67.40 s`: plano final monumental de cierre de la **Temporada 5**: nuestro stickman erguido de frente/3/4 sobre una ciudad 3D multicolor bañada en luz oro, violeta y rojo al amanecer, con aura Kintsugi brillante y póster tipográfico final arriba (bien separado de su cabeza!):
    `1 HORA SAGRADA AL DÍA` (crema) / `CIERRA ESTA APP · CONSTRUYE` (amarillo eléctrico sobre barra roja alarma).

---

## 4. LAS 12 REGLAS TÉCNICAS + REGLA 12B
Cumplir estrictamente las **12 reglas** + **12b** (safe-zone TikTok `left>=90, right>=150, top>=190, bottom>=300`, cero solapamiento con gráficas/tarjetas/cabeza/piernas, relojes y números limpios sin recortes `x: 130..950`, tildes impecables `ÁÉÍÓÚÑ¿¡`, `depthTest` + rim-light, 12 fps orgánico, 3D rico 30 fps, caminatas siempre de perfil, cero clipping, 2+ Extreme Close-Ups, camera-shake).
- **Mezcla Audio Punk:** voz `voces_t5/s5_e10_voz.mp3` a `~-14.0 LUFS` (`true peak <= -0.8 dBFS`), beat `40 - Humans Are Such Easy Prey` en `-23` a `-25 dB` bajo voz, **Hard Cut Silence `-40 dB` en `11.98–12.60 s`**, explosión en `12.63 s` y elevación heroica en `42.67 s` (`voz >= +7.5 dB` siempre), SFX de toques de pantalla (`7–11 s`), alarma pesada (`12.63 s`), cristales rompiéndose (`40.0 s`) y *whoosh* de app cerrándose (`60.0 s`).
