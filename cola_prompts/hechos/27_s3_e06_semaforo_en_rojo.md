Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Continuamos la **TEMPORADA 3** (nuevas mecánicas virales de simulación + HUD en vivo + entornos 3D ricos de estudio).
Vamos a producir **`output/s3_e06_semaforo_en_rojo_es.mp4`** (**22 segundos exactos**, 1080x1920, H.264 + AAC) con nuestra identidad de marca (**Noir Ámbar + Kintsugi dorado + contraste Azul Frío + stickman 2D con trazo de tinta a 12 fps sobre entorno 3D a 30 fps**).

### 0. REGLAS TÉCNICAS OBLIGATORIAS (T2 + `cola_prompts/REGLAS_EXTRA.md` — CERO BUGS VISUALES)
Aplica las 6 reglas de T2 **más** las Reglas 7, 8 y 9 de `cola_prompts/REGLAS_EXTRA.md`:
1. **Clamp obligatorio de textos, letreros y pills:** márgenes estrictos `left >= 90px`, `right >= 150px`, `top >= 190px`, `bottom >= 280px`. Todos los letreros 3D deben leerse de izquierda a derecha (nunca invertidos en espejo).
2. **Contraste de texto:** degradado oscuro suave detrás de todo texto y HUD sobre luces brillantes o amaneceres.
3. **Oclusión 3D real (`depthTest`) y cero contraluz invertido:** vehículos, postes de semáforo, edificios y personajes respetan profundidad real; aplica **rim-light dorado limpio** en bordes iluminados.
4. **Brillo mínimo en escenas frías (celular al 40%):** rim-light azul hielo nítido en la avenida nocturna lluviosa y el carril frío.
5. **Micro-actuación humana:** movimientos expresivos de perfil al volante/manillar (sacudida brusca en frenadas arriba vs. postura relajada y constante abajo).
6. **Validación automática de audio (`qc.py`):** intro `<= -18 dB` (`0–7.2s`), caída limpia en `7.00s` (`-21.7 dB` nativo), salto real `>= +10 dB` en el drop (`9.50s` o entrada fuerte desde `7.50s` a `9.50s`) y post-drop sostenido entre `-10` y `-12.5 dB`.
7. **Entornos 3D ricos (Regla 7):** avenida urbana nocturna en 2 carriles paralelos (asfalto húmedo reflectante, postes con semáforos 3D funcionales rojo/verde, edificios con ventanas iluminadas, farolas, señales viales y lluvia/polvo 3D).
8. **Movimiento y caminatas estrictamente de perfil o 3/4 (45°–90°) (Regla 8):** cámara lateral/isométrica mirando el avance de perfil; nunca desde atrás alejándose.
9. **Cero clipping (Regla 9):** personajes apoyados correctamente dentro/sobre su vehículo ligero o plataforma sin atravesar chasis ni suelo; revisa recortes ampliados en momentos de contacto antes del render final.

### 1. AUDIO EXACTO (CORTE NUEVO DE ECLIPSER + DROP EN `9.50s`)
- **Track exacto:** `beats edit/09 - ECLIPSER (Super Slowed) - PINKY SMASH.mp3` cortado EXACTAMENTE desde **`95.50s` hasta `117.50s`** (22 segundos — tramo totalmente distinto al de T2).
- **Diseño sonoro tipo EDIT:**
  - **0.0s – 7.2s (Intro muffled):** aplica `lowpass ~650 Hz` y atenúa suavemente para mantener el intro en `-19` a `-21 dB` (`<= -18 dB`) + SFX de acelerón brusco, frenazo seco (`SKRRR!`) y tintineo de esferas doradas cayendo al suelo en el panel superior.
  - **6.75s – 7.45s (Bajón natural `-21.7 dB` en `102.50s` del MP3):** frenazo brutal + motor ahogándose con humo en el carril superior (`APURO`), mientras el carril inferior desliza silencioso entrando en onda verde.
  - **7.50s – 9.50s (Subida al DROP MÁXIMO en `9.50s`, `105.00s` del MP3 a `-3.5 dB`):** abre el filtro por completo en `7.5s` y clava el impacto máximo de **ola verde continua** en **`9.50s`** (normalizado a `-11` / `-12 LUFS`), con *beat-sync* en cada semáforo poniéndose en verde a su paso!

### 2. HISTORIA 100% ORIGINAL ENTENDIBLE SIN LEER — SIMULACIÓN DE TRÁFICO + MEDIDOR `ENERGÍA` (ESPAÑOL)
Concepto: **"EL SEMÁFORO EN ROJO" (`APURO` vs. `RITMO`)** — inspirado en la mecánica viral de tráfico de `@smarterchoicevs`, adaptado a stickman Noir Ámbar + Kintsugi. Usa fuente limpia con tildes perfectas (`Á, É, Í, Ó, Ú, Ñ`):

Divide el lienzo 1080x1920 en **2 carriles/paneles horizontales paralelos (50/50)** con vista lateral 3/4 de perfil avanzando hacia la derecha, y un **medidor HUD limpio de `ENERGÍA`** en cada panel:
- **Panel superior (`APURO`, azul frío — empieza `ENERGÍA: 100%`)**
- **Panel inferior (`RITMO`, Kintsugi — empieza `ENERGÍA: 100%`)**

**Sincronía segundo a segundo:**
- **0.0s – 7.2s (Acelerones inútiles vs. Flujo constante):**
  - En ambos carriles hay una serie de **3 semáforos 3D en rojo/verde** sobre la avenida nocturna.
  - **Arriba (`APURO`):** pisa a fondo desesperado entre semáforo y semáforo, zigzagueando y clavando los frenos de golpe en el 1.er rojo (`2.2s`) y el 2.º rojo (`4.8s`). **En cada frenazo violento, salen despedidas esferas doradas de energía de su depósito hacia el asfalto** (`100% → 68% → 34%`)!
  - **Abajo (`RITMO`, Kintsugi):** mantiene una velocidad constante, calma y fluida; ni acelera en pánico ni frena en seco → mantiene **`ENERGÍA: 100%`** intacta y su estela dorada *Kintsugi* ilumina el asfalto húmedo.
  - Texto superior limpio (`0–4.8s`): `ACELERAR NO CAMBIA LA LUZ ROJA.`

- **7.2s – 9.5s (Colapso arriba — La ola verde abajo):**
  - Arriba (`APURO`): da un último acelerón furioso hacia el 3.er semáforo en rojo y **frena en seco echando humo gris del motor (`ENERGÍA: 8%`)** mientras ve pasar de largo al otro carril.
  - Abajo (`RITMO`): justo cuando se acerca al 3.er semáforo en **`9.50s` (DROP MÁXIMO)**, la luz cambia exactamente a **verde/ámbar dorado** sin que tenga que detenerse ni un segundo!

- **9.50s – 16.5s (EL DROP en `9.50s` — Ola verde imparable al amanecer):**
  - **Exacto en `9.50s`:** flash dorado + *beat-sync* → el panel inferior cruza fluido mientras **todos los semáforos siguientes se abren en cascada dorada** al ritmo del beat y la avenida nocturna se transforma en un **amanecer ámbar radiante** con reflejos dorados en el piso mojado.
  - Arriba, el vehículo azul frío intenta arrancar de nuevo pero **se queda sin energía (`0%`) apagado frente al mismo semáforo rojo**.

- **16.5s – 22.0s (Cierre con movimiento continuo — Sin congelar):**
  - *Dolly* lateral continuo de perfil hasta `22.0s`: abajo sigue avanzando sereno hacia el horizonte dorado con `ENERGÍA: 100%` intacta; arriba queda atrás en la penumbra azul fría junto a sus esferas desperdiciadas en el asfalto.
  - Texto final en 2 golpes centrados sobre la franja divisoria (con degradado oscuro suave y márgenes seguros):
    `LAS PRISAS TE VACÍAN EN CADA FRENO.`
    `EL RITMO CONSTANTE SIEMPRE LLEGA PRIMERO.`

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, 22s, H.264 `yuv420p`, AAC 192 kbps) y `qc.py` confirmando intro `<= -18 dB`, caída en `7.00s`, drop `>= +10 dB` y post-drop `-10` a `-12.5 dB`.
2. Revisa recortes ampliados en contacto vehículo/personaje/asfalto (Regla 9: cero clipping) y extrae hoja de contacto de **12 fotogramas** (`output/preview_s3_e06_es.jpg`) verificando:
   - Que las esferas de energía cayendo en cada frenada y el medidor `100% → 8%` arriba se entienden **100% sin leer**.
   - Tildes perfectas (`SEMÁFORO`, `VACÍAN`) y cero textos cortados.
3. Guarda los scripts en `s3_e06/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
