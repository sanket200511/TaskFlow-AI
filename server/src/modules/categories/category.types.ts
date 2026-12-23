import { type Types } from 'mongoose';

export interface CategoryDocument {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  name: string;
  color: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface SafeCategory {
  id: string;
  name: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export function serializeCategory(doc: CategoryDocument): SafeCategory {
  return {
    id: doc._id.toString(),
    name: doc.name,
    color: doc.color,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}
