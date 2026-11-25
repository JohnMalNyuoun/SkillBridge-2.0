import { AccountModel } from "../modules/identity/models/account.model.js";
import { InstitutionModel } from "../modules/institutions/models/institution.model.js";
import { InstitutionMembershipModel } from "../modules/membership/models/institution-membership.model.js";

export async function ensureDatabaseIndexes(): Promise<void> {
  await Promise.all([
    AccountModel.createIndexes(),
    InstitutionModel.createIndexes(),
    InstitutionMembershipModel.createIndexes()
  ]);
}
