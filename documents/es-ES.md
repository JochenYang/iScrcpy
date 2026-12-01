# Guía del usuario de iScrcpy

iScrcpy es una herramienta de duplicación de dispositivos Android basada en [scrcpy](https://github.com/Genymobile/scrcpy), que proporciona una GUI limpia y opciones de personalización ricas.

## Tabla de contenidos

- [Inicio rápido](#inicio-rápido)
- [Conectar dispositivos](#conectar-dispositivos)
- [Configuración de pantalla](#configuración-de-pantalla)
- [Grabación](#grabación)
- [Configuración de ventana](#configuración-de-ventana)
- [Duplicación de cámara](#duplicación-de-cámara)
- [Configuración de codificación](#configuración-de-codificación)
- [Configuración del servidor](#configuración-del-servidor)
- [Preguntas frecuentes](#preguntas-frecuentes)
- [Atajos de teclado](#atajos-de-teclado)
- [Soporte](#soporte)
- [Licencia](#licencia)

---

## Inicio rápido

### Requisitos del sistema

- Windows 10/11
- Dispositivo Android 5.0+
- Depuración USB habilitada
- Conexión de red WiFi

### Primer uso

1. Descargue e instale iScrcpy
2. Conecte su dispositivo Android a la computadora
3. Autorice la depuración USB en su dispositivo
4. Haga clic en "Iniciar Duplicación" en la tarjeta del dispositivo

### Descripción de la interfaz

**Barra de título**

- El logotipo de la esquina superior izquierda también es el botón para mostrar u ocultar la barra lateral: al pasar el cursor aparece el icono de contraer/expandir con un fundido
- Cambiar tema: alterna entre claro y oscuro (oscuro por defecto); la transición se expande como un círculo desde el punto de clic
- Sonidos de la interfaz: activados/desactivados, desactivados por defecto
- Menú de idioma: 简体中文, English, 日本語, 한국어, Español, Français, Türkçe
- Minimizar / Maximizar / Cerrar. Al cerrar se pregunta si desea "Minimizar a la bandeja" (seguir ejecutándose en segundo plano) o "Cerrar" la aplicación

**Barra lateral**

- Páginas: Dispositivos, Pantalla, Codificación, Servidor, Registros, Acerca de
- Al contraerla se convierte en una barra de iconos; pase el cursor sobre un icono para ver su nombre en un tooltip

Las notificaciones (duplicación iniciada, grabación iniciada, errores…) aparecen como toasts en la parte superior centrada de la ventana. Las sugerencias de los botones usan tooltips y las confirmaciones usan diálogos.

---

## Conectar dispositivos

### Conexión USB

1. Conecte su teléfono a la computadora usando un cable USB
2. Toque "Permitir" en el aviso de autorización
3. El dispositivo aparecerá en la lista de dispositivos USB
4. Haga clic en "Iniciar Duplicación"

### Conexión WiFi

**Método 1: Usar modo TCP/IP**

1. Primero conecte mediante USB
2. Haga clic en "Habilitar WiFi" en la tarjeta del dispositivo
3. Espere a que se obtenga la IP del dispositivo
4. Desconecte el USB y use la conexión WiFi

**Método 2: Conexión manual**

1. Asegúrese de que el teléfono y la computadora estén en la misma red
2. Habilite Opciones de desarrollador → Depuración inalámbrica en su teléfono
3. Haga clic en "Agregar Dispositivo WiFi"
4. Ingrese la dirección IP del dispositivo (ej: `192.168.1.100:5555`)

### Tarjeta del dispositivo

Cada tarjeta muestra el nombre del dispositivo, su id, una insignia USB/WiFi y una insignia de estado: Duplicando, Conectando, Conectado, No autorizado, Desconectado o Iniciando… Durante una grabación de sesión se muestra la insignia `REC`.

| Control | Cuándo aparece | Función |
|---------|----------------|---------|
| Iniciar Duplicación / Detener Duplicación | Siempre | Inicia o detiene la duplicación de este dispositivo |
| Habilitar WiFi | Dispositivo USB conectado | Cambia el dispositivo al modo WiFi (TCP/IP) |
| Cámara | Siempre | Abre o cierra una ventana de cámara independiente para este dispositivo |
| Administrador de archivos | Conectado | Explora el almacenamiento, sube / descarga / elimina archivos y carpetas |
| Instalar APK | Conectado | Instala un APK desde la computadora |
| Grabar | Duplicando | Inicia / detiene una grabación para la sesión actual (no cambia el ajuste "Grabar Automáticamente") |
| Silenciar / Activar sonido | Duplicando | Altera el audio solo para la sesión actual |
| Eliminar dispositivo | Sin duplicar | Quita el dispositivo de la lista |

El encabezado de la página también ofrece Actualizar, Conectar Todos (inicia la duplicación en todos los dispositivos conectados) y Agregar Dispositivo WiFi.

---

## Configuración de pantalla

Vaya a la pestaña "Pantalla". La página se divide en cuatro segmentos seleccionados en la parte superior: **Vídeo y audio**, **Entrada y ventana**, **Grabación** y **Pantalla y cámara**. Haga clic en "Guardar Configuración" en la esquina superior derecha para aplicar los cambios. Debajo de los segmentos, la **Vista previa del comando** muestra la línea de comandos de scrcpy que se ejecutará, con un botón Copiar.

### Vídeo y audio

| Opción | Descripción | Predeterminado |
|--------|-------------|----------------|
| Habilitar Video | Activa/desactiva el flujo de video | Activado |
| Habilitar Audio | Activa/desactiva el flujo de audio | Activado |
| Fuente de audio | Salida (predeterminada): reenvía todo el audio y silencia la reproducción en el dispositivo; Reproducción: captura el audio de las apps (Android 13+) y lo mantiene sonando; Micrófono: captura el micrófono del dispositivo | Salida |
| Seguir reproduciendo en el dispositivo | Solo con la fuente Reproducción: reproduce el audio en el dispositivo mientras se reenvía | Desactivado |
| Resolución Máxima | Límite del lado más largo: Resolución Original, 480p, 720p, 1080p, 2K, 4K o un valor personalizado | 1080p |
| Tasa de Bits de Video | 1 / 2 / 4 / 8 / 16 / 32 Mbps o un valor personalizado | 8 Mbps |
| Tasa de Fotogramas | 30 / 60 / 90 / 120 / 144 fps o un valor personalizado | 60 fps |
| Buffer de Video | Milisegundos; valores altos reducen el tartamudeo pero añaden latencia (0 = desactivado) | 0 |

### Entrada y ventana

Sección **Entrada** de este segmento:

| Opción | Descripción | Predeterminado |
|--------|-------------|----------------|
| Modo de teclado | SDK (predeterminado), UHID (HID virtual) o AOA (solo USB). UHID y AOA simulan un teclado físico, así que configure antes la distribución en el dispositivo. AOA no se puede seleccionar en Windows | SDK |
| Modo de ratón | SDK (predeterminado), UHID (HID virtual) o AOA (solo USB). UHID y AOA simulan un ratón físico; AOA solo funciona por USB | SDK |
| Modificador de atajos | Tecla modificadora de los atajos de scrcpy: Predeterminado (Alt izq. + Super izq.), Ctrl izq./der., Alt izq./der., Super izq./der. | Predeterminado |

La sección **Comportamiento de la Ventana** de este segmento se describe en [Configuración de ventana](#configuración-de-ventana).

### Pantalla virtual

El segmento **Pantalla y cámara** contiene las opciones de pantalla virtual:

| Opción | Descripción | Predeterminado |
|--------|-------------|----------------|
| Pantalla virtual | Crea una pantalla Android independiente en lugar de espejar la principal. Requiere el flujo de vídeo activado | Desactivado |
| Resolución y densidad | Formato `1920x1080` o `1920x1080/420`; vacío usa el tamaño y la densidad de la pantalla principal | Vacío |
| Iniciar app (paquete) | Nombre del paquete que se abre al iniciar; añada `?` como prefijo para buscar por nombre de app (p. ej. `?firefox`) | Vacío |
| ID de pantalla | Id de la pantalla del dispositivo a espejar; vacío significa la pantalla principal (0). "Leer del dispositivo" lista los ids de un dispositivo conectado | Vacío |

---

## Grabación

### Grabación básica

1. Haga clic en el botón de grabación de la tarjeta del dispositivo mientras duplica
2. Haga clic nuevamente para detener la grabación
3. Los videos se guardan en la carpeta Descargas salvo que se configure una Ruta de Guardado

El botón de grabación solo afecta a la sesión actual; no cambia el ajuste "Grabar Automáticamente".

### Configuración de grabación

En "Pantalla" → "Grabación":

| Opción | Descripción | Predeterminado |
|--------|-------------|----------------|
| Grabar Automáticamente | Inicia la grabación automáticamente al conectar | Desactivado |
| Formato de grabación | MKV (resistente a fallos, predeterminado) o MP4 (máxima compatibilidad). MKV sigue siendo reproducible si scrcpy se cierra forzosamente; MP4 puede quedar sin índice | MKV |
| Orientación de grabación | Rota el vídeo grabado en sentido horario: 0° / 90° / 180° / 270°. 0 mantiene la orientación del dispositivo | 0° |
| Sin ventana al grabar | Graba sin abrir una ventana. Solo se aplica al grabar; se ignora en la duplicación normal | Desactivado |
| Grabar Audio | Graba el audio junto con el vídeo (mantiene el flujo de audio activo) | Desactivado |
| Ruta de Guardado | Ubicación personalizada; haga clic en Examinar para elegir una carpeta. Vacío = carpeta Descargas | Vacío |
| Límite de Tiempo de Grabación | Límite de duración en segundos; vacío o 0 = sin límite | 0 |

### Formatos de grabación

- Contenedores: MKV (predeterminado) y MP4
- El códec de video y el códec de audio siguen la [Configuración de codificación](#configuración-de-codificación)
- Si la ruta de guardado termina en otra extensión de contenedor, el archivo se renombra para coincidir con el formato seleccionado
- Si una grabación se interrumpe, los archivos MKV siguen siendo reproducibles; para MP4, iScrcpy intenta reparar un archivo truncado al detener la grabación (se guarda como `*_fixed.mp4`)

---

## Configuración de ventana

Las opciones de ventana se reparten entre dos segmentos de la página Pantalla.

**Comportamiento de la Ventana** (Pantalla → Entrada y ventana)

| Opción | Descripción |
|--------|-------------|
| Siempre Encima | Mantener la ventana de duplicación encima |
| Pantalla Completa | Iniciar en modo pantalla completa |
| Mantener Despierto | Mantener la pantalla del dispositivo encendida durante la duplicación |
| Apagar pantalla al espejar | Apaga la pantalla del dispositivo en cuanto inicia la duplicación (la duplicación sigue en marcha) |
| Apagar pantalla al cerrar | Apaga la pantalla del dispositivo cuando scrcpy termina |

**Configuración de Ventana** (Pantalla → Pantalla y cámara)

| Opción | Descripción |
|--------|-------------|
| Modo sin Bordes | Ocultar la barra de título y los bordes de la ventana |
| Desactivar Protector de Pantalla | Evitar la suspensión y el protector de pantalla durante la duplicación |

---

## Duplicación de cámara

### Iniciar la duplicación de cámara

- Tarjeta del dispositivo → botón Cámara: abre (o cierra) una ventana de cámara independiente para ese dispositivo, usando la configuración de cámara de abajo. La ventana de cámara respeta la preferencia de audio
- Pantalla → Pantalla y cámara → Habilitar Espejo de Cámara: duplica la cámara en lugar de la pantalla al hacer clic en "Iniciar Duplicación"

### Configuración de cámara

En "Pantalla" → "Pantalla y cámara":

| Opción | Descripción | Predeterminado |
|--------|-------------|----------------|
| Dispositivo de destino | Dispositivo conectado que usa "Leer del dispositivo" | Primer dispositivo conectado |
| Habilitar Espejo de Cámara | Duplica la cámara en lugar de la pantalla | Desactivado |
| ID de cámara | Id de cámara informado por el dispositivo; vacío deja que scrcpy elija la primera cámara. "Leer del dispositivo" lista los ids del dispositivo de destino | Vacío |
| Resolución de Cámara | 640x480 (VGA), 1280x720 (720p), 1920x1080 (1080p), 2560x1440 (2K), 3840x2160 (4K) | 1920x1080 |
| Orientación de cámara | Automático (primera cámara), Frontal, Trasera o Externa | Automático |
| Fotogramas de Cámara | 15 / 24 / 30 / 60 / 90 / 120 fps | 30 |

---

## Configuración de codificación

Vaya a la pestaña "Codificación" para las opciones avanzadas:

### Códec de video

| Códec | Descripción |
|-------|-------------|
| H.264 (AVC) | Predeterminado, mejor compatibilidad |
| H.265 (HEVC) | Mayor compresión, requiere soporte del dispositivo |
| AV1 | Códec más reciente, requiere soporte del dispositivo |
| VP8 / VP9 | Requieren soporte del dispositivo |

### Codificador de video

"Predeterminado (Sistema)" deja que scrcpy elija el codificador. La lista de codificadores se lee del dispositivo conectado al abrir el desplegable; los codificadores hardware se marcan como recomendados. Sin un dispositivo conectado se muestra "No hay dispositivo conectado — Haz clic para reintentar".

### Códec de audio

| Códec | Descripción |
|-------|-------------|
| Opus | Predeterminado, recomendado |
| AAC | Mejor compatibilidad |
| RAW | Audio sin comprimir |

### Ignorar restricciones del codificador de video

Omite las comprobaciones de capacidad del codificador. Útil si scrcpy muestra a una resolución menor que la solicitada.

### Decodificación por hardware

Activada por defecto: el vídeo se decodifica con la GPU del equipo, lo que reduce el uso de CPU. Desactívela en la pestaña "Codificación" para forzar la decodificación por software si la imagen se ve mal o la GPU no es compatible.

### Modo de tasa de bits

Se muestra como no compatible: el scrcpy 5.x incluido no tiene opción CLI para CBR/VBR. El campo se conserva solo por compatibilidad y no afecta al inicio.

---

## Configuración del servidor

Vaya a la pestaña "Servidor":

### Scrcpy / ADB

Rutas de los ejecutables scrcpy y adb. Por defecto se usan los binarios incluidos; haga clic en Examinar para usar una versión personalizada. Debajo se muestran las versiones de scrcpy y adb.

### Modo de túnel

- **Túnel Inverso (predeterminado)**: Conectar mediante `adb reverse`
- **Túnel Directo**: Conectar mediante `adb forward`

### Limpieza automática

Cuando está habilitado, limpia automáticamente los procesos del servidor scrcpy al desconectar.

### Registro

- **Nivel de registro de scrcpy**: Detallado, Depuración, Información (predeterminado), Advertencia o Error. La salida de scrcpy se ve en la página de registros
- **Imprimir FPS**: registra la tasa de fotogramas actual en la salida de scrcpy

### Actualizaciones de software

- **Espejo de descarga**: Automático (directo, luego espejo), Solo conexión directa o Siempre vía gh-proxy.com. El modo automático intenta GitHub directamente y usa el espejo gh-proxy.com si falla; elija el espejo si GitHub no es accesible desde su red (p. ej. China continental)
- Para buscar actualizaciones, vaya a la página "Acerca de" y haga clic en "Buscar ahora". El diálogo muestra las versiones actual y más reciente y las notas de la versión; el botón de descarga muestra el progreso y se muestra un aviso cuando el instalador se obtuvo a través del espejo gh-proxy.com. Tras la descarga, haga clic en "Instalar ahora" o "Después"

---

## Preguntas frecuentes

### P: ¿El dispositivo no responde?

1. Verifique si el cable USB soporta transferencia de datos
2. Confirme que la depuración USB esté habilitada en el dispositivo
3. Intente reconectar el cable USB
4. Verifique si los controladores ADB correctos están instalados

### P: ¿La duplicación está lenta?

1. Reduzca la resolución máxima
2. Disminuya la tasa de bits de video
3. Reduzca el límite de fotogramas
4. Intente usar red WiFi de 5GHz

### P: ¿No hay sonido?

1. Verifique que "Habilitar Audio" esté activado en "Pantalla" → "Vídeo y audio"
2. Con la fuente Reproducción, active "Seguir reproduciendo en el dispositivo" si quiere que el teléfono siga sonando
3. Revise el volumen de la computadora y que la tarjeta del dispositivo no esté silenciada
4. Algunos dispositivos pueden no soportar la transmisión de audio (la fuente Salida requiere Android 11+)

### P: ¿Archivo de grabación corrupto?

1. Use el botón de grabación para finalizar normalmente
2. Prefiera MKV (predeterminado): sobrevive a un cierre forzado
3. Evite desconectar forzosamente durante la grabación
4. iScrcpy intentará reparar automáticamente un archivo MP4 truncado

### P: ¿El teclado UHID / AOA no escribe?

1. UHID y AOA simulan un teclado físico: configure primero la distribución de teclado en el dispositivo
2. AOA solo funciona por USB y no se puede seleccionar en Windows
3. En caso contrario, use el modo SDK predeterminado

### P: ¿Falla la búsqueda de actualizaciones?

En "Servidor" → "Actualizaciones de software", establezca "Espejo de descarga" en "Siempre vía gh-proxy.com" y vuelva a hacer clic en "Buscar ahora" en la página "Acerca de".

### P: ¿Cómo salir de pantalla completa?

Presione el atajo `MOD+f`, o reinicie la duplicación sin la opción de pantalla completa.

---

## Atajos de teclado

`MOD` es la tecla modificadora de los atajos: Alt izquierdo o Super izquierdo por defecto; puede cambiarla en "Pantalla" → "Entrada y ventana" → "Modificador de atajos".

| Atajo | Función |
|-------|---------|
| `MOD+f` | Alternar pantalla completa |
| `MOD+Izquierda/Derecha` | Rotar la pantalla a la izquierda / derecha |
| `MOD+g` | Redimensionar la ventana a 1:1 (píxel perfecto) |
| `MOD+w` | Eliminar los bordes negros |
| `MOD+r` | Rotar la pantalla del dispositivo |
| `MOD+o` / `MOD+Shift+o` | Apagar la pantalla del dispositivo (mantener duplicación) / encenderla |
| `MOD+h` / `MOD+b` / `MOD+p` | HOME / ATRÁS / ENCENDIDO |
| `MOD+Arriba/Abajo` | Subir / bajar el volumen |
| `MOD+i` | Activar / desactivar el contador de FPS |
| `Ctrl+Clic+Arrastrar` | Zoom con pellizco / rotar |
| Clic derecho / clic central | ATRÁS (enciende la pantalla si está apagada) / HOME |
| Arrastrar un APK a la ventana | Instalar el APK |

---

## Soporte

- GitHub: [https://github.com/JochenYang/iScrcpy](https://github.com/JochenYang/iScrcpy)
- Informes de problemas: Envíe mediante GitHub Issues

---

## Licencia

Apache License 2.0
