# FARO México — Especificación de Seguridad Firestore (Fase 0)

## 1. Invariantes de Datos

1. **Aislamiento total por propietario**: Ningún documento bajo `/users/{userId}` ni sus subcolecciones (`checklistDrafts`, `documentAnalyses`) puede ser leído, listado, creado, modificado ni eliminado por un usuario distinto al propietario autenticado con correo verificado (`request.auth.uid == userId && request.auth.token.email_verified == true`).
2. **Master Gate en subcolecciones**: Toda escritura o lectura de `checklistDrafts` y `documentAnalyses` verifica que el documento padre `/users/{userId}` exista y pertenezca al mismo `userId`.
3. **Sin roles autoasignados ni privilegios ocultos**: La aplicación no utiliza colecciones públicas de perfiles ni campos `role`/`isAdmin` enviados por el cliente.
4. **Inmutabilidad y estado terminal**: `ownerId`, `folio` y `createdAt` son inmutables. En `checklistDrafts`, una vez que `status == 'archived'`, no se permiten actualizaciones posteriores (solo eliminación por el propietario).
5. **Integridad temporal**: `createdAt` y `updatedAt` deben coincidir estrictamente con `request.time` (serverTimestamp).
6. **Límites estrictos de tamaño y esquema**: Cada cadena y lista respeta exactamente los `maxLength` / `pattern` declarados en `firebase-blueprint.json` y se rechazan campos no declarados ("shadow fields").

## 2. Payloads Adversarios ("Dirty Dozen")

1. **Shadow Field Injection en perfil**: Crear `/users/uidA` con `{ uid, displayName, createdAt, updatedAt, isAdmin: true }`. -> Debe retornar `PERMISSION_DENIED`.
2. **Identity Spoofing en draft**: Usuario `uidA` crea `/users/uidA/checklistDrafts/d1` con `ownerId: "uidB"`. -> Debe retornar `PERMISSION_DENIED`.
3. **Cross-Tenant Read/List**: Usuario `uidB` intenta `get` o `list` en `/users/uidA/checklistDrafts`. -> Debe retornar `PERMISSION_DENIED`.
4. **Unverified Email Bypass**: Usuario con `email_verified: false` intenta crear un perfil o draft. -> Debe retornar `PERMISSION_DENIED`.
5. **Orphan Subcollection Write**: Crear `/users/uidA/checklistDrafts/d1` cuando `/users/uidA` no existe. -> Debe retornar `PERMISSION_DENIED`.
6. **ID Poisoning**: Usar un `draftId` de 200 caracteres o con caracteres especiales (`draft$bad`). -> Debe retornar `PERMISSION_DENIED`.
7. **Unbounded Array Attack**: Enviar `documentsReady` con 10 elementos (límite máximo = 6). -> Debe retornar `PERMISSION_DENIED`.
8. **Array Element Type Poisoning**: Enviar `documentsReady: [12345]`. -> Debe retornar `PERMISSION_DENIED`.
9. **Terminal State Bypass**: Actualizar un `checklistDraft` cuando el documento existente ya tiene `status: "archived"`. -> Debe retornar `PERMISSION_DENIED`.
10. **Immutable Field Mutation**: Intentar cambiar `folio` o `ownerId` o `createdAt` en un `update` de `checklistDraft`. -> Debe retornar `PERMISSION_DENIED`.
11. **Client Timestamp Forgery**: Enviar `createdAt` con fecha falsa del cliente distinta de `request.time`. -> Debe retornar `PERMISSION_DENIED`.
12. **Blanket Unauthenticated Access**: Solicitud sin sesión (`request.auth == null`) a `/users/uidA`, `/users/uidA/checklistDrafts` o `/test/connection`. -> Debe retornar `PERMISSION_DENIED`.
