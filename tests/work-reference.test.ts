import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import {
  createWorkReference,
  parseSnapshot,
  referenceBrand,
} from "../src/modules/letters/templates";
import { encryptField } from "../src/core/crypto/field-encrypt";
import { renderLetterPdf } from "../src/modules/letters/pdf";
import { workReferenceAccess } from "../src/modules/letters/queries";

process.env.AUTH_SECRET ??= randomBytes(36).toString("base64");
process.env.CRON_SECRET ??= randomBytes(36).toString("base64");
process.env.FIELD_ENCRYPTION_KEY ??= randomBytes(32).toString("base64");
process.env.FIELD_HMAC_KEY ??= randomBytes(32).toString("base64");
const base = {
  fullName: "Karyawan Contoh",
  employeeCode: "DUMMY-001",
  company: "CV Jojo Natura Sentosa",
  position: "Staff Outlet",
  location: "Outlet Contoh",
  issuedDate: "2026-11-30",
  startDate: "2025-01-01",
  endDate: "2026-11-20",
  signatory: "Penandatangan Contoh",
  signatoryPosition: "HRD",
};
for (const brand of ["ANA", "JOJO"] as const) {
  test(`${brand}: reference keeps encrypted identity, uses the supplied title, and regenerates the same PDF`, async () => {
    const nik = "0000000000000001";
    const snapshot = createWorkReference({
      ...base,
      letterhead: brand,
      nikEncrypted: encryptField(nik),
    });
    const metadata = JSON.stringify({ snapshot });
    assert.equal(metadata.includes(nik), false);
    const restored = parseSnapshot(metadata)!;
    assert.equal(restored.version, 2);
    assert.equal(
      restored.title,
      brand === "JOJO" ? "Surat Pengalaman Kerja" : "Surat Keterangan Kerja",
    );
    const pdf = await renderLetterPdf(restored, "0001/SK/CV1/HRD/2026");
    assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
    assert.deepEqual(
      pdf,
      await renderLetterPdf(restored, "0001/SK/CV1/HRD/2026"),
    );
  });
}
test("references cannot select another brand's letterhead or expose identity through finance-only access", () => {
  assert.equal(referenceBrand("ana"), "ANA");
  assert.equal(referenceBrand("JOJO"), "JOJO");
  assert.equal(referenceBrand("JLY"), null);
  assert.equal(referenceBrand("GUULAK"), null);
  assert.notEqual(workReferenceAccess(["letter.view", "finance.view"]), "");
  assert.equal(
    workReferenceAccess(["letter.view", "employee.view_sensitive"]),
    "",
  );
});
