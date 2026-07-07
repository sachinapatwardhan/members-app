import { Injectable, inject } from '@angular/core';
import {
  Firestore,
  Timestamp,
  addDoc,
  collection,
  collectionData,
  deleteDoc,
  doc,
  docData,
  getDoc,
  orderBy,
  query,
  serverTimestamp,
  updateDoc
} from '@angular/fire/firestore';
import { Observable, map } from 'rxjs';
import { Member, MemberCreateInput, MemberUpdateInput } from '../models/member.model';
import {
  normalizeMemberCreateInput,
  normalizeMemberUpdateInput
} from '../shared/utils/member.utils';

@Injectable({
  providedIn: 'root'
})
export class MemberService {
  private readonly firestore = inject(Firestore);
  private readonly membersCollection = collection(this.firestore, 'members');

  getMembers(): Observable<Member[]> {
    const membersQuery = query(this.membersCollection, orderBy('createdOn', 'desc'));

    return collectionData(membersQuery, { idField: 'id' }).pipe(map((members) => members as Member[]));
  }

  getMember(id: string): Observable<Member | undefined> {
    const memberDoc = doc(this.firestore, `members/${id}`);

    return docData(memberDoc, { idField: 'id' }).pipe(map((member) => member as Member | undefined));
  }

  async getMemberOnce(id: string): Promise<Member | undefined> {
    const memberDoc = doc(this.firestore, `members/${id}`);
    const snapshot = await getDoc(memberDoc);

    if (!snapshot.exists()) {
      return undefined;
    }

    return { id: snapshot.id, ...(snapshot.data() as Omit<Member, 'id'>) };
  }

  async addMember(member: MemberCreateInput): Promise<string> {
    const payload = normalizeMemberCreateInput(member);

    const docRef = await addDoc(this.membersCollection, {
      ...payload,
      createdOn: serverTimestamp(),
      updatedOn: serverTimestamp()
    });

    return docRef.id;
  }

  async updateMember(id: string, member: MemberUpdateInput): Promise<void> {
    const memberDoc = doc(this.firestore, `members/${id}`);
    const payload = normalizeMemberUpdateInput(member);

    await updateDoc(memberDoc, {
      ...payload,
      updatedOn: serverTimestamp()
    });
  }

  async deleteMember(id: string): Promise<void> {
    const memberDoc = doc(this.firestore, `members/${id}`);

    await deleteDoc(memberDoc);
  }

  toDisplayDate(value: Timestamp | null | undefined): string {
    if (!value) {
      return '';
    }

    return value.toDate().toLocaleString();
  }
}
