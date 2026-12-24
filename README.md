# GetAWish
Get A Wish responsive web app created by Atalama (Matías Leal Tapia)

## Probar GetAWish

Con Node 22.14 y npm, ejecutar `npm ci` y `npm run dev`. Sin variables de Supabase, el desarrollo local usa datos de ejemplo del navegador. La demo permite actuar como ambas personas. Para generar un HTML autónomo ejecutar `npm run demo` y abrir demo.html en Chrome. No subir ese archivo como aplicación pública.

`npm test` ejecuta pruebas de la migración en PGlite con Auth simulado, compila y prueba la demo en Chrome a 375 px. Requiere Chrome instalado y una configuración de prueba sin credenciales de producción.


## Acceso privado

Aplicar las migraciones de supabase/migrations en orden. La tabla privada admite una sola cuponera. Para acceso por PIN se necesita una cuenta de administrador en Auth y una fila en wish_private.book con creator igual a su UUID y recipient nulo. El archivo personal.sql contiene ejemplos para dos cuentas, sustituir el segundo UUID entre comillas por NULL para usar solo PIN.

En producción configurar las variables de .env.example en Vercel. Entra por /admin o desde Administrar en el encabezado. La sesión del administrador abre Gestionar directamente. Vista previa simula los canjes en memoria y descarta los cambios al volver. En Gestionar → Cambiar PIN, introducir seis dígitos y confirmar. Compartir el código por separado del QR. El último ingreso de invitado reemplaza la sesión anterior. La sesión de invitada dura hasta una hora y se reinicia al cargar de nuevo el enlace. La administración conserva la sesión de Supabase. En Gestionar → WhatsApp se configura un número internacional y botones globales o por regalo. Los mensajes admiten {fecha} y {regalo}. El envío se confirma en WhatsApp. El quinto error consecutivo bloquea el ingreso por 15 minutos. Cambiar el código revoca la sesión y reinicia el límite. La demo local omite la autenticación.

Las fechas usan America/Santiago. El álbum admite notas compartidas. No guardar credenciales ni información privada en el repositorio.

## Categorías y cartas

En Gestionar → Categorías puedes cambiar el orden, nombre, icono, color y visibilidad. Solo se eliminan categorías vacías, contando también los tickets ocultos. Cada ticket hereda el diseño de su categoría salvo que se personalice por separado.

Cartas → Escribir carta → Revisar carta → Enviar carta publica en el buzón privado. Las fotos se comprimen en el navegador a JPEG antes de enviar y se descargan al abrir una carta con sesión válida. Los mensajes se muestran al actualizar el buzón. La vista previa es de lectura para cartas. No hay notificaciones externas.
