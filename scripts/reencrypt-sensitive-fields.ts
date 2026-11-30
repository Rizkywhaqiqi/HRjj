import "dotenv/config";
import { parseSnapshot } from "@/modules/letters/templates";
import { closePool, queryRows, withTransaction } from "@/core/db";
import { needsReencryption, reencryptField } from "@/core/crypto/field-encrypt";
import type { RowDataPacket } from "mysql2/promise";

interface SensitiveRow extends RowDataPacket {
  id: number;
  nik_encrypted: string;
  npwp_encrypted: string | null;
  bank_account_encrypted: string | null;
}

async function main(): Promise<void> {
  const rows = await queryRows<SensitiveRow>(
    "SELECT id, nik_encrypted, npwp_encrypted, bank_account_encrypted FROM employees ORDER BY id",
  );
  const candidates = rows.filter((row) =>
    [row.nik_encrypted, row.npwp_encrypted, row.bank_account_encrypted].some(
      (value) => value !== null && needsReencryption(value),
    ),
  );
  const letters = await queryRows<RowDataPacket>(
    "SELECT id,metadata FROM letters WHERE JSON_UNQUOTE(JSON_EXTRACT(metadata, '$.snapshot.version'))='2' ORDER BY id",
  );
  const references = letters.flatMap((row) => {
    const snapshot = parseSnapshot(row.metadata);
    return snapshot?.version === 2 && needsReencryption(snapshot.nikEncrypted)
      ? [{ id: row.id, nik: snapshot.nikEncrypted }]
      : [];
  });
  if (process.argv.includes("--dry-run")) {
    console.log(
      `Letter identities requiring re-encryption: ${references.length}`,
    );
    console.log(
      `Sensitive fields requiring re-encryption: ${candidates.length}`,
    );
    return;
  }
  const updated = await withTransaction(async (connection) => {
    let count = 0;
    for (const row of candidates) {
      const nik = needsReencryption(row.nik_encrypted)
        ? reencryptField(row.nik_encrypted)
        : row.nik_encrypted;
      const npwp =
        row.npwp_encrypted && needsReencryption(row.npwp_encrypted)
          ? reencryptField(row.npwp_encrypted)
          : row.npwp_encrypted;
      const bank =
        row.bank_account_encrypted &&
        needsReencryption(row.bank_account_encrypted)
          ? reencryptField(row.bank_account_encrypted)
          : row.bank_account_encrypted;
      await connection.execute(
        "UPDATE employees SET nik_encrypted=?, npwp_encrypted=?, bank_account_encrypted=? WHERE id=?",
        [nik, npwp, bank, row.id],
      );
      count += 1;
    }
    for (const reference of references) {
      await connection.execute(
        "UPDATE letters SET metadata=JSON_SET(metadata, '$.snapshot.nikEncrypted', ?) WHERE id=? AND JSON_UNQUOTE(JSON_EXTRACT(metadata, '$.snapshot.nikEncrypted'))=?",
        [reencryptField(reference.nik), reference.id, reference.nik],
      );
    }
    return count;
  });
  console.log(
    `Sensitive fields re-encrypted for ${updated} employee record(s).`,
  );
}

main()
  .catch((error) => {
    console.error(
      error instanceof Error ? error.message : "Re-encryption failed.",
    );
    process.exitCode = 1;
  })
  .finally(() => closePool());
