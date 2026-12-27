import { initializeApp, applicationDefault } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { extractAllContracts } from "./contracts-source.mjs";

const PROJECT_ID = "canal-lavenezolanadeseguros";
const COLLECTION = "contracts";

const args = process.argv.slice(2);
const apply = args.includes("--apply");
const dryRun = args.includes("--dry-run") || !apply;
const unknownArgs = args.filter((arg) => arg !== "--apply" && arg !== "--dry-run");
if (unknownArgs.length > 0 || (apply && args.includes("--dry-run"))) {
  console.error("Usage: node tools/migrate-contracts.mjs [--dry-run | --apply]");
  process.exit(2);
}

const contracts = await extractAllContracts();

if (dryRun) {
  console.log(
    JSON.stringify(
      {
        project_id: PROJECT_ID,
        collection: COLLECTION,
        contracts,
      },
      null,
      2,
    ),
  );
  console.error("Dry run: no writes. Re-run with --apply to upsert into Firestore.");
  process.exit(0);
}

const app = initializeApp({
  projectId: PROJECT_ID,
  credential: applicationDefault(),
});
const db = getFirestore(app);
const batch = db.batch();

for (const contract of contracts) {
  const ref = db.collection(COLLECTION).doc(contract.contract_number);
  batch.set(ref, {
    ...contract,
    migrated_at: FieldValue.serverTimestamp(),
  });
}

await batch.commit();
console.log(
  `Upserted ${contracts.length} contracts into ${PROJECT_ID}/${COLLECTION}: ${contracts
    .map((contract) => contract.contract_number)
    .join(", ")}`,
);
process.exit(0);
