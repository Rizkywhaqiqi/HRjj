import {z} from "zod";
const amount=z.string().trim().regex(/^\d{1,12}(\.\d{1,2})?$/).transform(v=>{const [a,b=""]=v.split(".");return Number(a)*100+Number(b.padEnd(2,"0"));});
export const publicationSchema=z.object({employeeId:z.coerce.number().int().positive(),period:z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/),gross:amount,deductions:amount,net:amount}).refine(d=>d.gross-d.deductions===d.net,"Bruto dikurangi potongan harus sama dengan netto.");
export const entitlementSchema=z.object({employeeId:z.coerce.number().int().positive(),type:z.coerce.number().int().positive(),year:z.coerce.number().int().min(2000).max(2100),days:z.string().regex(/^\d{1,3}(\.0|\.5)?$/).transform(Number).refine(v=>v<=366),note:z.string().trim().min(10).max(500)});
