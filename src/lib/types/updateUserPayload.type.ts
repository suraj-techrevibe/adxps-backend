export type UpdateUserPayload = {
  name?: string;
  password?: string;
  role?: string;
  isEmailVerified?: boolean;
  referredBy?: string | null;
  moduleId?: string | null;
};
