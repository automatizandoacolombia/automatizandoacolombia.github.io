# GUÍA DE USO, PROPIEDAD Y CUIDADOS — DARK STAR BRUTAL

¡Felicitaciones, DARK STAR BRUTAL, por tu nuevo Catálogo Web! Este documento explica de forma clara qué es tuyo, cómo actualizar tus productos sin dañar el diseño y qué cuidados básicos debes tener.

## 1. ¿Qué es tuyo y cómo funciona el hosting (Netlify)?
- Propiedad total: Los archivos de esta carpeta (diseño, código, imágenes y datos) son 100% tuyos. No pagas mensualidades obligatorias ni comisiones por venta.
- ¿La web se borra a los 2 años? No. Tu catálogo está alojado en una plataforma de sitios estáticos gratuitos (Netlify / Cloudflare Pages) a tu nombre. Mientras mantengas acceso a tu cuenta y no borres el proyecto, la página sigue en línea de forma indefinida.
- Recomendación profesional: El enlace gratuito funciona perfecto para arrancar, pero te recomendamos adquirir tu dominio propio (.com o .co, aprox. $50.000–$80.000 COP al año en Namecheap o GoDaddy) para reforzar tu marca.

## 2. Qué SÍ puedes tocar y qué NO debes tocar
SÍ puedes editar:
- Tu hoja de Google Sheets (si quedó conectada): Cambia precios, nombres, tallas o escribe NO / AGOTADO en la columna disponible.
- data/products.json (si actualizas manual): Solo nombres, precios (números enteros sin puntos ni $, ej. 150000), tallas y rutas de fotos.
- data/config.json: Número de WhatsApp (siempre con 57 adelante), enlaces de Instagram/TikTok y textos de portada.
- Carpeta img/productos/: Aquí van las fotos de tus prendas o tenis.

NO debes tocar ni borrar:
- index.html, css/styles.css y js/app.js. Modificar o borrar estos archivos puede dañar el diseño o el carrito de WhatsApp.
- Nunca borres los encabezados (la primera fila) de tu Google Sheet.

## 3. Cómo actualizar tu catálogo en Netlify (si subes fotos nuevas)
1. Guarda una copia de respaldo de tu carpeta completa en tu computador o Google Drive antes de hacer cambios.
2. Agrega las fotos nuevas dentro de img/productos/ (recomendado: formato .webp o .jpg liviano, máximo 800px de ancho para que cargue rápido en 4G).
3. Entra a tu cuenta de Netlify -> abre tu sitio -> pestaña Deploys -> arrastra la carpeta completa del catálogo en el recuadro de carga (Drag and drop). En 10 segundos queda en línea.

## 4. Riesgos básicos y seguridad
- Editar archivos a mano: Si olvidas una coma o una comilla en products.json o config.json, el catálogo puede dejar de mostrar los productos (en ese caso, la página mostrará un botón de emergencia directo a tu WhatsApp). Si ocurre, simplemente sube tu copia de respaldo.
- Cero contraseñas en el código: Esta es una web estática (no maneja tarjetas ni bases de datos), por lo que es muy segura. Nunca escribas contraseñas, correos privados ni datos bancarios sensibles dentro de los archivos del catálogo.
- Soporte adicional: Si prefieres no editar nada manualmente o necesitas cargar lotes grandes de inventario, puedes solicitar una actualización puntual o mantenimiento mensual cuando lo necesites.
