Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Iniciamos la **TEMPORADA 2** (100% conceptos originales, calidad de estudio).
Vamos a producir **`output/s2_e01_raices_vs_aplausos_es.mp4`** (**22 segundos exactos**, 1080x1920, H.264 + AAC) con nuestra identidad de marca (**Noir Ámbar + Kintsugi dorado + contraste Azul Frío + stickman 2D con trazo de tinta a 12 fps sobre entorno 3D a 30 fps**).

### 0. REGLAS TÉCNICAS OBLIGATORIAS DE LA TEMPORADA 2 (CORRECCIÓN DE BUGS DE T1)
Aplica estas 6 reglas estrictas en el código antes de renderizar:
1. **Clamp obligatorio de textos y etiquetas:** ninguna etiqueta flotante ni título puede cortarse ni tocar bordes. Usa márgenes mínimos estrictos: `left >= 90px`, `right >= 150px` (zona de botones de TikTok), `top >= 190px`, `bottom >= 280px`.
2. **Contraste de texto sobre cielos brillantes:** siempre que aparezca texto blanco/dorado sobre amaneceres o luz intensa, coloca detrás un **degradado oscuro suave** (o sombra difusa amplia) para que la legibilidad sea 100% perfecta en celular.
3. **Oclusión 3D real (`depthTest`) y cero contraluz invertido:** el personaje nunca debe "flotar encima" de objetos en primer plano ni volverse marrón oscuro frente a luces brillantes; aplica siempre un **rim-light dorado limpio** en sus bordes cuando esté iluminado.
4. **Brillo mínimo en escenas frías (prueba celular al 40%):** en escenas nocturnas/azul frío, mantén un **rim-light azul hielo nítido** en las siluetas y objetos clave para que todo se distinga al instante sin subir brillo.
5. **Micro-actuación humana (prohibida la pose "palito tieso"):** al detenerse o en el cierre, usa codos ligeramente flexionados, respiración sutil en hombros y ligero giro de cabeza hacia la luz.
6. **Validación automática de audio:** verifica por código antes de terminar que el intro (`0–7.5s`) sea claramente más contenido (`<= -18 dB`) que el post-drop (`-10` a `-12.5 dB` sostenidos) y que haya un salto real `>= +10 dB` en el drop.

### 1. AUDIO EXACTO (CORTE DE 22s + POP EN SILENCIO REAL)
- **Track exacto:** `beats edit/06 - SUPREME (Super Slowed) - HZXK.mp3` cortado EXACTAMENTE desde **`32.25s` hasta `54.25s`** (22 segundos).
- **Diseño sonoro tipo EDIT:**
  - **0.0s – 7.5s (Intro contenido):** aplica `lowpass ~650 Hz` y `-6 dB` al intro (`32.25s–39.75s`) para crear contraste real, sumando SFX sutiles de globos inflándose, notificaciones/aplausos digitales fríos y pala/tierra cavándose abajo.
  - **7.55s – 7.95s (SILENCIO NATIVO DE `-34.3 dB` en `40.00s` del MP3):** deja respirar ese silencio exacto y clava un **SFX seco y contundente de GLOBO REVENTANDO (`POP!`) en `7.75s`**.
  - **8.00s – 22.0s (DROP EXACTO en `40.25s` del MP3):** abre el filtro al 100%, sube ganancia limpia al rango `-11` / `-12 LUFS` con *beat-sync* en cada bombo (pulsos de energía dorada subiendo por las raíces subterráneas y micro-zoom).

### 2. HISTORIA 100% ORIGINAL ENTENDIBLE EN 1 SEGUNDO SIN LEER (ESPAÑOL)
Concepto: **"EL GLOBO DE LOS LIKES" (`VALIDACIÓN` vs. `RAÍCES`)**. Usa fuente limpia con tildes perfectas (`Á, É, Í, Ó, Ú, Ñ`):

- **0.0s – 5.2s (El ascenso fácil vs. el trabajo invisible):**
  - Escenario 3D amplio con línea de suelo horizontal clara (dejando espacio arriba para el cielo y abajo para mostrar luego el subsuelo).
  - **Izquierda (`VALIDACIÓN`, tono azul frío):** pantallas pequeñas le lanzan corazones/aplausos azules; cada like infla más un **gran globo azul luminoso atado a su cintura**, elevándolo rápido y sin esfuerzo por el aire mientras mira hacia abajo con soberbia.
  - **Derecha (`RAÍCES`, nuestro stickman Kintsugi):** en penumbra con rim-light suave, nadie lo aplaude; trabaja en silencio cavando y plantando hacia abajo en el suelo oscuro — desde arriba parece que "no sube nada" mientras el otro ya vuela altísimo.
  - Texto superior limpio (`0–5.0s`): `LO QUE SUBE CON APLAUSOS...`

- **5.2s – 7.95s (Se apagan los likes + Viento + El `POP!` en el silencio de `7.75s`):**
  - Arriba en el aire frío (`5.2s–7.4s`), las pantallas azules se apagan y entra una **ráfaga de viento frío lateral** (líneas de viento visibles). El globo azul se sacude violentamente, se agrieta…
  - **Exacto en `7.75s`** (durante el silencio `-34.3 dB`): **¡`POP!` — el globo azul revienta en fragmentos fríos** y el personaje de `VALIDACIÓN` queda suspendido un instante en el vacío!

- **8.00s – 15.5s (EL DROP en `8.00s` — Caída libre + CORTE SUBTERRÁNEO 3D DE RAÍCES DORADAS):**
  - **Exacto en `8.00s`:** flash dorado + shake de impacto → a la izquierda, `VALIDACIÓN` **cae en picada** sin nada que lo sostenga.
  - **Simultáneamente (`8.5s–12.0s`):** la cámara 3D desciende suavemente mostrando un **corte transversal transparente bajo el suelo 3D** debajo del stickman de `RAÍCES`: se revela lo que nadie veía durante todo ese tiempo — **una red inmensa, ramificada y profunda de RAÍCES DORADAS KINTSUGI brillando en oro ámbar bajo la tierra!**
  - **12.0s – 15.5s (*beat-sync*):** pulsos de luz dorada suben por las raíces al ritmo del bombo y **hacen brotar desde la tierra un pilar/tronco geométrico de oro cálido** que eleva a nuestro stickman *Kintsugi* firme y sereno sobre la tormenta, sin tambalearse aunque el viento siga soplando.

- **15.5s – 22.0s (Cierre épico con movimiento continuo — Sin congelar):**
  - Plano general 3D cinematográfico que muestra a la vez **arriba** (nuestro stickman erguido en el amanecer ámbar con el viento moviendo polvo dorado y respiración natural, sin pose tiesa) y **abajo en el corte del suelo** (la gigantesca red de raíces doradas sosteniéndolo firme), mientras a la izquierda solo queda el globo azul desinflado tirado en el piso.
  - La cámara mantiene un ligero *dolly-out* continuo hasta el segundo `22.0` (nunca congelada) para invitar al *rewatch*.
  - Texto final en 2 golpes sincronizados al beat (con degradado oscuro suave detrás y márgenes seguros):
    `CAE CUANDO SE APAGA EL RUIDO.`
    `CONSTRUYE RAÍCES, NO APLAUSOS.`

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, 22s, H.264 `yuv420p`, AAC 192 kbps) e imprime la curva RMS por segundo confirmando: intro `<= -18 dB`, silencio en `7.75s`, salto `>= +10 dB` en `8.00s` y post-drop sostenido entre `-10` y `-12.5 dB`.
2. Extrae una hoja de contacto de **12 fotogramas** (`output/preview_s2_e01_es.jpg`) e inspecciónala visualmente confirmando **cero bugs de T1**:
   - Ningún texto ni etiqueta (`VALIDACIÓN`, `RAÍCES`) cortado ni pegado al borde derecho.
   - Contraste perfecto del texto final sobre el amanecer.
   - Corte subterráneo de las raíces doradas 100% entendible sin leer.
   - Posturas naturales con codos curvos y rim-light claro en escenas frías.
3. Guarda los scripts en `s2_e01/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
