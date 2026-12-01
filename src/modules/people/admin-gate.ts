import "server-only";
import {notFound} from "next/navigation";
export function requirePeopleEnabled(){if(process.env.PEOPLE_ENABLED!=="true")notFound();}
