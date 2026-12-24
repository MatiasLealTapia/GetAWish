# GetAWish
Get A Wish responsive web app created by Atalama (Matías Leal Tapia)

## Probar GetAWish

Con Node 22.14 y npm, ejecutar `npm ci` y `npm run dev`. Sin variables de Supabase, el desarrollo local usa datos de ejemplo del navegador. La demo permite actuar como ambas personas. Para generar un HTML autónomo ejecutar `npm run demo` y abrir demo.html en Chrome. No subir ese archivo como aplicación pública.

`npm test` ejecuta pruebas de la migración en PGlite con Auth simulado, compila y prueba la demo en Chrome a 375 px. Requiere Chrome instalado y una configuración de prueba sin credenciales de producción.

## Activar la cuponera privada

1. En un proyecto nuevo de Supabase ejecutar supabase/migrations/001_wish.sql una vez en SQL Editor.
2. Crear dos usuarios confirmados en Authentication con correos y contraseñas diferentes. Desactivar el registro público. Copiar sus UUID.
3. En SQL Editor pegar supabase/personal.sql y reemplazar los dos marcadores de UUID en el editor antes de ejecutarlo. Crea una cuponera con seis ejemplos. Los cambios locales de demo no se transfieren.
4. Configurar las dos variables de .env.example en .env.local para probar y en el proyecto Vercel para producción. Usar solo la clave publicable. La clave de servicio nunca debe ir al frontend.
5. Desplegar como Vite con npm run build y directorio dist. Verificar con ambas cuentas en navegadores separados. En Gestionar personalizar la dedicatoria, probar un ticket de prueba y desactivarlo. Los cambios del otro usuario aparecen al actualizar con la flecha circular.
6. Desde el dominio definitivo abrir Gestionar → QR e imprimir. Probar primero con la cámara del teléfono. Comunicar el acceso de la cuenta destinataria por separado.

La versión inicial usa una sola cuponera para dos cuentas. Las fechas siguen America/Santiago. Los recuerdos son notas compartidas editables por ambos. La demo guarda en localStorage. La versión alojada requiere Supabase y valida los permisos en la función wish.
