import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const CONTRACT_PAGES = ["index.html", "AB073XT.html"];

const ENTITIES = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
};

function decodeEntities(value) {
  return value.replace(/&(?:amp|lt|gt|quot|#39);/g, (entity) => ENTITIES[entity]);
}

function parseAttributes(tag) {
  const attrs = {};
  for (const match of tag.matchAll(/([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*"([^"]*)"/g)) {
    attrs[match[1]] = decodeEntities(match[2]);
  }
  return attrs;
}

function requiredMatch(html, regex, label) {
  const match = html.match(regex);
  if (!match) {
    throw new Error(`Could not find ${label}`);
  }
  return match;
}

function inputValue(html, name) {
  const inputs = html.match(/<input\b[^>]*>/gi) ?? [];
  const matches = inputs.filter((tag) => parseAttributes(tag).name === name);
  if (matches.length !== 1) {
    throw new Error(`Expected exactly one input named "${name}", found ${matches.length}`);
  }
  const { value } = parseAttributes(matches[0]);
  if (value === undefined) {
    throw new Error(`Input "${name}" has no value attribute`);
  }
  return value;
}

function integer(value, label) {
  if (!/^\d+$/.test(value.trim())) {
    throw new Error(`${label} is not an integer: "${value}"`);
  }
  return Number(value);
}

export function extractContract(html, { sourcePage }) {
  const contractNumber = requiredMatch(
    html,
    /<h1>\s*Contrato\s+#([^<\s]+)\s*<\/h1>/i,
    "contract heading",
  )[1];

  const contractTypeSelect = requiredMatch(
    html,
    /<select\b[^>]*name="contract_type"[^>]*>[\s\S]*?<\/select>/i,
    "contract_type select",
  )[0];
  const contractTypeOption = requiredMatch(
    contractTypeSelect,
    /<option\b[^>]*value="(\d+)"[^>]*>([^<]+)<\/option>/i,
    "contract_type option",
  );

  const costText = requiredMatch(
    html,
    /<li id="costt">\s*COSTO:\s*€\s*([\d.]+)\s*<\/li>/i,
    "contract cost",
  )[1];
  if (!/^\d+(?:\.\d+)?$/.test(costText)) {
    throw new Error(`Contract cost is not a number: "${costText}"`);
  }

  const pdfAnchor = requiredMatch(
    html,
    /<a\b[^>]*href="(assets\/pdf\/[^"]+\.pdf)"[^>]*>/i,
    "contract PDF link",
  )[0];
  const pdfAttrs = parseAttributes(pdfAnchor);
  if (!pdfAttrs.download) {
    throw new Error("Contract PDF link has no download attribute");
  }
  const downloadName = pdfAttrs.download;
  const downloadPrefix = `${contractNumber} `;
  const downloadSuffix = " Venezolana_Seguros.pdf";
  if (!downloadName.startsWith(downloadPrefix) || !downloadName.endsWith(downloadSuffix)) {
    throw new Error(`Unexpected PDF download name: "${downloadName}"`);
  }
  const holderName = downloadName
    .slice(downloadPrefix.length, downloadName.length - downloadSuffix.length)
    .trim();
  if (!holderName) {
    throw new Error(`Could not derive holder name from "${downloadName}"`);
  }

  return {
    contract_number: contractNumber,
    contract_type: integer(contractTypeOption[1], "contract_type"),
    plan_name: decodeEntities(contractTypeOption[2]).trim(),
    cost: Number(costText),
    currency: "EUR",
    vehicle_type: inputValue(html, "vehicle_type"),
    vehicle_color: inputValue(html, "vehicle_color"),
    vehicle_seats: integer(inputValue(html, "vehicleSits"), "vehicleSits"),
    vehicle_bodywork_serial: inputValue(html, "vehicle_bodywork_serial"),
    vehicle_class: inputValue(html, "vehicleClass"),
    vehicle_motor_serial: inputValue(html, "vehicle_motor_serial"),
    vehicle_plate: inputValue(html, "vehicle_number"),
    vehicle_brand: inputValue(html, "vehicle_brand"),
    vehicle_model: inputValue(html, "vehicle_model"),
    vehicle_year: integer(inputValue(html, "vehicle_year"), "vehicle_year"),
    holder_name: holderName,
    pdf_path: pdfAttrs.href,
    pdf_download_name: downloadName,
    environment: "qa",
    source_page: sourcePage,
  };
}

export async function extractAllContracts(root = ROOT) {
  return Promise.all(
    CONTRACT_PAGES.map(async (sourcePage) => {
      const html = await readFile(path.join(root, sourcePage), "utf8");
      return extractContract(html, { sourcePage });
    }),
  );
}
