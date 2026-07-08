import { Timestamp } from '@angular/fire/firestore';

export interface GatNayak {
  id?: string;
  bastiId?: string;
  name: string;
  contactNo: string;
  basti: string;
  description: string;
  createdOn?: Timestamp | null;
  updatedOn?: Timestamp | null;
}

export type GatNayakCreateInput = Omit<GatNayak, 'id' | 'createdOn' | 'updatedOn'>;
export type GatNayakUpdateInput = Partial<GatNayakCreateInput>;
