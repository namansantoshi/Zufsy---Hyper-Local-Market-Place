import {
    collection,
    addDoc,
    deleteDoc,
    getDocs,
    query,
    where,
    doc,
    serverTimestamp,
} from 'firebase/firestore';
import { db } from '../config/firebase';

export const saveItem = async (userId, listingId) => {
    const existing = await getSavedItem(userId, listingId);
    if (existing) return existing;
    const ref = await addDoc(collection(db, 'SavedItems'), {
        userId,
        listingId,
        savedAt: serverTimestamp(),
    });
    return ref.id;
};

export const unsaveItem = async (userId, listingId) => {
    const existing = await getSavedItem(userId, listingId);
    if (existing) await deleteDoc(doc(db, 'SavedItems', existing));
};

export const getSavedItem = async (userId, listingId) => {
    const q = query(
        collection(db, 'SavedItems'),
        where('userId', '==', userId),
        where('listingId', '==', listingId)
    );
    const snap = await getDocs(q);
    return snap.empty ? null : snap.docs[0].id;
};

export const getUserSavedItems = async (userId) => {
    const q = query(collection(db, 'SavedItems'), where('userId', '==', userId));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
};

