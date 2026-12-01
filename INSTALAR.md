# Dev Hub para GitHub — instalar

Qué hace: en cada repo de github.com aparece un botón **Dev Hub** abajo a la derecha. Analiza el repo con la API pública (licencia, actividad, estrellas, avisos), te deja **copiar** comandos (skill → tu Claude, clonar en tu PC, instalar dependencias), abrir fork o github.dev, y **guardar** el repo con ♥ / 💡 / ✔ / ✕ para llevarlo a tu Dev Hub.

Importante: una extensión del navegador **no puede ejecutar comandos en tu PC** (el navegador lo impide a propósito). Copia el comando y lo pegas tú en la terminal, después de leer el repo.

## Chrome / Brave / Edge (más fácil)
1. Abre `chrome://extensions` (en Brave: `brave://extensions`).
2. Activa **Modo desarrollador** (arriba a la derecha).
3. Pulsa **Cargar descomprimida** y elige la carpeta `~/Desktop/DevHub-Extension`.
4. Abre cualquier repo en github.com y verás el botón.

## Safari
La app ya está compilada en `~/Applications/DevHubGitHub.app` (firma local, sin cuenta de desarrollador).
1. Safari → Ajustes → Avanzado → marca «Mostrar funciones para desarrolladores».
2. Menú Desarrollar → **Permitir extensiones sin firmar** (Safari lo desactiva al cerrarse; hay que repetirlo).
3. Abre `DevHubGitHub.app` una vez.
4. Safari → Ajustes → Extensiones → activa **DevHubGitHub** y permite el acceso a github.com.

## Llevar lo guardado al Dev Hub
Icono de la extensión → **Exportar para Dev Hub** → en la app Dev Hub: Datos → **Importar de la extensión**.

## Límites
- La API pública permite 60 consultas por hora; cada repo gasta 2 (hay caché de 30 min).
- El análisis es heurístico: no es una auditoría de seguridad.
- Si GitHub cambia el meta `octolytics-dimension-repository_nwo`, el botón dejaría de aparecer en repos.

## Actualización 0.2.0
- Detecta el repo por la URL (ya no depende de la etiqueta interna de GitHub).
- Botones «Instalar como skill», «Clonar a ~/DevHub-Repos» y «Enviar a la Sede». Abren la app Dev Hub de Mac, que pide confirmación antes de ejecutar nada. Brave preguntará «¿Abrir Dev Hub?»: marca «Permitir siempre» si quieres.
- Tras actualizar los archivos: brave://extensions → botón de recargar de «Dev Hub para GitHub».
