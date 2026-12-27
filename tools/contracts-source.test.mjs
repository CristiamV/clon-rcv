import test from "node:test";
import assert from "node:assert/strict";
import { extractAllContracts } from "./contracts-source.mjs";

test("extracts contract 62505 from index.html", async () => {
  const contracts = await extractAllContracts();
  const contract = contracts.find((item) => item.contract_number === "62505");

  assert.deepEqual(contract, {
    contract_number: "62505",
    contract_type: 34,
    plan_name: "Particulares hasta 800kg",
    cost: 33,
    currency: "EUR",
    vehicle_type: "Sedan",
    vehicle_color: "VERDE",
    vehicle_seats: 5,
    vehicle_bodywork_serial: "9BD1351872050373",
    vehicle_class: "Automovil",
    vehicle_motor_serial: "L30286202",
    vehicle_plate: "RAP86X",
    vehicle_brand: "FIAT",
    vehicle_model: "IDEA ADVENTURE / IDEA",
    vehicle_year: 2007,
    holder_name: "CRISTIAM",
    pdf_path: "assets/pdf/contrato-62505.pdf",
    pdf_download_name: "62505 CRISTIAM Venezolana_Seguros.pdf",
    environment: "qa",
    source_page: "index.html",
  });
});

test("extracts contract AB073XT from AB073XT.html", async () => {
  const contracts = await extractAllContracts();
  const contract = contracts.find((item) => item.contract_number === "AB073XT");

  assert.deepEqual(contract, {
    contract_number: "AB073XT",
    contract_type: 39,
    plan_name: "Particulares mas de 800kg",
    cost: 39,
    currency: "EUR",
    vehicle_type: "Sport/Wagon",
    vehicle_color: "BLANCO",
    vehicle_seats: 5,
    vehicle_bodywork_serial: "9FH11VJ95Y9002113",
    vehicle_class: "Rustico",
    vehicle_motor_serial: "9FH11VJ95Y9002113",
    vehicle_plate: "AB073XT",
    vehicle_brand: "TOYOTA",
    vehicle_model: "PRADO",
    vehicle_year: 2000,
    holder_name: "EDGAR JESUS COVA MANEIRO",
    pdf_path: "assets/pdf/contrato-AB073XT.pdf",
    pdf_download_name: "AB073XT EDGAR JESUS COVA MANEIRO Venezolana_Seguros.pdf",
    environment: "qa",
    source_page: "AB073XT.html",
  });
});

test("migrate script dry-run reports both contracts without writing", async () => {
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const run = promisify(execFile);

  const { stdout } = await run(process.execPath, ["tools/migrate-contracts.mjs", "--dry-run"], {
    cwd: new URL("..", import.meta.url),
  });
  const report = JSON.parse(stdout);

  assert.equal(report.project_id, "canal-lavenezolanadeseguros");
  assert.equal(report.collection, "contracts");
  assert.deepEqual(
    report.contracts.map((contract) => contract.contract_number),
    ["62505", "AB073XT"],
  );
});
