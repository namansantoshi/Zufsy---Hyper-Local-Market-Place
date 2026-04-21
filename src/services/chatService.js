import {
    collection,
    addDoc,
    query,
    where,
    orderBy,
    onSnapshot,
    serverTimestamp,
    doc,
    getDoc,
    getDocs,
    updateDoc,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { createNotification } from './notificationService';


// Get or create a chat between two users for a listing
export const getOrCreateChat = async (buyerId, sellerId, listingId) => {
    const participants = [buyerId, sellerId].sort();
    const q = query(
        collection(db, 'Chats'),
        where('participants', '==', participants),
        where('listingId', '==', listingId)
    );
    const snap = await getDocs(q);
    if (!snap.empty) return snap.docs[0].id;

    const ref = await addDoc(collection(db, 'Chats'), {
        participants,
        listingId,
        lastMessage: '',
        unreadBy: [], // Array of user IDs who haven't read the chat
        updatedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
    });

    return ref.id;
};

// Get all chats for a user
export const subscribeToUserChats = (userId, callback) => {
    const q = query(
        collection(db, 'Chats'),
        where('participants', 'array-contains', userId)
    );
    return onSnapshot(q, (snap) => {
        const chats = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        // Sort by updatedAt descending
        chats.sort((a, b) => {
            const tA = a.updatedAt?.toMillis?.() || 0;
            const tB = b.updatedAt?.toMillis?.() || 0;
            return tB - tA;
        });
        callback(chats);
    });
};


// Subscribe to messages in a chat
export const subscribeToMessages = (chatId, callback) => {
    const q = query(
        collection(db, 'Messages'),
        where('chatId', '==', chatId)
    );
    return onSnapshot(q, (snap) => {
        const messages = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        // Sort by timestamp ascending
        messages.sort((a, b) => {
            const tA = a.timestamp?.toMillis?.() || 0;
            const tB = b.timestamp?.toMillis?.() || 0;
            return tA - tB;
        });
        callback(messages);
    });
};


// Send a message
export const sendMessage = async (chatId, senderId, text) => {
    // 1. Save the message
    await addDoc(collection(db, 'Messages'), {
        chatId,
        senderId,
        text,
        timestamp: serverTimestamp(),
    });

    // 2. Update chat metadata and track unread status
    const chatDoc = await getDoc(doc(db, 'Chats', chatId));
    const chatData = chatDoc.data();
    const participants = chatData.participants || [];
    const recipientId = participants.find(id => id !== senderId);

    await updateDoc(doc(db, 'Chats', chatId), {
        lastMessage: text,
        lastSenderId: senderId,
        updatedAt: serverTimestamp(),
        unreadBy: [recipientId] // Currently only simple tracking for last unread state
    });

    // 3. Create a system notification for the recipient
    if (recipientId) {
        const senderProfile = await getDoc(doc(db, 'Users', senderId));
        const senderData = senderProfile.exists() ? senderProfile.data() : { name: 'Someone' };
        
        await createNotification(
            recipientId, 
            'message', 
            `💬 ${senderData.name} sent you a message: "${text.substring(0, 30)}${text.length > 30 ? '...' : ''}"`,
            { 
                chatId, 
                otherUser: { uid: senderId, name: senderData.name, photoURL: senderData.photoURL },
                listingId: chatData.listingId 
            }
        );
    }
};

// Mark a chat as read by a specific user
export const markChatAsRead = async (chatId, userId) => {
    const chatDoc = await getDoc(doc(db, 'Chats', chatId));
    if (!chatDoc.exists()) return;
    
    const unreadBy = chatDoc.data().unreadBy || [];
    if (unreadBy.includes(userId)) {
        await updateDoc(doc(db, 'Chats', chatId), {
            unreadBy: unreadBy.filter(id => id !== userId)
        });
    }
};

// Listen for the count of chats that are unread by the current user
export const subscribeToUnreadChatCount = (userId, callback) => {
    const q = query(
        collection(db, 'Chats'),
        where('unreadBy', 'array-contains', userId)
    );
    return onSnapshot(q, (snap) => {
        callback(snap.docs.length);
    });
};



