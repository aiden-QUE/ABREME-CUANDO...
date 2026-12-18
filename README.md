# Universo para Dany

Página privada de estrellas de papel: GitHub Pages + Supabase.

## 1. Crear el repositorio de GitHub

1. En GitHub, crea un repositorio nuevo llamado `universo-para-dany`.
2. Puedes marcarlo como **Public** para usar GitHub Pages gratis.
3. Sube `index.html`, `styles.css`, `app.js`, `config.example.js` y `supabase.sql`.
4. No subas `config.js` a un repositorio público si contiene datos que no quieras compartir. La URL y la clave anon/publicable no son claves de administrador, pero conviene conocer que el sitio será público.

## 2. Crear Supabase

1. Crea un proyecto en Supabase.
2. En **SQL Editor**, abre `supabase.sql`, pega todo el contenido y ejecútalo.
3. En **Project Settings > API**, copia Project URL y la publishable key (o anon key).
4. En el repositorio, crea `config.js` copiando `config.example.js` y pega esos dos valores.
5. En **Authentication > URL Configuration**, añade la URL de GitHub Pages a Site URL y Redirect URLs.
6. Para una prueba sencilla, puedes desactivar temporalmente la confirmación por correo en Authentication > Providers > Email. Para uso real, es preferible mantenerla activada y verificar el correo.

## 3. Crear tu cuenta administradora

1. Publica la página y crea primero tu cuenta con tu correo.
2. En Supabase > Authentication > Users, copia el UUID de tu usuario.
3. En SQL Editor ejecuta:
   `update public.profiles set role = 'admin' where id = 'TU-UUID-AQUI';`
4. Cierra sesión y vuelve a entrar. Aparecerá el botón del panel de administración.
5. Dany podrá registrarse después con su propio correo y contraseña.

**No compartas la contraseña de tu cuenta ni la service_role key.** La página nunca necesita la service_role key.

## 4. Activar GitHub Pages

En GitHub: **Settings > Pages > Build and deployment > Deploy from a branch**.
Elige `main` y `/ (root)`, guarda y espera a que aparezca el enlace publicado.

## 5. Estado de esta primera versión

- Registro e inicio de sesión con Supabase Auth.
- Categorías de sentimientos.
- Frasco ilustrado provisional.
- Abrir una estrella disponible y guardar el historial.
- Panel administrador para agregar, editar y archivar estrellas.
- Actividades restringidas a la categoría `extranar`.
- Validación de máximo dos mensajes iguales.

## Importante sobre las imágenes

El frasco de esta primera versión es una ilustración CSS provisional. Para cumplir el diseño acordado, sustituiremos las estrellas decorativas por imágenes realistas de estrellas origami de papel y añadiremos las imágenes de cada color en `assets/`. No se han incluido fotografías de terceros.

## Nota de privacidad

GitHub Pages publica el frontend de forma pública. La seguridad de los datos depende de las políticas RLS incluidas en Supabase. Revisa y prueba permisos antes de compartir el enlace. No guardes información sensible en los mensajes.
