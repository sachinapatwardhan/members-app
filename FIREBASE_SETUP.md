# Firebase Setup Guide

This project uses:
- Firebase Authentication for admin login
- Cloud Firestore for member records
- Firebase Hosting for deployment

## 1. Create the first admin user

1. Open the Firebase Console.
2. Go to **Authentication**.
3. Click **Add user**.
4. Create your admin email and password.
5. Copy the user's **UID** from the Authentication users list.

## 2. Create the `admins` document

1. Open **Firestore Database** in the Firebase Console.
2. Click **Start collection**.
3. Set the collection ID to `admins`.
4. Set the document ID to the admin user's **UID**.
5. Add at least these fields:
   - `email` = your admin email
   - `role` = `admin`

That document is what the app checks before allowing add, edit, and delete actions.

## 3. Firestore rules

Deploy the rules from:
- [firestore.rules](firestore.rules)

Current behavior:
- anyone can read `members`
- only admins listed in `admins/{uid}` can write `members`
- `admins` documents are read-only from the client app

## 4. Firestore indexes

The app currently uses:
- `orderBy('createdOn', 'desc')`
- client-side search filtering

No composite indexes are required yet, so:
- [firestore.indexes.json](firestore.indexes.json) is intentionally empty

If Firestore later asks for a missing index, it will show a console link to create it.

## 5. Hosting setup

The project is already configured in:
- [firebase.json](firebase.json)
- [.firebaserc](.firebaserc)

Hosting is configured to serve:
- `dist/swayamsevak-directory/browser`

## 6. Install the Firebase CLI

If you do not already have it:

```bash
npm install -g firebase-tools
```

Then sign in:

```bash
firebase login
```

## 7. Initialize Firebase in this project

If you need to recreate the configuration files:

```bash
firebase init firestore hosting
```

Choose:
- your Firebase project
- `firestore.rules`
- `firestore.indexes.json`
- `dist/swayamsevak-directory/browser` as the hosting public directory
- SPA rewrite to `index.html`

## 8. Deploy

Build and deploy:

```bash
npm run build
firebase deploy
```

To deploy only Firestore rules and indexes:

```bash
firebase deploy --only firestore
```

To deploy only Hosting:

```bash
firebase deploy --only hosting
```
