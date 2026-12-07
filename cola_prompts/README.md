# Cola automática de prompts

Una tarea programada despierta la sesión de Claude cada hora. En cada disparo:

1. Trae la rama `claude/clever-hypatia-kiqcw5`.
2. Si hay archivos en `cola_prompts/pendientes/`, toma **el primero en orden alfabético**.
3. Lo ejecuta completo, como si lo hubieras enviado tú en el chat: video, QC, hoja de contacto, README, commit y push.
4. Lo mueve a `cola_prompts/hechos/` y anota el resultado en `cola_prompts/registro.md`.
5. Procesa **uno por disparo**. Si la cola está vacía, no hace nada.

## Cómo añadir prompts

- **Desde el móvil o la PC (GitHub):** abre el repo, cambia a la rama `claude/clever-hypatia-kiqcw5`, entra a `cola_prompts/pendientes/` y usa **Add file → Create new file**. Pega el prompt y haz commit directo a esa rama.
- **Desde el chat:** pega uno o varios prompts y pídele a Claude que los guarde en la cola.
- **Desde Antigravity:** pega una vez el texto de [`PROMPT_ANTIGRAVITY.md`](PROMPT_ANTIGRAVITY.md); después, cada prompt que le pases con `COLA:` lo sube solo a `pendientes/` con el número siguiente.

## Nombres de archivo

Usa un número para fijar el orden: `08_titulo_corto.md`, `09_otro.md`, ... Cada archivo lleva el prompt completo, igual que lo pegarías en el chat.
