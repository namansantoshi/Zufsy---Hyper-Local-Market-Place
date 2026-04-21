import {
    collection,
    addDoc,
    getDocs,
    updateDoc,
    query,
    where,
    orderBy,
    doc,
    serverTimestamp,
    onSnapshot,
} from 'firebase/firestore';
import { db } from '../config/firebase';

export const createNotification = async (userId, type, message, data = {}) => {
    await addDoc(collection(db, 'Notifications'), {
        userId,
        type,
        message,
        data,
        read: false,
        createdAt: serverTimestamp(),
    });
};

export const subscribeToNotifications = (userId, callback) => {
    const q = query(
        collection(db, 'Notifications'),
        where('userId', '==', userId)
    );
    return onSnapshot(q, (snap) => {
        const notifs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        // Sort by createdAt descending on the client
        notifs.sort((a, b) => {
            const tA = a.createdAt?.toMillis?.() || 0;
            const tB = b.createdAt?.toMillis?.() || 0;
            return tB - tA;
        });
        callback(notifs);
    });
};


export const markNotificationRead = async (notifId) => {
    await updateDoc(doc(db, 'Notifications', notifId), { read: true });
};

// Listen for the count of unread notifications
export const subscribeToUnreadNotificationCount = (userId, callback) => {
    const q = query(
        collection(db, 'Notifications'),
        where('userId', '==', userId),
        where('read', '==', false)
    );
    return onSnapshot(q, (snap) => {
        callback(snap.docs.length);
    });
};
