// import mongoose, { HydratedDocument } from "mongoose";

// import { paginate, toJSON } from "../plugins";
// import { IPaginateOptions, ITimestamps } from "../lib/types";

// interface ICareerApplication {
//   careerId: mongoose.Types.ObjectId;
//   name: string;
//   email: string;
//   phone: string;
//   address: string;
//   yearsOfExperience: number;
//   expectedSalary: string;
//   resumeUrl: string;
//   remarks: string;
// }

// interface ICareerApplicationModel
//   extends mongoose.Model<ICareerApplication & ITimestamps> {
//   paginate: (filter: any, options: IPaginateOptions) => Promise<void>;
//   toJSON: (schema: any) => Promise<void>;
// }

// const careerApplicationSchema = new mongoose.Schema<ICareerApplication>(
//   {},
//   {
//     timestamps: true,
//     collection: "careerApplications",
//   }
// );

// careerApplicationSchema.plugin(toJSON);
// careerApplicationSchema.plugin(paginate);

// const careerApplicationModel = mongoose.model<
//   ICareerApplication,
//   ICareerApplicationModel
// >("CareerApplication", careerApplicationSchema);

// type HydratedCareerApplication = HydratedDocument<
//   ICareerApplication & ITimestamps
// >;

// export { careerApplicationModel, type HydratedCareerApplication };
