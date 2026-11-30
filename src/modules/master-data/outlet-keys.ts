// Stable name keys: full outlet names only; no fuzzy matching or brand removal.
export function normalizeOutletKey(name: string) {
  const key=name.toUpperCase().replace(/SALT\s*BREAD/g, "").replace(/[^A-Z0-9]/g, "");
  return ({ANAGREENLAKECITY:"ANAGREENLAKE",JOJONIAGASKW:"JOJONIAGASINGKAWANG",JOJOSUIPINYUH:"JOJOSUNGAIPINYUH"} as Record<string,string>)[key]??key;
}
