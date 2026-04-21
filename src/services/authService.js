import { 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword, 
    onAuthStateChanged,
    signOut,
    updateEmail,
    updateProfile,
    deleteUser
} from 'firebase/auth';
import { 
    doc, 
    setDoc, 
    getDoc, 
    updateDoc 
} from 'firebase/firestore'; 
import { auth, db } from '../config/firebase';

const MOJO_API_KEY = '6f45dc34-10db-426b-a0c3-6c82c300693c';

// Internal password strategy to hide passwords from users
const getInternalPass = (email) => `Zufsy_${email.trim().toLowerCase()}_SALT_7521`;

/**
 * Sends an OTP to the provided email using MojoAuth.
 * This is the refined, tested 2026 version.
 */
export const sendEmailOTP = async (email) => {
    try {
        console.log(`[MOJOAUTH] Requesting OTP for: ${email}`);
        
        const response = await fetch('https://api.mojoauth.com/users/emailotp', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-API-Key': MOJO_API_KEY
            },
            body: JSON.stringify({ email: email.trim().toLowerCase() }),
        });

        const text = await response.text();
        if (!response.ok) {
            console.error('[MOJOAUTH FAIL RESPONSE]', text);
            throw new Error(text || 'Failed to send OTP.');
        }

        const data = JSON.parse(text);
        console.log(`[MOJOAUTH] OTP successful for ${email}. StateID: ${data.state_id}`);
        return data; // returns { state_id: "..." }
    } catch (error) {
        console.error('[MOJOAUTH SEND ERROR]', error.message);
        throw error;
    }
};

/**
 * Verifies the OTP for a given email using MojoAuth.
 */
export const verifyEmailOTP = async (email, state_id, code) => {
    try {
        console.log(`[MOJOAUTH] Verifying OTP for: ${email} with state_id: ${state_id}`);
        
        const response = await fetch('https://api.mojoauth.com/users/emailotp/verify', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-API-Key': MOJO_API_KEY
            },
            body: JSON.stringify({ 
                otp: code,
                email: email.trim().toLowerCase(),
                state_id: state_id
            }),
        });

        const text = await response.text();
        if (!response.ok) {
            console.error('[MOJOAUTH VERIFY FAIL]', text);
            throw new Error('Verification code is incorrect or expired.');
        }

        const data = JSON.parse(text);
        if (data.authenticated) {
            console.log(`[MOJOAUTH] Verification SUCCESS for ${email}`);
            return true;
        }
        throw new Error('Verification code not authenticated.');
    } catch (error) {
        console.error('[MOJOAUTH VERIFY ERROR]', error.message);
        throw error;
    }
};

// --- Authentication UI Flow Handlers ---

export const signUp = async ({ name, email, phone }) => {
    const internalPass = getInternalPass(email);
    console.log(`[AUTH] Signing up: ${email} with internal passless mode`);
    
    // Create Firebase User
    const userCredential = await createUserWithEmailAndPassword(auth, email, internalPass);
    const user = userCredential.user;

    // Create User Profile in Firestore
    await setDoc(doc(db, 'Users', user.uid), {
        uid: user.uid,
        name,
        email,
        phone,
        emailVerified: false, // Force false to trigger OTP screen
        phoneVerified: false,
        campus: null,
        profileComplete: false,
        createdAt: new Date().toISOString(),
    });

    await updateProfile(user, { displayName: name });
    return user;
};

export const signIn = async ({ identifier }) => {
    // If user enters email, we calculate their unique salt-pass
    const internalPass = getInternalPass(identifier);
    console.log(`[AUTH] Signing in: ${identifier} with internal passless mode`);
    
    const userCredential = await signInWithEmailAndPassword(auth, identifier, internalPass);
    const user = userCredential.user;

    // We intentionally do NOT reset emailVerified here because it's persistent in Firestore.
    // If you want OTP EVERY time, we would update Firestore to false.
    return user;
};

export const logOut = () => signOut(auth);

export const subscribeToAuth = (callback) => onAuthStateChanged(auth, callback);

export const getCurrentUser = () => auth.currentUser;

// --- Profile & Firestore Utilities ---

export const getUserProfile = async (uid) => {
    const snap = await getDoc(doc(db, 'Users', uid));
    return snap.exists() ? snap.data() : null;
};

export const updateUserProfile = async (uid, data) => {
    await updateDoc(doc(db, 'Users', uid), data);
};

// Specialized wrapper for campus selection
export const setUserCampus = async (uid, campus) => {
    return await updateDoc(doc(db, 'Users', uid), { 
        campus,
        profileComplete: true 
    });
};

export const updateEmailAddress = async (newEmail) => {
    const user = auth.currentUser;
    if (user) {
        await updateEmail(user, newEmail);
        await updateDoc(doc(db, 'Users', user.uid), { email: newEmail, emailVerified: false });
    }
};

export const deleteAccount = async () => {
    const user = auth.currentUser;
    if (user) {
        await deleteUser(user);
    }
};
