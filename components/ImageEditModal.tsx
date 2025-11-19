
import React, { useState, useEffect, useCallback } from 'react';
import { editImage, urlToBase64 } from '../services/geminiService';
import { EditIcon, LoadingSpinner } from './icons';

interface ImageEditModalProps {
    isOpen: boolean;
    onClose: () => void;
    imageUrl: string;
    onSave: (newImageUrl: string) => void;
}

const ImageEditModal: React.FC<ImageEditModalProps> = ({ isOpen, onClose, imageUrl, onSave }) => {
    const [prompt, setPrompt] = useState('');
    const [editedImageUrl, setEditedImageUrl] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (isOpen) {
            setEditedImageUrl(null);
            setPrompt('');
            setError(null);
        }
    }, [isOpen]);

    const handleEdit = useCallback(async () => {
        if (!prompt || !imageUrl) return;
        setIsLoading(true);
        setError(null);
        setEditedImageUrl(null);

        try {
            let base64Data: string;
            let mimeType: string;
            
            if (imageUrl.startsWith('data:image')) {
                const parts = imageUrl.split(';base64,');
                mimeType = parts[0].split(':')[1];
                base64Data = parts[1];
            } else {
                const result = await urlToBase64(imageUrl);
                base64Data = result.base64;
                mimeType = result.mimeType;
            }

            const newImage = await editImage(base64Data, mimeType, prompt);
            setEditedImageUrl(newImage);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'An unknown error occurred.');
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    }, [prompt, imageUrl]);

    const handleSave = () => {
        if (editedImageUrl) {
            onSave(editedImageUrl);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
                <header className="p-4 border-b flex justify-between items-center">
                    <h2 className="text-xl font-bold text-gray-800">Edit Image with AI</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800 font-bold text-2xl">&times;</button>
                </header>

                <main className="p-6 flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="flex flex-col items-center">
                        <h3 className="text-lg font-semibold mb-2 text-gray-700">Original</h3>
                        <img src={imageUrl} alt="Original" className="w-full h-auto max-h-96 object-contain rounded-md border" />
                    </div>
                    <div className="flex flex-col items-center">
                        <h3 className="text-lg font-semibold mb-2 text-gray-700">Edited</h3>
                        <div className="w-full h-full min-h-[24rem] flex items-center justify-center bg-gray-100 rounded-md border">
                            {isLoading && (
                                <div className="text-center">
                                    <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-purple-500 mx-auto"></div>
                                    <p className="mt-4 text-gray-600">Generating your image...</p>
                                </div>
                            )}
                            {error && <p className="text-red-500 p-4 text-center">{error}</p>}
                            {editedImageUrl && <img src={editedImageUrl} alt="Edited" className="w-full h-auto max-h-96 object-contain rounded-md" />}
                            {!isLoading && !error && !editedImageUrl && <p className="text-gray-500">Your edited image will appear here</p>}
                        </div>
                    </div>
                </main>

                <footer className="p-4 border-t bg-gray-50">
                    <div className="flex flex-col sm:flex-row gap-4">
                        <input
                            type="text"
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            placeholder="e.g., Add a retro filter, remove the person in the background"
                            className="flex-1 p-3 border rounded-md focus:ring-2 focus:ring-purple-500"
                        />
                        <button
                            onClick={handleEdit}
                            disabled={isLoading || !prompt}
                            className="flex items-center justify-center px-5 py-3 bg-purple-600 text-white font-semibold rounded-md hover:bg-purple-700 disabled:bg-gray-400 transition-colors"
                        >
                            {isLoading ? <LoadingSpinner /> : <EditIcon className="w-5 h-5 mr-2" />}
                            Generate Edit
                        </button>
                    </div>
                    <div className="mt-4 flex justify-end">
                        <button onClick={onClose} className="px-5 py-2 mr-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300">Cancel</button>
                        <button
                            onClick={handleSave}
                            disabled={!editedImageUrl || isLoading}
                            className="px-5 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:bg-gray-400"
                        >
                            Save & Apply
                        </button>
                    </div>
                </footer>
            </div>
        </div>
    );
};

export default ImageEditModal;
