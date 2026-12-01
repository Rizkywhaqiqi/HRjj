"use client";
import {useActionState} from "react";
import {issueActivation} from "@/modules/people/admin-actions";
export default function ActivationForm({id}:{id:number}){const [state,action,pending]=useActionState(issueActivation,{token:"",error:""});return <form action={action} className="space-y-2"><input type="hidden" name="employeeId" value={id}/><button disabled={pending} className="rounded-lg border px-3 py-2 text-sm">Buat token aktivasi</button>{state.error&&<p role="alert">{state.error}</p>}{state.token&&<div className="rounded-lg bg-amber-50 p-3 text-sm"><p>Token berlaku 24 jam. Sampaikan secara privat kepada karyawan.</p><code className="break-all select-all">{state.token}</code></div>}</form>}
