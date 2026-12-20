export interface User {
  studentId: number;
  name: string;
  /** The mock server sends it; Laravel's /auth/me answers only { studentId, name }. */
  email?: string;
}

export interface LoginPayload {
  /** The mock server sends it; Laravel's /auth/me answers only { studentId, name }. */
  email?: string;
  password: string;
  remember: boolean;
}
