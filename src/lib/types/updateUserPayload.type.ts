export type UpdateUserPayload = {
  name?: string;
  email?: string;
  phone?: string;
  password?: string;
  role?: string;
  isEmailVerified?: boolean;
  invitationStatus?: "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED" | "FAILED" | null;
  invitationExpiresAt?: Date | null;
  referredBy?: string | null;
  language?: string;
  occupation?: string;
  servicesInterested?: string[];
  emergencyContact?: {
    name: string;
    phone: string;
    relation: string;
  };
  communicationPreference?: string[];
  additionalInfo?: string;
};
