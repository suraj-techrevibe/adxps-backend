export type UpdateUserPayload = {
  name?: string;
  email?: string;
  phone?: string;
  password?: string;
  role?: string;
  isEmailVerified?: boolean;
  referredBy?: string | null;
  moduleId?: string | null;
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
