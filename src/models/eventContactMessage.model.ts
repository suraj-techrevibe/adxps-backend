import mongoose, { HydratedDocument } from "mongoose";
import { paginate, toJSON } from "../plugins";
import { ITimestamps, IPaginateOptions, PaginatedData } from "../lib/types";

interface IContactMessage {
    referenceNumber: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    message: string;
    helpType?: string;
}

interface IContactMessageModel extends mongoose.Model<IContactMessage & ITimestamps> {
    paginate: (
        filter: any,
        options: IPaginateOptions
    ) => Promise<PaginatedData<IContactMessage & ITimestamps & { id: string }>>;
}

const contactMessageSchema = new mongoose.Schema<IContactMessage>(
    {
        referenceNumber: {
            type: String,
            unique: true,
            required: true,
        },
        firstName: {
            type: String,
            required: true,
            trim: true,
        },
        lastName: {
            type: String,
            required: true,
            trim: true,
        },
        email: {
            type: String,
            required: true,
            trim: true,
        },
        phone: {
            type: String,
            required: true,
            trim: true,
        },
        message: {
            type: String,
            required: true,
            trim: true,
        },
        helpType: {
            type: String,
            trim: true,
            default: null,
            optional: true,
        },
    },
    {
        timestamps: true,
        collection: "contact_messages",
    }
);

contactMessageSchema.plugin(toJSON);
contactMessageSchema.plugin(paginate);

const eventContactMessageModel = mongoose.model<IContactMessage, IContactMessageModel>("ContactMessage", contactMessageSchema);

type HydratedContactMessage = HydratedDocument<IContactMessage & ITimestamps>;

export { eventContactMessageModel, type HydratedContactMessage };
