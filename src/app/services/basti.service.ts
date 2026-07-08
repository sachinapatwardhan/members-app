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
import { Basti, BastiCreateInput, BastiUpdateInput } from '../models/basti.model';

const normalizeBastiCreateInput = (basti: BastiCreateInput): BastiCreateInput => ({
  name: (basti.name ?? '').trim().replace(/\s+/g, ' ')
});

const normalizeBastiUpdateInput = (basti: BastiUpdateInput): BastiUpdateInput => {
  const normalized: BastiUpdateInput = {};
  if (typeof basti.name === 'string') {
    normalized.name = basti.name.trim().replace(/\s+/g, ' ');
  }
  return normalized;
};

@Injectable({
  providedIn: 'root'
})
export class BastiService {
  private readonly firestore = inject(Firestore);
  private readonly collectionRef = collection(this.firestore, 'bastis');

  getBastis(): Observable<Basti[]> {
    const bastisQuery = query(this.collectionRef, orderBy('name', 'asc'));

    return collectionData(bastisQuery, { idField: 'id' }).pipe(map((items) => items as Basti[]));
  }

  getBasti(id: string): Observable<Basti | undefined> {
    const bastiDoc = doc(this.firestore, `bastis/${id}`);
    return docData(bastiDoc, { idField: 'id' }).pipe(map((item) => item as Basti | undefined));
  }

  async getBastiOnce(id: string): Promise<Basti | undefined> {
    const bastiDoc = doc(this.firestore, `bastis/${id}`);
    const snapshot = await getDoc(bastiDoc);

    if (!snapshot.exists()) {
      return undefined;
    }

    return { id: snapshot.id, ...(snapshot.data() as Omit<Basti, 'id'>) };
  }

  async addBasti(basti: BastiCreateInput): Promise<string> {
    const payload = normalizeBastiCreateInput(basti);

    const docRef = await addDoc(this.collectionRef, {
      ...payload,
      createdOn: serverTimestamp(),
      updatedOn: serverTimestamp()
    });

    return docRef.id;
  }

  async updateBasti(id: string, basti: BastiUpdateInput): Promise<void> {
    const bastiDoc = doc(this.firestore, `bastis/${id}`);
    const payload = normalizeBastiUpdateInput(basti);

    await updateDoc(bastiDoc, {
      ...payload,
      updatedOn: serverTimestamp()
    });
  }

  async deleteBasti(id: string): Promise<void> {
    const bastiDoc = doc(this.firestore, `bastis/${id}`);
    await deleteDoc(bastiDoc);
  }

  toDisplayDate(value: Timestamp | null | undefined): string {
    if (!value) {
      return '';
    }

    return value.toDate().toLocaleString();
  }
}
