# Qwen offline en FARO / DondeEstás

Qwen offline usa Ollama en el mismo equipo que abre la web. La web desplegada no aloja el modelo: el navegador se conecta a un pequeño puente local en 127.0.0.1:8787, y este puente consulta Ollama en 127.0.0.1:11434.

## Requisitos

- Equipo Windows, macOS o Linux con Node.js 20 o posterior.
- Ollama instalado.
- Memoria suficiente para el modelo elegido. El perfil inicial es qwen2.5:3b; el rendimiento depende del equipo.
- El primer acceso a la web necesita internet. Una vez abierta, la inferencia Qwen se realiza localmente; el modelo debe estar descargado.

## Instalación inicial

1. Instala Ollama desde https://ollama.com/download.
2. Abre una terminal dentro de la carpeta del repositorio.
3. Descarga el modelo:
   
   `ollama pull qwen2.5:3b`

4. Instala las dependencias del proyecto:
   
   `npm install`

5. Inicia el puente local y deja esa terminal abierta:
   
   `npm run qwen:offline`

6. Abre DondeEstás en el mismo equipo y selecciona **Qwen offline (tu equipo)**.

El puente local responde en `http://127.0.0.1:8787/health`. Debe devolver `ok: true` y el nombre del modelo.

## Cambiar de modelo

Puedes usar otro modelo ya descargado configurando la variable antes de iniciar el puente:

PowerShell:
`$env:QWEN_LOCAL_MODEL='qwen2.5:7b'; npm run qwen:offline`

macOS / Linux:
`QWEN_LOCAL_MODEL=qwen2.5:7b npm run qwen:offline`

## Privacidad y límites

- En modo offline, los mensajes de chat y textos analizados se envían al Ollama local, no a la API Qwen en la nube.
- El puente solo escucha en la interfaz local 127.0.0.1 y limita los orígenes web permitidos.
- No escribas públicamente teléfonos, domicilios, identificaciones, datos de menores ni coordenadas de posibles hallazgos.
- Qwen puede equivocarse. Sus resultados son apoyo para organizar información y siempre requieren revisión humana.
- Guardar un borrador en DondeEstás no presenta automáticamente una denuncia ni genera un folio oficial.
- En un teléfono, 127.0.0.1 apunta al propio teléfono. Si Ollama corre en una computadora distinta, este modo no conectará desde el móvil sin una configuración de red local adicional y segura.
