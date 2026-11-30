// Reviewed REKAPAN CV, 2026-11-30. Suwignyo brand confirmed by the user.
// Match complete outlet names only, allowing spelling-only spacing/punctuation variants.
export const OUTLET_CATALOG = [
  {
    "name": "JOJO CITRA GARDEN ANEKA",
    "brandCode": "JOJO",
    "companyName": "CV Jojo Natura Sentosa"
  },
  {
    "name": "JOJO DAILY BAR SINGKAWANG",
    "brandCode": "JOJO",
    "companyName": "CV Jojo Natura Sentosa"
  },
  {
    "name": "JOJO GAIA MALL",
    "brandCode": "JOJO",
    "companyName": "CV Jojo Natura Sentosa"
  },
  {
    "name": "JOJO MERDEKA",
    "brandCode": "JOJO",
    "companyName": "CV Jojo Natura Sentosa"
  },
  {
    "name": "JOJO NIAGA SINGKAWANG",
    "brandCode": "JOJO",
    "companyName": "CV Jojo Natura Sentosa"
  },
  {
    "name": "JOJO PODOMORO",
    "brandCode": "JOJO",
    "companyName": "CV Jojo Natura Sentosa"
  },
  {
    "name": "JOJO PURNAMA",
    "brandCode": "JOJO",
    "companyName": "CV Jojo Natura Sentosa"
  },
  {
    "name": "JOJO SUNGAI PINYUH",
    "brandCode": "JOJO",
    "companyName": "CV Jojo Natura Sentosa"
  },
  {
    "name": "JOJO SUPRAPTO",
    "brandCode": "JOJO",
    "companyName": "CV Jojo Natura Sentosa"
  },
  {
    "name": "JOJO AYANI",
    "brandCode": "JOJO",
    "companyName": "CV Multi Rasa Sentosa"
  },
  {
    "name": "JOJO DR WAHIDIN",
    "brandCode": "JOJO",
    "companyName": "CV Multi Rasa Sentosa"
  },
  {
    "name": "JOJO KS TUBUN",
    "brandCode": "JOJO",
    "companyName": "CV Multi Rasa Sentosa"
  },
  {
    "name": "JOJO MEGA MALL",
    "brandCode": "JOJO",
    "companyName": "CV Multi Rasa Sentosa"
  },
  {
    "name": "JOJO SERDAM 1",
    "brandCode": "JOJO",
    "companyName": "CV Multi Rasa Sentosa"
  },
  {
    "name": "JOJO SERDAM 2",
    "brandCode": "JOJO",
    "companyName": "CV Multi Rasa Sentosa"
  },
  {
    "name": "JOJO SIANTAN",
    "brandCode": "JOJO",
    "companyName": "CV Multi Rasa Sentosa"
  },
  {
    "name": "JOJO TANRAY",
    "brandCode": "JOJO",
    "companyName": "CV Multi Rasa Sentosa"
  },
  {
    "name": "JOJO EVENT",
    "brandCode": "JOJO",
    "companyName": "CV Multi Rasa Sentosa"
  },
  {
    "name": "GUULAK CITRA GARDEN ANEKA",
    "brandCode": "GUULAK",
    "companyName": "CV Hanara Boga Kuliner"
  },
  {
    "name": "GUULAK GAIA MALL",
    "brandCode": "GUULAK",
    "companyName": "CV Hanara Boga Kuliner"
  },
  {
    "name": "GUULAK MEGA MALL",
    "brandCode": "GUULAK",
    "companyName": "CV Hanara Boga Kuliner"
  },
  {
    "name": "GUULAK MERDEKA",
    "brandCode": "GUULAK",
    "companyName": "CV Hanara Boga Kuliner"
  },
  {
    "name": "GUULAK PANCASILA",
    "brandCode": "GUULAK",
    "companyName": "CV Hanara Boga Kuliner"
  },
  {
    "name": "GUULAK SETIA BUDI",
    "brandCode": "GUULAK",
    "companyName": "CV Hanara Boga Kuliner"
  },
  {
    "name": "JLY DARANANTE",
    "brandCode": "JLY",
    "companyName": "CV Rasa Manis Nusantara"
  },
  {
    "name": "JLY GAIA MALL",
    "brandCode": "JLY",
    "companyName": "CV Rasa Manis Nusantara"
  },
  {
    "name": "JLY MEGA MALL",
    "brandCode": "JLY",
    "companyName": "CV Rasa Manis Nusantara"
  },
  {
    "name": "JLY MERDEKA",
    "brandCode": "JLY",
    "companyName": "CV Rasa Manis Nusantara"
  },
  {
    "name": "JLY SERDAM",
    "brandCode": "JLY",
    "companyName": "CV Rasa Manis Nusantara"
  },
  {
    "name": "ANA SALT BREAD BALIKPAPAN",
    "brandCode": "ANA",
    "companyName": "CV Ana Bakery Indonesia"
  },
  {
    "name": "ANA SALT BREAD GADING SERPONG",
    "brandCode": "ANA",
    "companyName": "CV Ana Bakery Indonesia"
  },
  {
    "name": "ANA SALT BREAD GREEN LAKE",
    "brandCode": "ANA",
    "companyName": "CV Ana Bakery Indonesia"
  },
  {
    "name": "ANA SALT BREAD JUANDA",
    "brandCode": "ANA",
    "companyName": "CV Ana Bakery Indonesia"
  },
  {
    "name": "ANA SALT BREAD PURNAMA",
    "brandCode": "ANA",
    "companyName": "CV Ana Bakery Indonesia"
  },
  {
    "name": "JOJO X JLY SUWIGNYO",
    "brandCode": "JLY",
    "companyName": "CV Rasa Manis Nusantara"
  }
] as const;

export function normalizeOutletName(name: string): string {
  return name.toLocaleUpperCase("id-ID").replace(/SALT\s*BREAD/g, "").replace(/[^A-Z0-9]/g, "");
}

export function findOutletOwnership(value: unknown) {
  if (typeof value !== "string" || value.length > 150) return null;
  const key = normalizeOutletName(value);
  if (!key) return null;
  const matches = OUTLET_CATALOG.filter(outlet => normalizeOutletName(outlet.name) === key);
  return matches.length === 1 ? matches[0] : null;
}
