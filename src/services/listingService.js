import {
    collection,
    doc,
    addDoc,
    getDoc,
    getDocs,
    updateDoc,
    deleteDoc,
    query,
    where,
    orderBy,
    serverTimestamp,
    onSnapshot,
    limit,
} from 'firebase/firestore';
import { db } from '../config/firebase';

// ─── LISTINGS ────────────────────────────────────────────────────────────────

export const createListing = async (listingData) => {
    const ref = await addDoc(collection(db, 'Listings'), {
        ...listingData,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    });
    return ref.id;
};

export const getListings = async ({ campus = null, category = null, status = 'active', limitCount = 30 } = {}) => {
    let q = collection(db, 'Listings');
    const constraints = [where('status', '==', status), limit(limitCount)];
    if (campus) constraints.push(where('campus', '==', campus));
    if (category) constraints.push(where('category', '==', category));
    const snap = await getDocs(query(q, ...constraints));
    const listings = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    // Sort on client
    listings.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
    return listings;
};


export const getListingById = async (id) => {
    const snap = await getDoc(doc(db, 'Listings', id));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
};

export const getListingsBySeller = async (sellerId) => {
    const q = query(collection(db, 'Listings'), where('sellerId', '==', sellerId));
    const snap = await getDocs(q);
    const results = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    results.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
    return results;
};


export const updateListing = async (id, data) => {
    await updateDoc(doc(db, 'Listings', id), { ...data, updatedAt: serverTimestamp() });
};

export const deleteListing = async (id) => {
    await deleteDoc(doc(db, 'Listings', id));
};

export const getPendingListings = async () => {
    const q = query(collection(db, 'Listings'), where('status', '==', 'pending'));
    const snap = await getDocs(q);
    const results = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    results.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
    return results;
};


export const subscribeToListings = (campus, callback) => {
    // Only filter by status to avoid index requirement for simple home screen load
    const q = query(
        collection(db, 'Listings'),
        where('status', '==', 'active'),
        limit(50)
    );
    return onSnapshot(q, (snap) => {
        const listings = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        // Sort in JS instead to avoid composite index requirement
        listings.sort((a, b) => {
            const dateA = a.createdAt?.toMillis?.() || 0;
            const dateB = b.createdAt?.toMillis?.() || 0;
            return dateB - dateA;
        });
        callback(listings);
    });
};


// ─── SEARCH ──────────────────────────────────────────────────────────────────

export const searchListings = ({ searchText = '', category = null, minPrice = 0, maxPrice = 999999, condition = null, campus = null }) => {
    return new Promise((resolve, reject) => {
        // Match the HomeScreen query EXACTLY so Firestore resolves instantly from local cache memory
        const q = query(
            collection(db, 'Listings'),
            where('status', '==', 'active'),
            orderBy('createdAt', 'desc'),
            limit(50)
        );


        const unsubscribe = onSnapshot(q, (snap) => {
            unsubscribe(); // Detach immediately after first cache/server response
            let results = snap.docs.map(d => ({ id: d.id, ...d.data() }));

            // Common synonym map to improve search results
            const synMap = {
                'laptop': ['macbook', 'pc', 'computer', 'thinkpad'],
                'macbook': ['laptop', 'apple'],
                'phone': ['mobile', 'smartphone', 'iphone', 'android', 'cell'],
                'book': ['textbook', 'novel', 'guide', 'notes'],
                'shoes': ['sneakers', 'kicks', 'boots', 'footwear'],
                'tshirt': ['tee', 'shirt', 'top'],
            };

            // Client-side filters for categories, price range, condition, and text search
            results = results.filter(item => {
                if (item.status !== 'active') return false;
                if (campus && item.campus !== campus) return false;
                if (category && item.category !== category) return false;
                if (condition && item.condition !== condition) return false;

                const price = parseFloat(item.price) || 0;
                
                let matchesText = true;
                if (searchText) {
                    const queryRaw = searchText.toLowerCase().trim();
                    // Get base search word + any synonyms
                    const searchTerms = [queryRaw, ...(synMap[queryRaw] || [])];
                    
                    const titleLower = item.title?.toLowerCase() || '';
                    const descLower = item.description?.toLowerCase() || '';
                    
                    // Check if ANY of the search terms match title or description
                    matchesText = searchTerms.some(term => titleLower.includes(term) || descLower.includes(term));
                }

                return price >= minPrice && price <= maxPrice && matchesText;
            });

            // Sort by createdAt desc
            results.sort((a, b) => {
                const tA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
                const tB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
                return tB - tA;
            });

            resolve(results);
        }, (error) => {
            reject(error);
        });
    });
};
