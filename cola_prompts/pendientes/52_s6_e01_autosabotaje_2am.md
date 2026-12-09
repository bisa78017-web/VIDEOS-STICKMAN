# S6E01 — «¿"Insomnio"? ¡Autosabotaje a las 2 AM!» (Temporada 6 · Modo PUNK · `@liesyoutell2` + 3D Multicolor)

## 0. REFERENCIAS Y FORMATO
Mantener la estética ganadora de Temporada 5 (`referencias_t5/storyboard_liesyoutell2_ref1.jpg`, `ref2.jpg`, `ref3.jpg`): tipografía póster cinética + Poster Flips de alto contraste + paleta multicolor vibrante + **nuestro stickman 2D orgánico a 12 fps** en **entornos 3D ricos a 30 fps**.
- Formato: **1080×1920 vertical (9:16), 30 fps** · Duración total: **`70.7 s`** (voz real `69.49 s`).
- Voz obligatoria: **`voces_t6/s6_e01_voz.mp3`** (`69.49 s`, 48 kHz mono).
- Música obligatoria: **`beats edit/41 - Hydrogen - MOON [T6 Punk].mp3`** (pulso nocturno hipnótico desde `0.0 s`, Hard Silence Drop en `26.55–27.10 s` y drop potente en `43.88 s`).
- Salida final: `output/s6_e01_autosabotaje_2am_es.mp4` + `output/preview_s6_e01_es.jpg`.

## 1. PALETA MULTICOLOR PUNK
1. **Negro Medianoche (`#07070D`)** · 2. **Violeta Eléctrico (`#9D4EDD`)** · 3. **Rojo Alarma (`#FF1E27`)** · 4. **Cian Pantalla (`#00E5FF`)** · 5. **Papel Crema + Oro Kintsugi (`#F5F0E8` / `#FFB703`)**.

## 2. GUION Y SINCRONIZACIÓN VISUAL EXACTA (`0.0 s` → `70.7 s`)
Usa Whisper (`s6_e01/voz_palabras.json`) sobre `voces_t6/s6_e01_voz.mp3`.
- **`0.00–7.28 s` (Hook):** *"¿Insomnio? ¡No tienes insomnio, tienes el brillo al cien por ciento pegado a la cara a las dos de la mañana!"* → Cuarto 3D oscuro, **Extreme Close-Up** del rostro de nuestro stickman iluminado al 100% por un foco cian cegador + reloj limpio `02:00` y sello `«¿INSOMNIO?»` en serif cursiva roja.
- **`7.80–19.06 s` (Staccato 00:00 → 02:40):** *"Mírate todas las noches: «Un video más» medianoche. «El último» una y media. «Ya me duermo» dos y cuarenta. ¡ESO NO ES INSOMNIO, ES AUTOSABOTAJE!"* → Cortes relámpago estilo `@liesyoutell2` con relojes gigantes limpios `00:00` → `01:30` → `02:40` (sin dígitos cortados!) + excusas en serif cursiva sobre Papel Crema; en `16.06 s`, **Poster Flip #1 en Rojo Alarma**: `¡ES AUTOSABOTAJE!` con *camera-shake*.
- **`19.06–28.34 s` (Interrogatorio + HARD SILENCE DROP `26.55–27.10 s`):** *"¡Rápido! Contéstame esto: ¿dónde duerme tu celular cada noche? ¿A diez centímetros de tu almohada, vibrando y brillando como un casino?"* → pausa tensa `26.55–27.10 s` (**música cae a `-40 dB`**) → `27.11 s`: *"Exacto."* → Celular gigante brillando como máquina tragamonedas violeta/cian al lado de la almohada 3D; en `27.11 s` corte seco negro con `EXACTO.` gigante.
- **`28.34–39.75 s` (El costo al día siguiente):** *"Te fríes el cerebro hasta la madrugada, despiertas hecho polvo con cinco alarmas, te tomas tres cafés solo para funcionar al treinta por ciento..."* → 5 relojes rojos sonando en cadena + batería `30%` roja parpadeando + 3 tazas de café mientras el stickman camina **de perfil** encorvado como zombi.
- **`39.75–50.92 s` (Clímax + DROP en `43.88 s`):** *"¡No estás cansado de la vida, estás destruyendo tu sueño! Un cerebro sin dormir toma malas decisiones... ¡RECUPERA TUS NOCHES!"* → **Extreme Close-Up** de un cerebro chispeando cortocircuitos violeta/rojo → en `48.83 s`, **Poster Flip #2 en Violeta Eléctrico y Crema**: nuestro stickman desconecta el brillo tóxico y enciende sus grietas **Kintsugi doradas** (`¡RECUPERA / TUS NOCHES!`).
- **`50.92–70.70 s` (Protocolo 7 noches + Cierre):** *"Cargador en otra esquina del cuarto. Modo avión treinta minutos antes. Un libro o el techo. Cero pantallas. Siete noches seguidas y te cambia la cabeza entera. Guarda esto. Sígueme... y vete a dormir a tu hora."* → Stickman camina **de perfil** enchufando el celular lejos de la cama, activa `[ ✈ MODO AVIÓN ]`, y una cuadrícula limpia `7 NOCHES ✓✓✓✓✓✓✓` se llena en oro/cian hasta un amanecer limpio 3D con batería `100%` + póster final: `CARGADOR LEJOS` (crema) / `RECUPERA TUS NOCHES` (amarillo sobre rojo).

## 3. LAS 12 REGLAS + REGLA 12B
Cumplir estrictamente las 12 reglas + 12b: safe-zone TikTok (`left>=90, right>=150, top>=190, bottom>=300`), tipografía póster `@liesyoutell2` (2–4 palabras gigantes, serif cursiva en excusas, tildes `ÁÉÍÓÚÑ¿¡`), cero solapamiento con tarjetas/cabeza/piernas, relojes nítidos dentro de `x: 130..950`, `depthTest` + rim-light, 12 fps orgánico, 3D rico 30 fps, caminatas de perfil, cero clipping, 2+ Extreme Close-Ups, camera-shake. Mezcla: voz `~-14.0 LUFS` (`true peak <= -0.8 dBFS`), beat `41 - Hydrogen` en `-23..-25 dB`, Hard Silence `-40 dB` en `26.55–27.10 s`, `voz >= +7.5 dB` siempre, SFX de notificaciones, 5 alarmas y clic de modo avión.
