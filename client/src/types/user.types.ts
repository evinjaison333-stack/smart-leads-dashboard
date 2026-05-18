export enum UserRole {
  ADMIN = 'admin',
  SALES = 'sales',
}

export interface IUser {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt?: string;
}
