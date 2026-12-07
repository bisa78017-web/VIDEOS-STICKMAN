Trabaja sobre la rama `claude/clever-hypatia-kiqcw5` de este repo (`VIDEOS-STICKMAN`).

Continuamos la **TEMPORADA 4 — FORMATO NARRADO CINEMATOGRÁFICO** (guion narrado + subtítulos editoriales limpios + **nuestro estilo 2D en 3D Noir Ámbar + Kintsugi + entornos ricos + SFX especiales**).
Vamos a producir **`output/s4_e03_precio_del_promedio_es.mp4`** (**79.8 segundos exactos**, 1080x1920, H.264 + AAC).

### 0. REGLAS TÉCNICAS OBLIGATORIAS (T2 + `cola_prompts/REGLAS_EXTRA.md` — CERO BUGS VISUALES)
Aplica las 6 reglas de T2 **más** las Reglas 7, 8 y 9 de `cola_prompts/REGLAS_EXTRA.md`:
1. **Clamp obligatorio de subtítulos, contadores y letreros:** márgenes estrictos `left >= 90px`, `right >= 150px`, `top >= 190px`, `bottom >= 300px`. Todos los letreros 3D se leen de izquierda a derecha (nunca en espejo).
2. **Subtítulos cinéticos editoriales:** frases cortas sincronizadas con la voz (3–6 palabras), tildes perfectas (`Á, É, Í, Ó, Ú, Ñ, ¿`), palabra clave en **oro ámbar**, siempre sobre degradado oscuro suave.
3. **Oclusión 3D real (`depthTest`) y cero contraluz invertido:** escritorios, puertas numeradas (`#1` a `#10`), escalera final y personajes respetan profundidad real; **rim-light dorado limpio** en bordes iluminados.
4. **Brillo mínimo en escenas frías (celular al 40%):** rim-light azul hielo claro en oficina rutinaria y pasillo de puertas.
5. **Micro-actuación humana:** cansancio en oficina, reacción de alerta al frenar el reloj, tropiezo y resiliencia frente a puertas #1 y #2, y paso firme hacia la cima (cero pose palito tieso).
6. **Entornos 3D ricos en capas (Regla 7):** oficina cubicular 3D con monitor, ventana gris y calendario `L M X J V`; salón oscuro con visiones doradas flotantes; pasillo monumental 3D con 10 puertas numeradas; y gran escalera dorada sobre multitud hacia estrella/amanecer.
7. **Caminatas estrictamente de perfil o 3/4 (45°–90°) (Regla 8):** NUNCA plano desde atrás alejándose con zancadas laterales.
8. **Cero clipping (Regla 9):** personajes sentados en oficina/sofá con `pull` limpio sin cortar piernas; pies apoyados en el piso y peldaños reales; revisa recortes ampliados en momentos de contacto.

### 1. LOCUCIÓN, MÚSICA CON DUCKING Y SFX ESPECIALES (SINCRONÍA AL MILISEGUNDO)
- **Locución protagonista (YA EN EL REPO):** `voces_t4/s4_e03_voz.mp3` (**78.83s**). Duración total del video: **79.8s**.
- **Música de fondo (YA EN EL REPO):** `beats edit/25 - Snowfall (Slowed) - Oneheart [T4 Narrado].mp3` (tramo limpio `0.0s → 79.8s` con fade-out suave en `78.5s–79.8s`).
- **Mezcla profesional de narración (`audio.py` + `qc.py`):**
  - **Voz cristalina al frente:** normalizada a `-14.5 LUFS` (compresión suave 3:1, `highpass 80 Hz`).
  - **Ducking automático:** música suave debajo de la voz (`-25` a `-27 dB`), **corte seco de música durante 1.2s en `17.3s–18.5s`** (*"Espera. Un momento."* — efecto ruptura de cuarta pared!), y subida envolvente a `-20 dB` en la puerta `#10` (`51.2s`) y en la escalera final (`66–79s`).
  - **SFX especiales sincronizados (`-18` a `-21 dB`):** teclado/reloj monótono (`0–16s`), **freno seco de reloj/vinilo (`RECORD STOP / CLICK`) exacto en `17.3s`**, chispas eléctricas en puertas `#1` y `#2` (`46.5s` y `48.2s`), **gran puerta pesada abriéndose con resonancia cálida en `51.2s`** (*"Pero el décimo..."*) y pasos firmes en escalera de piedra (`66–75s`).

### 2. COREOGRAFÍA VISUAL SINCRONIZADA A LOS TIMESTAMPS REALES DE LA VOZ
- **`0.0s – 16.5s`** (*"Lo más probable es que termines teniendo una vida promedio... gente cómoda siendo promedio"*):
  - Oficina 3D gris-azul repetitiva: escritorio con monitor, reloj marcando 9 a 5, y un panel de días `L M X J V` tachándose en bucle mientras una fila de siluetas grises teclea igual.
- **`17.0s – 23.5s` (RUPTURA DE CUARTA PARED — *"Espera. Un momento. ¿Qué pasa? ¿No quieres esa vida?"*):**
  - Exacto en **`17.3s`**: **SFX de freno seco** → el reloj y el bucle se congelan de golpe, las luces frías bajan y la cámara hace zoom rápido a nuestro stickman levantándose de la silla y mirando hacia la luz!
- **`24.0s – 33.0s`** (*"Ah, quieres libertad... mirar atrás con orgullo"*):
  - Flotan frente a él 3 marcos luminosos dorados 3D (horizonte abierto, un reloj sin cadenas, dos siluetas abrazándose en luz cálida) que iluminan sus ojos.
- **`33.5s – 44.2s`** (*"Entonces dime algo... esfuerzo ordinario"*):
  - Contraste duro en azul frío: nuestro stickman tirado en un sofá mirando el celular mientras los marcos dorados se alejan arriba inalcanzables (`35.5s–43.5s`).
- **`44.5s – 57.2s` (PASILLO DE LAS 10 PUERTAS — *"Tu primer intento puede salir horrible... si te bajas en el número dos"*):**
  - Gran pasillo 3D en perfil con puertas numeradas `#1`, `#2`, `#3` ... `#10`:
    - Empuja `#1` (`45.5s`): chispas frías, se cierra en su cara (le nace primera grieta *Kintsugi*).
    - Empuja `#2` (`47.8s`): puerta se quiebra; otras siluetas se dan la vuelta y se rinden ahí.
    - **`51.2s` (*"Pero el décimo..."*):** camina de perfil con grietas *Kintsugi* encendidas hasta la **puerta `#10`** y la abre de par en par → **explosión de luz ámbar dorada** inundando todo el pasillo!
- **`57.5s – 79.8s`** (*"Querer llegar arriba no te hace especial... Sígueme si hoy dejas de negociar con tus metas"*):
  - Plano amplio cinematográfico: abajo en azul frío una multitud enorme mira hacia una estrella dorada lejana sin moverse; a la derecha, nuestro stickman *Kintsugi* sube **de perfil** una gran escalera iluminada en oro hacia el amanecer ámbar sin nadie aplaudiendo (*dolly* ascendente continuo hasta `79.8s`).

### 3. CONTROL DE CALIDAD OBLIGATORIO ANTES DE ENTREGAR
1. Verifica con `ffprobe` (1080x1920, ~79.8s, H.264 `yuv420p`, AAC 192 kbps) y `qc.py` confirmando voz cristalina (`~-14.5 LUFS`) y corte limpio en `17.3s`.
2. Revisa recortes ampliados en momentos de contacto (oficina, sofá, puertas, peldaños) y extrae hoja de contacto de **12 fotogramas** (`output/preview_s4_e03_es.jpg`) verificando subtítulos limpios, tildes perfectas y cero clipping.
3. Guarda los scripts en `s4_e03/` y haz commit + push a `claude/clever-hypatia-kiqcw5`.
