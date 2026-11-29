# spa-banca-movil

App nativa (iOS/Android) de Banca Móvil — **React Native + Expo** (Continuous Native Generation, Expo Router, TypeScript estricto).

- 📐 Arquitectura de toda la solución (4 repos): [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- 🔐 Seguridad (MASVS, amenazas, controles): [`docs/SECURITY.md`](docs/SECURITY.md)

## Módulos

| Módulo | Ruta | Backend |
|---|---|---|
| Autenticación (login, OTP, biometría, logout) | `src/app/(auth)`, `src/features/auth` | mse-banca-movil |
| Posición consolidada y movimientos | `src/app/(app)/index.tsx`, `accounts/[id]` | mse-banca-movil |
| Transferencias (propias, terceros, interbancarias) | `src/app/(app)/transfers` | mse-banca-movil |
| Pago de tarjetas | `src/app/(app)/payments/card.tsx` | mse-banca-movil |
| Pago de servicios (**micro frontend en WebView**) | `src/features/service-payments` | spa-recaudos + mse-recaudos |

## Desarrollo

```bash
cp .env.example .env            # solo URLs públicas
npm ci
npx expo run:android            # development build (módulos nativos: pinning, jail-monkey, webview)
npm test                        # Jest
npm run lint && npm run typecheck
```

Usuario demo (BFF en memoria): documento `12345678`, clave `Demo#2026`, OTP `123456`.

> `ios/` y `android/` se generan con `npx expo prebuild`; no se editan a mano. La configuración nativa vive en `app.config.ts`.

## APK de demo local (Android)

Para probar un APK instalable contra los BFF corriendo en tu laptop (sin HTTPS):

```powershell
# 1) En la laptop: BFF y micro frontend (usar `npm run dev` en spa-recaudos: en modo
#    producción su cookie es Secure y no viaja por http)
#    mse-banca-movil → npm run start:dev  (:3000) · mse-recaudos → npm run start:dev (:3001)
#    spa-recaudos    → npm run dev -- -p 3002
# 2) Generar el APK (APP_ENV=development)
cd Spa-Banca-Movil
npm ci
npx expo prebuild --platform android --clean
cd android
.\gradlew assembleRelease      # → android\app\build\outputs\apk\release\app-release.apk
adb install -r app\build\outputs\apk\release\app-release.apk
```

- **Emulador:** la app usa `http://10.0.2.2:3000` / `:3002` (el `localhost` de la laptop).
- **Teléfono físico (misma red Wi‑Fi):** usa la IP de la laptop en las URLs y en la lista de hosts permitidos:
  ```powershell
  $env:EXPO_PUBLIC_API_URL="http://192.168.1.50:3000"
  $env:EXPO_PUBLIC_RECAUDOS_URL="http://192.168.1.50:3002"
  $env:DEMO_CLEARTEXT_HOSTS="192.168.1.50"
  npx expo prebuild --platform android --clean
  ```
  y en la laptop, antes de levantar los servicios:
  ```powershell
  # mse-recaudos: aceptar el origen del micro frontend servido en la IP de la laptop (anti-CSRF)
  $env:ALLOWED_ORIGINS="http://localhost:3002,http://10.0.2.2:3002,http://192.168.1.50:3002"
  # spa-recaudos (next dev): permitir los recursos de desarrollo pedidos desde esa IP
  $env:DEMO_CLEARTEXT_HOSTS="192.168.1.50"
  ```
  Con el emulador no hace falta: `10.0.2.2` ya está permitido por defecto en desarrollo.
- **Seguridad:** `plugins/withLocalDemoCleartext.js` permite `http` **solo** hacia esos hosts y **solo** con
  `APP_ENV=development`; todo lo demás exige HTTPS y únicamente CA del sistema. Con `APP_ENV=qa|production`
  el plugin no se aplica (sin tráfico en claro).
- El APK queda firmado con la clave de depuración: sirve para pruebas, no para publicar. Para tiendas se usa
  una clave de firma propia o EAS Build y se genera un AAB.

## Contrato del puente

`src/features/service-payments/bridge/protocol.ts` es idéntico al de `spa-recaudos`. Si cambia, actualizar ambos repos y `contracts/bridge-protocol.sha256`:

```bash
sha256sum src/features/service-payments/bridge/protocol.ts > contracts/bridge-protocol.sha256
```
