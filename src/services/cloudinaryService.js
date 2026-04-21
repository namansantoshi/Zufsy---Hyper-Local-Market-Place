import { cloudinaryConfig } from '../config/cloudinary';

/**
 * Upload an image to Cloudinary using their REST API
 * @param {string} uri - Local image URI
 * @param {string} folder - Optional folder name
 * @returns {Promise<string>} - The secure URL of the uploaded image
 */
export const uploadImageToCloudinary = async (uri, folder = 'listings') => {
    const data = new FormData();
    
    // In React Native, the file object must have uri, type, and name
    data.append('file', {
        uri: uri,
        type: 'image/jpeg',
        name: `upload_${Date.now()}.jpg`,
    });
    
    data.append('upload_preset', cloudinaryConfig.uploadPreset);
    data.append('api_key', cloudinaryConfig.apiKey);
    
    // Cloudinary folder structure
    if (folder) data.append('folder', folder);

    try {
        const response = await fetch(
            `https://api.cloudinary.com/v1_1/${cloudinaryConfig.cloudName}/image/upload`,
            {
                method: 'POST',
                body: data,
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'multipart/form-data',
                },
            }
        );
        
        const result = await response.json();
        
        if (result.secure_url) {
            return result.secure_url;
        } else {
            console.error('Cloudinary API Error:', result);
            throw new Error(result.error?.message || 'Cloudinary upload failed');
        }
    } catch (error) {
        console.error('Cloudinary Request Error:', error);
        throw error;
    }
};


/**
 * Upload multiple images to Cloudinary
 * @param {string[]} uris - Array of local image URIs
 * @returns {Promise<string[]>} - Array of secure URLs
 */
export const uploadMultipleImagesToCloudinary = async (uris) => {
    const uploadPromises = uris.map(uri => uploadImageToCloudinary(uri));
    return Promise.all(uploadPromises);
};
