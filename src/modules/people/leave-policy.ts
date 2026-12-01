export function calendarDays(start:string,end:string):number {
 const a=Date.parse(start+"T00:00:00Z"),b=Date.parse(end+"T00:00:00Z");
 if(!Number.isFinite(a)||!Number.isFinite(b)||b<a||start.slice(0,4)!==end.slice(0,4))throw new Error("Periode harus valid dan dalam satu tahun.");
 return Math.round((b-a)/86400000)+1;
}
export function canCharge(entitled:number,used:number,charge:number,max:number):boolean {
 return [entitled,used,charge,max].every(Number.isFinite)&&entitled>=0&&used>=0&&charge>=0&&charge<=max&&charge<=entitled-used;
}
