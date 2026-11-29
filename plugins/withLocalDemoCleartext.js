/**
 * Config plugin SOLO para APP_ENV=development (demo local con BFF en la laptop).
 *
 * Android bloquea el tráfico http:// en compilaciones release. Para que un APK de demo
 * llegue a los BFF locales, se agrega un network_security_config que permite http
 * ÚNICAMENTE hacia el host de desarrollo (emulador 10.0.2.2 / localhost). Todo otro
 * destino sigue exigiendo HTTPS y solo se confía en las CA del sistema (no en CA
 * instaladas por el usuario). En qa/production este plugin NO se registra
 * (ver app.config.ts) y Android aplica su política por defecto: sin cleartext.
 */
const fs = require('node:fs');
const path = require('node:path');
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

const DEFAULT_HOSTS = ['10.0.2.2', 'localhost', '127.0.0.1'];
const HOST = /^[a-z0-9.-]+$/i;

function buildXml(hosts) {
  const domains = hosts.map((h) => `    <domain includeSubdomains="false">${h}</domain>`).join('\n');
  return `<?xml version="1.0" encoding="utf-8"?>
<!-- GENERADO por plugins/withLocalDemoCleartext.js (solo APP_ENV=development). -->
<network-security-config>
  <base-config cleartextTrafficPermitted="false">
    <trust-anchors>
      <certificates src="system" />
    </trust-anchors>
  </base-config>
  <domain-config cleartextTrafficPermitted="true">
${domains}
  </domain-config>
</network-security-config>
`;
}

module.exports = function withLocalDemoCleartext(config, { hosts = DEFAULT_HOSTS } = {}) {
  const invalid = hosts.filter((h) => !HOST.test(h));
  if (invalid.length) throw new Error(`withLocalDemoCleartext: hosts inválidos: ${invalid.join(', ')}`);

  config = withDangerousMod(config, [
    'android',
    async (cfg) => {
      const dir = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res', 'xml');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'network_security_config.xml'), buildXml(hosts));
      return cfg;
    },
  ]);

  return withAndroidManifest(config, (cfg) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(cfg.modResults);
    app.$['android:networkSecurityConfig'] = '@xml/network_security_config';
    // La política la define el XML; se elimina la bandera global si otra pieza la agregó.
    delete app.$['android:usesCleartextTraffic'];
    return cfg;
  });
};
