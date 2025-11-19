
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProductionPlan, PlanItem, Shot, Break } from '../types';
import ImageEditModal from '../components/ImageEditModal';
import ImageGenerateModal from '../components/ImageGenerateModal';
import { EditIcon, SparklesIcon } from '../components/icons';

const PLAN_KEY = 'productionPlanData';

const PlanningPage: React.FC = () => {
    const [plan, setPlan] = useState<ProductionPlan>({ name: '', shots: [], logo: undefined });
    const [isEditingModalOpen, setIsEditingModalOpen] = useState(false);
    const [isGeneratingModalOpen, setIsGeneratingModalOpen] = useState(false);
    const [activeShot, setActiveShot] = useState<Shot | null>(null);
    const navigate = useNavigate();
    const dragItem = useRef<number | null>(null);
    const dragOverItem = useRef<number | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const savedPlan = localStorage.getItem(PLAN_KEY);
        if (savedPlan) {
            setPlan(JSON.parse(savedPlan));
        } else {
            // Initialize with one empty shot
            setPlan({ name: '', shots: [{ id: crypto.randomUUID(), type: 'shot', name: '', duration: 60, imageRef: '', model: '', action: '', props: '', camera: '' }], logo: undefined });
        }
    }, []);

    const savePlan = useCallback(() => {
        localStorage.setItem(PLAN_KEY, JSON.stringify(plan));
    }, [plan]);
    
    useEffect(() => {
        const debounceSave = setTimeout(() => {
            savePlan();
        }, 500);
        return () => clearTimeout(debounceSave);
    }, [plan, savePlan]);

    const handlePlanChange = (index: number, field: keyof Shot | keyof Break, value: string | number) => {
        const newShots = plan.shots.map((item, i) => {
            if (i === index) {
                return { ...item, [field]: value };
            }
            return item;
        });
        setPlan(p => ({ ...p, shots: newShots }));
    };
    
    const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setPlan(p => ({ ...p, name: e.target.value }));
    };

    const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setPlan(p => ({ ...p, logo: reader.result as string }));
            };
            reader.readAsDataURL(file);
        }
    };

    const removeLogo = () => {
        setPlan(p => ({...p, logo: undefined}));
    };

    const addShot = () => {
        const newShot: Shot = { id: crypto.randomUUID(), type: 'shot', name: '', duration: 60, imageRef: '', model: '', action: '', props: '', camera: '' };
        setPlan(p => ({ ...p, shots: [...p.shots, newShot] }));
    };

    const addBreak = (name: string, duration: number) => {
        const newBreak = { id: crypto.randomUUID(), type: 'break' as const, name, duration };
        setPlan(p => ({ ...p, shots: [...p.shots, newBreak] }));
    };

    const removeItem = (index: number) => {
        const newShots = plan.shots.filter((_, i) => i !== index);
        setPlan(p => ({ ...p, shots: newShots }));
    };

    const startProduction = () => {
        savePlan();
        navigate('/dashboard');
    };
    
    const downloadCSVTemplate = () => {
        const headers = ["TYPE", "NAME", "DURATION(min)", "MODEL/TALENT", "ACTION", "PHOTOREF(URL)", "PROPS/ART", "CAMERA/TECH"];
        const exampleShot = ["SHOT", "Hero Product Shot", "60", "Jane Doe", "Smiling", "https://example.com/photo.jpg", "Red dress", "85mm f1.8"];
        const exampleBreak = ["BREAK", "Lunch", "30", "", "", "", "", ""];
        
        let csv = headers.join(',') + '\n';
        csv += exampleShot.join(',') + '\n';
        csv += exampleBreak.join(',') + '\n';

        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `production_template.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (!window.confirm('Importing a CSV will overwrite your current plan. Are you sure?')) {
            if (event.target) event.target.value = "";
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            const text = e.target?.result;
            if (typeof text === 'string') {
                parseCSVAndUpdatePlan(text);
            }
        };
        reader.readAsText(file);
        if (event.target) event.target.value = "";
    };

    const parseCSVAndUpdatePlan = (csvText: string) => {
        try {
            const lines = csvText.trim().split(/\r?\n/);
            if (lines.length <= 1) {
                alert("CSV file is empty or has only a header.");
                return;
            }

            const newItems: PlanItem[] = [];
            for (let i = 1; i < lines.length; i++) {
                const line = lines[i];
                if (!line.trim()) continue;
                
                const columns = line.split(',').map(col => col.trim().replace(/^"|"$/g, ''));
                const type = columns[0]?.toUpperCase();

                if (type === 'SHOT') {
                    const shot: Shot = {
                        id: crypto.randomUUID(),
                        type: 'shot',
                        name: columns[1] || '',
                        duration: parseInt(columns[2]) || 60,
                        model: columns[3] || '',
                        action: columns[4] || '',
                        imageRef: columns[5] || '',
                        props: columns[6] || '',
                        camera: columns[7] || '',
                    };
                    newItems.push(shot);
                } else if (type === 'BREAK') {
                    const breakItem: Break = {
                        id: crypto.randomUUID(),
                        type: 'break',
                        name: columns[1] || 'Break',
                        duration: parseInt(columns[2]) || 30,
                    };
                    newItems.push(breakItem);
                }
            }
            
            if (newItems.length > 0) {
                setPlan(p => ({ ...p, shots: newItems }));
                alert(`Successfully imported ${newItems.length} items.`);
            } else {
                alert("No valid SHOT or BREAK rows found in the CSV.");
            }
        } catch (error) {
            console.error("Error parsing CSV:", error);
            alert("Failed to parse CSV file. Please check its format.");
        }
    };
    
    const handleDragSort = () => {
        if (dragItem.current === null || dragOverItem.current === null) return;
        const newShots = [...plan.shots];
        const draggedItemContent = newShots.splice(dragItem.current, 1)[0];
        newShots.splice(dragOverItem.current, 0, draggedItemContent);
        dragItem.current = null;
        dragOverItem.current = null;
        setPlan(p => ({ ...p, shots: newShots }));
    };
    
    const openEditModal = (index: number) => {
        const shot = plan.shots[index];
        if (shot.type === 'shot') {
            setActiveShot(shot);
            setIsEditingModalOpen(true);
        }
    };
    
    const openGenerateModal = (index: number) => {
        const shot = plan.shots[index];
        if (shot.type === 'shot') {
            setActiveShot(shot);
            setIsGeneratingModalOpen(true);
        }
    };

    const handleSaveImage = (newImageUrl: string) => {
        if (!activeShot) return;
        const shotIndex = plan.shots.findIndex(s => s.id === activeShot.id);
        if (shotIndex > -1) {
            handlePlanChange(shotIndex, 'imageRef', newImageUrl);
        }
        setIsEditingModalOpen(false);
        setIsGeneratingModalOpen(false);
        setActiveShot(null);
    };

    return (
        <div className="p-4 sm:p-6 lg:p-8 bg-gray-50 min-h-screen">
            <h1 className="text-3xl font-bold text-gray-800 border-b-2 border-blue-500 pb-2 mb-6">🎬 Production Plan</h1>

            <div className="mb-6 p-4 border rounded-lg bg-white shadow-sm flex flex-wrap items-center justify-between gap-4">
                <div className="flex-1 min-w-[300px]">
                    <label htmlFor="production-name" className="block font-bold text-gray-700 mb-1">Production Name:</label>
                    <input 
                        type="text" 
                        id="production-name" 
                        placeholder="e.g., Winter Campaign 2025 - Day 1" 
                        value={plan.name} 
                        onChange={handleNameChange} 
                        className="p-2 border border-gray-300 rounded-md w-full"
                    />
                </div>

                <div className="flex items-center gap-4">
                    {plan.logo && (
                        <div className="text-center">
                            <img src={plan.logo} alt="Production Logo" className="max-h-16 border p-1 rounded-md bg-gray-50" />
                            <button onClick={removeLogo} className="text-xs text-red-500 hover:underline mt-1">Remove</button>
                        </div>
                    )}
                    <div>
                        <label htmlFor="logo-upload" className="cursor-pointer px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300 transition-colors text-sm font-semibold">
                            {plan.logo ? 'Change Logo' : 'Upload Logo'}
                        </label>
                        <input type="file" id="logo-upload" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                    </div>
                </div>
            </div>

            <div className="overflow-x-auto bg-white rounded-lg shadow">
                <table className="w-full min-w-[1200px]">
                    <thead className="bg-blue-600 text-white">
                        <tr>
                            <th className="p-3 text-left w-16">No.</th>
                            <th className="p-3 text-left">Shot Name</th>
                            <th className="p-3 text-left w-1/4">Photo Reference (URL)</th>
                            <th className="p-3 text-left w-28">Duration (min)</th>
                            <th className="p-3 text-left">Model/Talent</th>
                            <th className="p-3 text-left">Action</th>
                            <th className="p-3 text-left">Props/Art</th>
                            <th className="p-3 text-left">Camera</th>
                            <th className="p-3 text-left w-20"></th>
                        </tr>
                    </thead>
                    <tbody id="shot-body">
                        {plan.shots.map((item, index) => (
                            item.type === 'shot' ? (
                                <tr key={item.id} draggable onDragStart={() => dragItem.current = index} onDragEnter={() => dragOverItem.current = index} onDragEnd={handleDragSort} onDragOver={(e) => e.preventDefault()} className="shot-row border-b hover:bg-gray-50 cursor-move">
                                    <td className="p-2 font-semibold text-gray-600 text-center">{index + 1}</td>
                                    <td className="p-2"><input type="text" placeholder="e.g. Hero Product Shot" value={item.name} onChange={(e) => handlePlanChange(index, 'name', e.target.value)} className="p-2 border rounded w-full"/></td>
                                    <td className="p-2">
                                        <div className="flex items-center gap-1">
                                            <input type="text" placeholder="Image URL or Generate one" value={item.imageRef} onChange={(e) => handlePlanChange(index, 'imageRef', e.target.value)} className="p-2 border rounded w-full"/>
                                            <button onClick={() => openGenerateModal(index)} title="Generate Image with AI" className="p-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"><SparklesIcon className="w-5 h-5"/></button>
                                            <button onClick={() => openEditModal(index)} title="Edit Image with AI" disabled={!item.imageRef} className="p-2 bg-purple-500 text-white rounded hover:bg-purple-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"><EditIcon className="w-5 h-5"/></button>
                                        </div>
                                    </td>
                                    <td className="p-2"><input type="number" value={item.duration} onChange={(e) => handlePlanChange(index, 'duration', parseInt(e.target.value) || 0)} className="p-2 border rounded w-full"/></td>
                                    <td className="p-2"><input type="text" placeholder="e.g., John Doe" value={item.model} onChange={(e) => handlePlanChange(index, 'model', e.target.value)} className="p-2 border rounded w-full"/></td>
                                    <td className="p-2"><input type="text" placeholder="e.g., Walking, Laughing" value={item.action} onChange={(e) => handlePlanChange(index, 'action', e.target.value)} className="p-2 border rounded w-full"/></td>
                                    <td className="p-2"><input type="text" placeholder="Costume, props..." value={item.props} onChange={(e) => handlePlanChange(index, 'props', e.target.value)} className="p-2 border rounded w-full"/></td>
                                    <td className="p-2"><input type="text" placeholder="Lens, angle..." value={item.camera} onChange={(e) => handlePlanChange(index, 'camera', e.target.value)} className="p-2 border rounded w-full"/></td>
                                    <td className="p-2 text-center"><button onClick={() => removeItem(index)} className="text-red-500 hover:text-red-700 font-bold">X</button></td>
                                </tr>
                            ) : (
                                <tr key={item.id} draggable onDragStart={() => dragItem.current = index} onDragEnter={() => dragOverItem.current = index} onDragEnd={handleDragSort} onDragOver={(e) => e.preventDefault()} className="break-row border-b bg-green-100 hover:bg-green-200 cursor-move">
                                    <td className="p-2 font-bold text-green-800 text-center">BREAK</td>
                                    <td colSpan={5} className="p-2 text-center font-bold text-green-800">{item.name.toUpperCase()}</td>
                                    <td className="p-2"><input type="number" value={item.duration} onChange={(e) => handlePlanChange(index, 'duration', parseInt(e.target.value) || 0)} className="p-2 border rounded w-full"/></td>
                                    <td></td>
                                    <td className="p-2 text-center"><button onClick={() => removeItem(index)} className="text-red-500 hover:text-red-700 font-bold">X</button></td>
                                </tr>
                            )
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="mt-4 space-x-2">
                <button onClick={addShot} className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 transition-colors">+ Add Shot</button>
                <button onClick={() => addBreak('Breakfast', 30)} className="px-4 py-2 bg-yellow-500 text-white rounded hover:bg-yellow-600 transition-colors">☕ Add Breakfast</button>
                <button onClick={() => addBreak('Lunch', 60)} className="px-4 py-2 bg-yellow-500 text-white rounded hover:bg-yellow-600 transition-colors">🍽️ Add Lunch</button>
                <button onClick={() => addBreak('Dinner', 60)} className="px-4 py-2 bg-yellow-500 text-white rounded hover:bg-yellow-600 transition-colors">🌙 Add Dinner</button>
            </div>
            
            <div className="mt-8 pt-6 border-t flex flex-wrap gap-4 items-center">
                <button onClick={startProduction} className="px-6 py-3 bg-red-500 text-white rounded hover:bg-red-600 transition-colors font-bold">🚀 START LIVE TRACKING</button>
                <button onClick={downloadCSVTemplate} className="px-6 py-3 bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors font-semibold">📄 Download Template</button>
                <button onClick={handleImportClick} className="px-6 py-3 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition-colors font-semibold">📂 Import from CSV</button>
            </div>
            
            <div className="mt-8 mb-6 p-4 border-l-4 border-blue-500 bg-blue-50 rounded-lg shadow-sm">
                <h2 className="text-xl font-bold text-gray-800 mb-2">💡 Instructions for Use</h2>
                <ul className="list-disc list-inside space-y-2 text-gray-700">
                    <li>
                        <strong>Image Hosting:</strong> For photo references, you must first upload your image to a public hosting service. We recommend{' '}
                        <a href="https://imgur.com/upload" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline font-semibold">
                            Imgur
                        </a>. After uploading, copy the "Direct Link" and paste it into the URL field.
                    </li>
                    <li>
                        <strong>AI Image Generation:</strong> Click the ✨ icon to generate a new image from a text prompt.
                    </li>
                    <li>
                        <strong>AI Image Editor:</strong> Once an image URL is present, click the 🎨 icon to open the AI editor and modify it with text prompts.
                    </li>
                    <li>
                        <strong>Reorder Shots:</strong> Simply click and drag any row (shots or breaks) to change the production order.
                    </li>
                     <li>
                        <strong>CSV Management:</strong> Use "Download Template" to get a pre-formatted CSV. Fill it out, then use "Import from CSV" to load your entire plan at once.
                    </li>
                </ul>
            </div>

            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".csv" />
            
            {activeShot && (
                <ImageEditModal 
                    isOpen={isEditingModalOpen}
                    onClose={() => setIsEditingModalOpen(false)}
                    imageUrl={activeShot.imageRef}
                    onSave={handleSaveImage}
                />
            )}
            {activeShot && (
                 <ImageGenerateModal 
                    isOpen={isGeneratingModalOpen}
                    onClose={() => setIsGeneratingModalOpen(false)}
                    onSave={handleSaveImage}
                />
            )}
        </div>
    );
};

export default PlanningPage;
