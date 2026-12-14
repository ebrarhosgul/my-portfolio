export type ContactState = {
  success: boolean;
  message: string;
  submittedAt?: number;
  errors?: {
    name?: string[];
    email?: string[];
    message?: string[];
  };
};
