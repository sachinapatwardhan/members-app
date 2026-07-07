import { Injectable, inject } from '@angular/core';
import { Auth, authState, signInWithEmailAndPassword, signOut } from '@angular/fire/auth';
import { Firestore, doc, getDoc } from '@angular/fire/firestore';
import { from, map, of, shareReplay, switchMap } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly auth = inject(Auth);
  private readonly firestore = inject(Firestore);

  readonly user$ = authState(this.auth).pipe(shareReplay({ bufferSize: 1, refCount: true }));

  readonly isAdmin$ = this.user$.pipe(
    switchMap((user) => {
      if (!user) {
        return of(false);
      }

      return from(this.isAdminUid(user.uid, user.email)).pipe(map(Boolean));
    }),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  readonly signedIn$ = this.user$.pipe(
    map((user) => Boolean(user)),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  signIn(email: string, password: string): Promise<void> {
    return signInWithEmailAndPassword(this.auth, email, password).then(() => undefined);
  }

  signOut(): Promise<void> {
    return signOut(this.auth);
  }

  async getCurrentUser() {
    return this.auth.currentUser;
  }

  async isAdminUid(uid: string, email?: string | null): Promise<boolean> {
    const candidates = [uid];

    if (email) {
      candidates.push(email.trim().toLowerCase());
      candidates.push(email.trim());
    }

    for (const candidate of candidates) {
      const adminDoc = doc(this.firestore, `admins/${candidate}`);
      const snapshot = await getDoc(adminDoc);

      if (!snapshot.exists()) {
        continue;
      }

      const data = snapshot.data() as { role?: string } | undefined;
      if (!data || !data.role || data.role.toLowerCase() === 'admin') {
        return true;
      }
    }

    return false;
  }
}
