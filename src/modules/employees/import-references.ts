import { queryRows } from "@/core/db";
import type { RowDataPacket } from "mysql2/promise";
import {
  listBrandOptions,
  listCompanyOptions,
  listPositionOptions,
  listLocations,
} from "@/modules/master-data";
import type { SessionUser } from "@/types/database";
export async function importReferences(user: SessionUser) {
  const [brands, companies, positions, locations, aliases] = await Promise.all([
    listBrandOptions(user),
    listCompanyOptions(user),
    listPositionOptions(),
    listLocations(user),
    queryRows<RowDataPacket>("SELECT alias_location_id,canonical_location_id FROM outlet_aliases"),
  ]);
  return {
    locationAliases: aliases.filter(a=>locations.some(l=>l.id===a.canonical_location_id)),
    brands,
    companies,
    positions,
    locations: locations.map((l) => ({
      id: l.id,
      name: l.name,
      parentId: l.brand_id,
      companyId: l.company_id,
    })),
  };
}
