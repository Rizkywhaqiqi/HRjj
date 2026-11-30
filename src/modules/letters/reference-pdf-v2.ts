import { decryptField } from "@/core/crypto/field-encrypt";
import { letterDate, type WorkReferenceSnapshot } from "./templates";
import { REFERENCE_LOGOS_V2 } from "./reference-assets-v2";

/** Frozen layout for the ANA/JOJO examples supplied on 30 November 2026. */
export function renderWorkReferenceV2(
  doc: PDFKit.PDFDocument,
  s: WorkReferenceSnapshot,
  number: string,
): void {
  const left = 60;
  const width = doc.page.width - left * 2;
  doc.font("Times-Roman");
  const logo = Buffer.from(REFERENCE_LOGOS_V2[s.letterhead], "base64");
  doc.image(logo, s.letterhead === "ANA" ? 274 : 255, 42, {
    fit: s.letterhead === "ANA" ? [48, 48] : [86, 48],
    align: "center",
    valign: "center",
  });
  doc
    .font("Times-Bold")
    .fontSize(20)
    .text(`${s.letterhead} MANAGEMENT`, left, 98, { width, align: "center" });
  doc
    .font("Times-Roman")
    .fontSize(10.5)
    .text("Jl. Meranti, No 60 A, Pontianak, Kalimantan Barat.", left, 123, {
      width,
      align: "center",
    });
  if (s.letterhead === "ANA")
    doc.text("Telp. 085880740521", left, 137, { width, align: "center" });
  doc
    .moveTo(left, 160)
    .lineTo(left + width, 160)
    .lineWidth(0.8)
    .stroke();
  doc.fontSize(11.5).text(`No: ${number}`, left, 180, { width });
  doc.text("Lampiran: -", left, doc.y + 4, { width });
  doc
    .font("Times-Bold")
    .fontSize(13)
    .text(s.title.toUpperCase(), left, doc.y + 26, {
      width,
      align: "center",
      underline: true,
    });
  doc
    .font("Times-Roman")
    .fontSize(11.5)
    .text("Saya yang bertanda tangan di bawah ini:", left, doc.y + 22, {
      width,
    });
  function field(label: string, value: string) {
    const y = doc.y + 9;
    doc.text(label, left, y, { width: 85 });
    doc.text(":", left + 86, y, { width: 10 });
    doc.text(value, left + 99, y, { width: width - 99, lineGap: 2 });
  }
  field("Nama", s.signatory);
  field("Jabatan", s.signatoryPosition);
  field("Perusahaan", s.company);
  doc.text("Dengan surat ini menerangkan bahwa:", left, doc.y + 22, { width });
  field("Nama", s.employeeName);
  field("NIK", decryptField(s.nikEncrypted));
  field("Jabatan", s.position);
  for (const paragraph of s.paragraphs) {
    doc.text(paragraph, left, doc.y + 20, {
      width,
      align: "justify",
      lineGap: 3,
      indent: 24,
    });
  }
  // Reserve a complete signing block instead of splitting it across pages.
  if (doc.y + 126 > doc.page.height - doc.page.margins.bottom) doc.addPage();
  doc.text(`${s.city}, ${letterDate(s.date)}`, left, doc.y + 26, { width });
  doc.text(s.signatory, left, doc.y + 47, { width });
  doc.text(s.signatoryPosition, left, doc.y + 3, { width });
}
