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
import {
  GatNayak,
  GatNayakCreateInput,
  GatNayakUpdateInput
} from '../models/gat-nayak.model';
import {
  normalizeGatNayakCreateInput,
  normalizeGatNayakUpdateInput
} from '../shared/utils/gat-nayak.utils';

@Injectable({
  providedIn: 'root'
})
export class GatNayakService {
  private readonly firestore = inject(Firestore);
  private readonly collectionRef = collection(this.firestore, 'gatNayaks');

  getGatNayaks(): Observable<GatNayak[]> {
    const gatNayaksQuery = query(this.collectionRef, orderBy('createdOn', 'desc'));

    return collectionData(gatNayaksQuery, { idField: 'id' }).pipe(
      map((items) => items as GatNayak[])
    );
  }

  getGatNayak(id: string): Observable<GatNayak | undefined> {
    const gatNayakDoc = doc(this.firestore, `gatNayaks/${id}`);

    return docData(gatNayakDoc, { idField: 'id' }).pipe(
      map((item) => item as GatNayak | undefined)
    );
  }

  async getGatNayakOnce(id: string): Promise<GatNayak | undefined> {
    const gatNayakDoc = doc(this.firestore, `gatNayaks/${id}`);
    const snapshot = await getDoc(gatNayakDoc);

    if (!snapshot.exists()) {
      return undefined;
    }

    return { id: snapshot.id, ...(snapshot.data() as Omit<GatNayak, 'id'>) };
  }

  async addGatNayak(gatNayak: GatNayakCreateInput): Promise<string> {
    const payload = normalizeGatNayakCreateInput(gatNayak);

    const docRef = await addDoc(this.collectionRef, {
      ...payload,
      createdOn: serverTimestamp(),
      updatedOn: serverTimestamp()
    });

    return docRef.id;
  }

  async updateGatNayak(id: string, gatNayak: GatNayakUpdateInput): Promise<void> {
    const gatNayakDoc = doc(this.firestore, `gatNayaks/${id}`);
    const payload = normalizeGatNayakUpdateInput(gatNayak);

    await updateDoc(gatNayakDoc, {
      ...payload,
      updatedOn: serverTimestamp()
    });
  }

  async deleteGatNayak(id: string): Promise<void> {
    const gatNayakDoc = doc(this.firestore, `gatNayaks/${id}`);
    await deleteDoc(gatNayakDoc);
  }

  toDisplayDate(value: Timestamp | null | undefined): string {
    if (!value) {
      return '';
    }

    return value.toDate().toLocaleString();
  }
}
