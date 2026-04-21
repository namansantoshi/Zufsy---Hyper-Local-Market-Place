import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc } from 'firebase/firestore';

const firebaseConfig = {
    apiKey: "AIzaSyA4FlETmViMmCIfSVtarva7j-f3BKZz0Io",
    authDomain: "zufsy-5a471.firebaseapp.com",
    projectId: "zufsy-5a471",
    storageBucket: "zufsy-5a471.firebasestorage.app",
    messagingSenderId: "522240575166",
    appId: "1:522240575166:android:2ed2f524a815b07d1840ef",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const testEmail = 'playstore_reviewer@zufsy.com';
const internalPass = `Zufsy_${testEmail.toLowerCase()}_SALT_7521`;

async function createTestAccount() {
    try {
        console.log(`Checking if ${testEmail} exists...`);
        let user;
        try {
            const userCredential = await signInWithEmailAndPassword(auth, testEmail, internalPass);
            user = userCredential.user;
            console.log('User already exists. Proceeding to update Firestore...');
        } catch (e) {
            console.log('User does not exist (or wrong pass). Creating...');
            const userCredential = await createUserWithEmailAndPassword(auth, testEmail, internalPass);
            user = userCredential.user;
            console.log('User created successfully.');
        }

        console.log('Setting test user in Firestore as verified...');
        await setDoc(doc(db, 'Users', user.uid), {
            uid: user.uid,
            name: "Google Reviewer",
            email: testEmail,
            phone: "+1000000000",
            emailVerified: true,
            phoneVerified: true,
            campus: "Demo Campus",
            profileComplete: true,
            createdAt: new Date().toISOString(),
        }, { merge: true });
        
        console.log('Done! Auth and Firestore configured for google reviewer.');
        process.exit(0);
    } catch (e) {
        console.error('Error:', e);
        process.exit(1);
    }
}

createTestAccount();
