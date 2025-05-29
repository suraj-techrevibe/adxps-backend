import { taxationModel } from "../models";

async function createTaxation(payload: any) {
  return await taxationModel.create(payload);
}

export { createTaxation };
