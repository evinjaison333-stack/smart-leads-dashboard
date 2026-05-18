import { Document, Types } from 'mongoose';

export enum UserRole {
  ADMIN = 'admin',
  SALES = 'sales',
}

export interface IUser extends Document {
  _id: Types.ObjectId;
  name: string;
  email: string;
  password?: string;
  role: UserRole;
  createdAt: Date;
  comparePassword: (candidate: string) => Promise<boolean>;
}
