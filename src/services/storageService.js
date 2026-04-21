import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../config/firebase';

/**
 * Upload a local image URI to Firebase Storage
 * @param {string} uri - Local file URI from expo-image-picker
 * @param {string} path - Storage path (e.g. 'listings/image.jpg')
 * @returns {Promise<string>} - Public URL of uploaded image
 */
export const uploadImage = async (uri, path) => {
    try {
        // Convert URI to Blob using XMLHttpRequest (more reliable in RN than fetch)
        const blob = await new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.onload = function () {
                resolve(xhr.response);
            };
            xhr.onerror = function (e) {
                console.error('XHR Error:', e);
                reject(new TypeError("Network request failed"));
            };
            xhr.responseType = "blob";
            xhr.open("GET", uri, true);
            xhr.send(null);
        });

        const storageRef = ref(storage, path);
        await uploadBytes(storageRef, blob);
        
        // Finalize: Close/Revoke blob if possible (Blob.close doesn't exist in all environments)
        // return await getDownloadURL(storageRef);
        const url = await getDownloadURL(storageRef);
        return url;
    } catch (error) {
        console.error('Firebase Storage upload error:', error);
        throw error;
    }
};


/**
 * Upload multiple images
 * @param {string[]} uris - Array of local image URIs
 * @param {string} folder - Storage folder name
 * @returns {Promise<string[]>} - Array of public URLs
 */
export const uploadMultipleImages = async (uris, folder = 'listings') => {
    const uploads = uris.map((uri, index) => {
        const filename = `${Date.now()}_${index}.jpg`;
        return uploadImage(uri, `${folder}/${filename}`);
    });
    return Promise.all(uploads);
};
