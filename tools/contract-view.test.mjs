import test from "node:test";
import assert from "node:assert/strict";
import { extractAllContracts } from "./contracts-source.mjs";
import { contractIdFromLocation, contractView } from "../js/contract-view.js";

test("resolves the contract id from the /contracts/ver route and from ?id=", () => {
  assert.equal(contractIdFromLocation("/contracts/ver/AB073XT", ""), "AB073XT");
  assert.equal(contractIdFromLocation("/contracts/ver/62505/", ""), "62505");
  assert.equal(contractIdFromLocation("/contract.html", "?id=AB073XT"), "AB073XT");
  assert.equal(contractIdFromLocation("/contract.html", "?id=62505"), "62505");
  assert.equal(contractIdFromLocation("/contract.html", ""), null);
  assert.equal(contractIdFromLocation("/", ""), null);
});

test("builds the view for the 39 euro AB073XT contract from Firestore fields", async () => {
  const contracts = await extractAllContracts();
  const contract = contracts.find((item) => item.contract_number === "AB073XT");

  assert.deepEqual(contractView(contract), {
    title: "Contrato #AB073XT",
    contractType: "39",
    planName: "Particulares mas de 800kg",
    costLabel: "COSTO: € 39.00",
    benefitsTitle: "Particulares mas de 800kg $39",
    pdfPath: "assets/pdf/contrato-AB073XT.pdf",
    pdfDownloadName: "AB073XT EDGAR JESUS COVA MANEIRO Venezolana_Seguros.pdf",
    inputs: {
      vehicle_type: "Sport/Wagon",
      vehicle_color: "BLANCO",
      vehicleSits: "5",
      vehicle_bodywork_serial: "9FH11VJ95Y9002113",
      vehicleClass: "Rustico",
      vehicle_motor_serial: "9FH11VJ95Y9002113",
      vehicle_number: "AB073XT",
      vehicle_brand: "TOYOTA",
      vehicle_model: "PRADO",
      vehicle_year: "2000",
    },
  });
});

test("builds the view for the 33 euro 62505 contract from Firestore fields", async () => {
  const contracts = await extractAllContracts();
  const contract = contracts.find((item) => item.contract_number === "62505");
  const view = contractView(contract);

  assert.equal(view.title, "Contrato #62505");
  assert.equal(view.contractType, "34");
  assert.equal(view.planName, "Particulares hasta 800kg");
  assert.equal(view.costLabel, "COSTO: € 33.00");
  assert.equal(view.benefitsTitle, "Particulares hasta 800kg $33");
  assert.equal(view.pdfPath, "assets/pdf/contrato-62505.pdf");
  assert.equal(view.inputs.vehicle_number, "RAP86X");
});
