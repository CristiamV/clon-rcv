# Clon estático — La Venezolana de Seguros

Copia de pantallas del portal de La Venezolana de Seguros, con páginas estáticas del clon y una página de contrato que lee su data de Firestore en el ambiente de QA:

- `index.html` — detalle del contrato **#62505** (póliza de automóvil individual, FIAT IDEA, placa RAP86X, plan 34, 33 €).
- `contract.html` — página de contrato que renderiza `contracts/{id}` desde Firestore; se sirve en `/contracts/ver/{id}` (y también como `contract.html?id={id}`).
- `login.html` — pantalla de ingreso.
- `AB073XT.html` — contrato de prueba **#AB073XT** (rústico Toyota Prado 2000, plan 39 «Particulares mas de 800kg», 39 €, tomando como referencia la póliza de 39 € de producción `contracts/ver/92870`). Tomador **CRISTIAM VASQUEZ** (CI-RIF `V21175861`), asegurado **EDGAR JESUS COVA MANEIRO** (CI-RIF `V11924923`). El serial de motor repite el de carrocería (`9FH11VJ95Y9002113`), que es el VIN — no es un número de motor real. Su PDF (`assets/pdf/contrato-AB073XT.pdf`) se deriva de `contrato-62505.pdf` con `tools/derive-policy-pdf.py` y sus QR apuntan a `/contracts/ver/AB073XT` en Firebase.

Se usa para pruebas y se publica en GitHub Pages y en Firebase Hosting (ambiente de QA, ver más abajo). Todos los assets (CSS, JS, tipografías de iconos e imágenes) se copiaron localmente, así que el clon **no depende del servidor de producción** para renderizar.

> ⚠️ **El PDF de este repo no es un documento válido.** Su QR de verificación fue reapuntado a un clon personal, mientras el texto impreso sigue afirmando que la verificación ocurre en el dominio oficial de la aseguradora. Un documento así es indistinguible de una póliza falsificada: no lo distribuyas, no lo presentes como comprobante y no lo saques del entorno de prueba.

## Correr localmente

```bash
python -m http.server 8000
# abrir http://localhost:8000/
```

Abrirlo con doble clic (`file://`) también funciona, pero conviene el servidor para que las rutas relativas se comporten igual que en Pages.

## Ambiente de QA en Firebase

El clon se publica también en el ambiente de QA de Firebase:

- **Proyecto**: `canal-lavenezolanadeseguros` (nombre «Clon RCV QA»), dedicado a este clon.
- **Hosting**: https://canal-lavenezolanadeseguros.web.app
- **Contratos en QA**:
  - https://canal-lavenezolanadeseguros.web.app/contracts/ver/62505
  - https://canal-lavenezolanadeseguros.web.app/contracts/ver/AB073XT
  - `contract.html?id={id}` funciona como fallback (también en local).
- **Firestore**: base `(default)` en `us-central1`, colección `contracts`.
- **Reglas**: `firestore.rules` permite sólo `get` público sobre `/contracts/{contractId}` (sin `list` ni escrituras de cliente); el resto queda denegado. La carga usa el Admin SDK, que ignora las reglas.
- **Web app**: `Clon RCV QA Web` (config pública embebida en `contract.html`); el SDK modular se carga desde el CDN de Firebase (`firebasejs/13.5.1`). Si el contrato no existe o falta el id, la página muestra «Contrato no disponible» y deshabilita la descarga.

### Contratos migrados

`contracts` contiene dos documentos con los valores tomados de las páginas del clon:

| ID | Origen | Plan | PDF | Titular |
| --- | --- | --- | --- | --- |
| `62505` | `index.html` | 34 — Particulares hasta 800kg (33 €) | `assets/pdf/contrato-62505.pdf` | CRISTIAM |
| `AB073XT` | `AB073XT.html` | 39 — Particulares mas de 800kg (39 €) | `assets/pdf/contrato-AB073XT.pdf` | CRISTIAM |

En `AB073XT`, el tomador es `CRISTIAM VASQUEZ` (`V21175861`) y el asegurado `EDGAR JESUS COVA MANEIRO` (`V11924923`); el nombre de descarga del PDF sigue al tomador (`AB073XT CRISTIAM Venezolana_Seguros.pdf`).

Campos de cada documento: `contract_number`, `contract_type` (34 o 39), `plan_name`, `cost` (33 o 39), `currency` (`EUR`), `vehicle_type`, `vehicle_color`, `vehicle_seats`, `vehicle_bodywork_serial`, `vehicle_class`, `vehicle_motor_serial`, `vehicle_plate`, `vehicle_brand`, `vehicle_model`, `vehicle_year`, `holder_name`, `pdf_path`, `pdf_download_name`, `environment` (`qa`), `source_page` y `migrated_at`.

### Migrar o recargar los contratos

```bash
npm install
npm test
# Muestra los documentos sin escribir nada:
npm run migrate:contracts
# Escribe o actualiza contracts/{id} en Firestore (idempotente):
npm run migrate:contracts:apply
```

`--apply` se autentica con Application Default Credentials (`gcloud auth application-default login`, o `GOOGLE_APPLICATION_CREDENTIALS` apuntando a una cuenta de servicio con permiso de escritura en Firestore). Los datos se extraen de `index.html` y `AB073XT.html` con `tools/contracts-source.mjs`; no se tipean a mano.

### Deploy

```bash
firebase deploy --only hosting,firestore:rules
```

`firebase.json` publica la raíz del repo e ignora `tools/`, `odd/`, documentación, configuración y dependencias. También reescribe `/contracts/ver/**` hacia `contract.html`.

> `/contracts/ver/{id}` lee el contrato desde Firestore; `index.html` y `AB073XT.html` siguen siendo copias estáticas de esos mismos datos (útiles para GitHub Pages) y hay que mantenerlas sincronizadas con los fixtures de `tools/contracts-source.mjs`. Los QR de ambos PDF apuntan a las rutas de Firebase. El sitio de QA es público, igual que el clon de Pages.

## Descargar el PDF

El botón **DESCARGAR CONTRATO** de `index.html`, `AB073XT.html` y `contract.html` descarga el Cuadro Póliza local:

| Archivo | Vigencia | Uso |
| --- | --- | --- |
| `assets/pdf/contrato-62505.pdf` | 16/10/2026 – 16/10/2027 | Descarga de `index.html` / `contract.html?id=62505` (plan 34, 33 €) |
| `assets/pdf/contrato-AB073XT.pdf` | 16/10/2026 – 16/10/2027 | Descarga de `AB073XT.html` / `contract.html?id=AB073XT` (plan 39, 39 €) |
| `assets/pdf/contrato-62505-old.pdf` | 16/10/2025 – 16/10/2026 | Versión anterior, sin enlace en la UI |

## QR de verificación

Cada PDF trae **dos** QR en la primera página (uno en el encabezado, otro en el carnet de RCV). Apuntan a:

```
assets/pdf/contrato-62505.pdf  ->  https://canal-lavenezolanadeseguros.web.app/contracts/ver/62505
assets/pdf/contrato-AB073XT.pdf ->  https://canal-lavenezolanadeseguros.web.app/contracts/ver/AB073XT
```

El original apuntaba a `https://canal.lavenezolanadeseguros.com/contracts/ver/<token>`. El QR es **vectorial** (paths PDF en un espacio local de 200×200), así que el script conserva las matrices de posicionamiento del original y reemplaza sólo los paths de los módulos: el símbolo cae exactamente sobre la huella anterior. Al crecer la URL, `contrato-62505.pdf` quedó en versión 7 (45×45, ECC H) y `contrato-AB073XT.pdf` en versión 8 (49×49, ECC H); conviene renderizar a 300 dpi para decodificar los dos.

Para cambiar la URL destino:

```bash
pip install -r tools/requirements.txt
python tools/retarget-qr.py assets/pdf/contrato-62505.pdf /tmp/out.pdf "https://canal-lavenezolanadeseguros.web.app/contracts/ver/62505"
```

Después verificar **siempre** que decodifiquen ambos QR antes de reemplazar el archivo:

```bash
python -c "
import pypdfium2 as pdfium, zxingcpp
d = pdfium.PdfDocument('/tmp/out.pdf')
for b in zxingcpp.read_barcodes(d[0].render(scale=300/72).to_pil()): print(b.text)
"
```

`contrato-AB073XT.pdf` se regenera en dos pasos: `python tools/derive-policy-pdf.py assets/pdf/contrato-62505.pdf /tmp/ab.pdf` (reeescribe identidad, vehículo y plan 39) y después `python tools/retarget-qr.py /tmp/ab.pdf /tmp/ab-qr.pdf "https://canal-lavenezolanadeseguros.web.app/contracts/ver/AB073XT"`.

> ⚠️ El texto impreso junto al QR sigue diciendo *"Documento válido únicamente si su verificación mediante código QR se realiza desde nuestro dominio oficial. canal.lavenezolanadeseguros.com"*. Con el QR apuntando al clon, esa frase ya no describe lo que hace el documento.

## Qué NO funciona (y es esperado)

Este clon es sólo front-end. Todas las rutas que necesitan servidor se dejaron inertes a propósito, para no golpear producción desde un entorno de prueba:

- **DESCARGAR CARNET** — deshabilitado: no existe un PDF de carnet suelto. El contenido del carnet (la tarjeta «Seguro de RCV») **sí** está incluido al pie de la primera página de `contrato-62505.pdf`, pero no como archivo aparte. Si querés el botón activo, recortá esa sección a su propio PDF y apuntá el `href` ahí.
- **Formularios** (`contracts/create`, `login`, `pictures/edit`, `pictures/save`) — neutralizados con `onsubmit="return false;"`. No envían nada.
- **Olvidaste tu contrasena?** — deshabilitado, requiere backend.
- **VOLVER** — apunta a `index.html`, porque no hay panel de administración en el clon.
- `markAsRead()` / `markAllAsRead()` — quedaron en el JS heredado, pero no los dispara ningún elemento de estas dos pantallas.

## Notas

- Los `<meta name="csrf-token">` y los `_token` de los formularios son los del HTML original. Son tokens de sesión ya vencidos e inservibles sin la cookie de sesión, pero conviene saber que están ahí.
- `instascan` se vendorizó desde jsDelivr porque el `rawgit.com` original ya no existe (devuelve 404). La página original tampoco lo cargaba.
- La única dependencia remota que queda es Google Fonts (Open Sans).
