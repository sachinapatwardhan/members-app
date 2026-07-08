import { Timestamp } from '@angular/fire/firestore';

export interface Basti {
  id?: string;
  name: string;
  createdOn?: Timestamp | null;
  updatedOn?: Timestamp | null;
}

export type BastiCreateInput = Omit<Basti, 'id' | 'createdOn' | 'updatedOn'>;
export type BastiUpdateInput = Partial<BastiCreateInput>;
