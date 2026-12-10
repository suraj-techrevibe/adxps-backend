import mongoose from "mongoose";

import { IPaginateOptions } from "../lib/types";

interface Populate {
  path: string;
  populate: Populate | string | undefined;
}

/**
 * Lean queries skip schema toJSON transforms. Apply the API-facing parts of
 * that transform here so pagination can stay lean without changing response
 * contracts or exposing private fields.
 */
function serializeLeanDocument(schema: any, document: Record<string, any>) {
  const privateKeys = new Set<string>();
  const schemas = [
    schema,
    ...Object.values(mongoose.models).map((model) => model.schema),
  ];
  schemas.forEach((currentSchema: any) => {
    Object.entries(currentSchema.paths).forEach(([path, schemaPath]: any) => {
      if (schemaPath.options?.private) {
        privateKeys.add(path.split(".").at(-1) as string);
      }
    });
  });

  const serialize = (value: any): any => {
    if (Array.isArray(value)) return value.map(serialize);
    if (
      value === null ||
      typeof value !== "object" ||
      value instanceof Date ||
      Buffer.isBuffer(value) ||
      value instanceof mongoose.Types.ObjectId
    ) {
      return value;
    }

    const result: Record<string, any> = {};
    Object.entries(value).forEach(([key, nestedValue]) => {
      if (key !== "_id" && key !== "__v" && !privateKeys.has(key)) {
        result[key] = serialize(nestedValue);
      }
    });
    if (value._id !== undefined) result.id = value._id.toString();
    return result;
  };

  return serialize(document);
}

// [options.sortBy] - Sorting criteria using the format: sortField:(desc|asc). Multiple sorting criteria should be separated by commas (,)
// [options.populate] - Populate data fields. Hierarchy of fields should be separated by (.). Multiple populating criteria should be separated by commas (,)
// [options.limit] - Maximum number of results per page (default = 10)
// [options.page] - Current page (default = 1)
export const paginate = (schema: any) => {
  schema.statics.paginate = async function (
    filter: any,
    options: IPaginateOptions
  ) {
    let sort = "";
    if (options.sortBy) {
      const sortingCriteria: string[] = [];
      options.sortBy.split(",").forEach((sortOption) => {
        const [key, order] = sortOption.split(":");
        sortingCriteria.push((order === "desc" ? "-" : "") + key);
      });
      sort = sortingCriteria.join(" ");
    } else {
      sort = "-createdAt";
    }

    const requestedLimit = Number(options.limit);
    const requestedPage = Number(options.page);
    const limit =
      Number.isFinite(requestedLimit) && requestedLimit > 0
        ? Math.min(100, Math.floor(requestedLimit))
        : 10;
    const page =
      Number.isFinite(requestedPage) && requestedPage > 0
        ? Math.floor(requestedPage)
        : 1;
    const skip = (page - 1) * limit;

    for (const key in filter) {
      if (filter[key] === undefined) {
        delete filter[key];
      }
    }

    const countPromise = this.countDocuments(filter).exec();
    let docsPromise = this.find(filter).sort(sort).skip(skip).limit(limit);

    if (options.populate) {
      options.populate.split(",").forEach((populateOption) => {
        const arr = populateOption
          .split(".")
          .reverse()
          .reduce<Populate | undefined>(
            (a, b) => ({ path: b, populate: a }),
            undefined
          );

        docsPromise = docsPromise.populate(arr);
      });
    }

    docsPromise = docsPromise.lean().exec();

    return Promise.all([countPromise, docsPromise]).then((values) => {
      const [totalResults, leanResults] = values;
      const results = leanResults.map((document: Record<string, any>) =>
        serializeLeanDocument(schema, document)
      );
      const totalPages = Math.ceil(totalResults / limit);
      const result = {
        limit,
        page,
        results,
        totalPages,
        totalResults,
      };
      return Promise.resolve(result);
    });
  };
};
