import { Timestamp } from '@angular/fire/firestore';

export interface Member {
  id?: string;
  bastiId?: string;
  fullName: string;
  contactNo: string;
  basti: string;
  occupation: string;
  description: string;
  havingUniform: boolean;
  gatNayakName: string;
  createdOn?: Timestamp | null;
  updatedOn?: Timestamp | null;
}

export type MemberCreateInput = Omit<Member, 'id' | 'createdOn' | 'updatedOn'>;
export type MemberUpdateInput = Partial<MemberCreateInput>;
