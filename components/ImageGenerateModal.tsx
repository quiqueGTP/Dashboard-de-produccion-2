
import React, { useState } from 'react';
import { generateImage } from '../services/geminiService';
import { SparklesIcon, LoadingSpinner } from './icons';

interface ImageGenerateModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (newImageUrl: string) => void;
}

const ImageGenerateModal: React.FC<ImageGenerateModalProps> = ({ isOpen, onClose, onSave }) => {
    const [prompt, setPrompt] = useState('');
    const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleGenerate = async () => {
        if (!prompt) return;
        setIsLoading(true);
        setError(null);
        setGeneratedImageUrl(null);

        try {
            const newImage = await generateImage(prompt);
            setGeneratedImageUrl(newImage);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'An unknown error occurred.');
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSave = () => {
        if (generatedImageUrl) {
            onSave(generatedImageUrl);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
                <header className="p-4 border-b flex justify-between items-center">
                    <h2 className="text-xl font-bold text-gray-800">Generate Image with AI</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800 font-bold text-2xl">&times;</button>
                </header>

                <main className="p-6 flex-1 overflow-y-auto">
                    <div className="w-full h-full min-h-[24rem] flex items-center justify-center bg-gray-100 rounded-md border">
                        {isLoading && (
                            <div className="text-center">
                                <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500 mx-auto"></div>
                                <p className="mt-4 text-gray-600">Generating your image...</p>
                            </div>
                        )}
                        {error && <p className="text-red-500 p-4 text-center">{error}</p>}
                        {generatedImageUrl && <img src={generatedImageUrl} alt="Generated" className="w-full h-auto max-h-[60vh] object-contain rounded-md" />}
                        {!isLoading && !error && !generatedImageUrl && <p className="text-gray-500">Your generated image will appear here</p>}
                    </div>
                </main>

                <footer className="p-4 border-t bg-gray-50">
                    <div className="flex flex-col sm:flex-row gap-4">
                        <input
                            type="text"
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            placeholder="e.g., A cinematic shot of a person on a futuristic street"
                            className="flex-1 p-3 border rounded-md focus:ring-2 focus:ring-blue-500"
                        />
                        <button
                            onClick={handleGenerate}
                            disabled={isLoading || !prompt}
                            className="flex items-center justify-center px-5 py-3 bg-blue-600 text-white font-semibold rounded-md hover:bg-blue-700 disabled:bg-gray-400 transition-colors"
                        >
                            {isLoading ? <LoadingSpinner /> : <SparklesIcon className="w-5 h-5 mr-2" />}
                            Generate
                        </button>
                    </div>
                    <div className="mt-4 flex justify-end">
                        <button onClick={onClose} className="px-5 py-2 mr-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300">Cancel</button>
                        <button
                            onClick={handleSave}
                            disabled={!generatedImageUrl || isLoading}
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

export default ImageGenerateModal;
