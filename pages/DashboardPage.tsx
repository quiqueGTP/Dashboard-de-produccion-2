
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProductionPlan, PlanItem, ProgressState, Shot } from '../types';

const PLAN_KEY = 'productionPlanData';
const PROGRESS_KEY = 'productionProgressState';

const DashboardPage: React.FC = () => {
    const [plan, setPlan] = useState<ProductionPlan | null>(null);
    const [progress, setProgress] = useState<ProgressState>({ currentShotIndex: 0, totalTimeAdjustment: 0, currentShotStartTime: Date.now() });
    const [currentTime, setCurrentTime] = useState(new Date());
    const [timerDisplay, setTimerDisplay] = useState("00:00");
    const [timerColor, setTimerColor] = useState("text-white");
    const [isImageModalOpen, setIsImageModalOpen] = useState(false);
    const navigate = useNavigate();

    const timerIntervalRef = useRef<number | null>(null);
    const dragItem = useRef<number | null>(null);
    const dragOverItem = useRef<number | null>(null);

    const persistProgress = useCallback((newProgress: ProgressState) => {
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(newProgress));
    }, []);

    const persistPlan = useCallback((newPlan: ProductionPlan) => {
        localStorage.setItem(PLAN_KEY, JSON.stringify(newPlan));
    }, []);

    useEffect(() => {
        const loadedPlan = localStorage.getItem(PLAN_KEY);
        if (!loadedPlan) {
            alert('ERROR: No plan found. Please return to the planning screen.');
            navigate('/');
            return;
        }
        setPlan(JSON.parse(loadedPlan));

        const loadedProgress = localStorage.getItem(PROGRESS_KEY);
        if (loadedProgress) {
            setProgress(JSON.parse(loadedProgress));
        } else {
            const initialProgress = { currentShotIndex: 0, totalTimeAdjustment: 0, currentShotStartTime: Date.now() };
            setProgress(initialProgress);
            persistProgress(initialProgress);
        }

        const clockInterval = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(clockInterval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [navigate]);

    const startShotTimer = useCallback(() => {
        if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
        if (!plan || progress.currentShotIndex >= plan.shots.length) return;

        const currentShot = plan.shots[progress.currentShotIndex];
        const assignedDurationMs = (currentShot.duration || 0) * 60 * 1000;

        timerIntervalRef.current = window.setInterval(() => {
            const elapsedTimeMs = Date.now() - progress.currentShotStartTime;
            const remainingTimeMs = assignedDurationMs - elapsedTimeMs;

            const seconds = Math.abs(Math.floor((remainingTimeMs / 1000) % 60));
            const minutes = Math.abs(Math.floor(remainingTimeMs / (1000 * 60)));

            let display = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            
            if (remainingTimeMs >= 0) {
                setTimerDisplay(display);
                setTimerColor('text-white');
            } else {
                setTimerDisplay(`+${display}`);
                if (Math.abs(remainingTimeMs) > 10 * 60 * 1000) {
                    setTimerColor('text-red-500');
                } else {
                    setTimerColor('text-yellow-400');
                }
            }
        }, 1000);
    }, [plan, progress.currentShotIndex, progress.currentShotStartTime]);
    
    useEffect(() => {
        startShotTimer();
        return () => {
            if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
        };
    }, [startShotTimer]);
    
    const advanceToNextShot = useCallback((newPlan?: ProductionPlan) => {
        const targetPlan = newPlan || plan;
        if (!targetPlan) return;

        const newIndex = progress.currentShotIndex + 1;
        const newProgress = {
            ...progress,
            currentShotIndex: newIndex,
            currentShotStartTime: Date.now()
        };

        if (newIndex < targetPlan.shots.length) {
            setProgress(newProgress);
            persistProgress(newProgress);
            if (newPlan) persistPlan(newPlan);
        } else {
            setProgress({ ...newProgress, currentShotStartTime: 0 }); // End of shoot
            localStorage.removeItem(PROGRESS_KEY);
        }
    }, [plan, progress, persistProgress, persistPlan]);

    const handleShotCompletion = useCallback(() => {
        if (!plan || progress.currentShotIndex >= plan.shots.length) return;

        const currentShot = plan.shots[progress.currentShotIndex];
        const assignedDurationMs = (currentShot.duration || 0) * 60 * 1000;
        const actualDurationMs = Date.now() - progress.currentShotStartTime;
        const timeDeviationMs = actualDurationMs - assignedDurationMs;
        const timeDeviationMinutes = Math.round(timeDeviationMs / (60 * 1000));
        
        setProgress(prev => {
            const newProgress = { ...prev, totalTimeAdjustment: prev.totalTimeAdjustment + timeDeviationMinutes };
            persistProgress(newProgress);
            return newProgress;
        });
        
        advanceToNextShot();
    }, [plan, progress, advanceToNextShot, persistProgress]);

    const handleSkipShot = useCallback(() => {
        if (!plan || progress.currentShotIndex >= plan.shots.length) return;
        
        const newShots = [...plan.shots];
        const skippedShot = newShots.splice(progress.currentShotIndex, 1)[0];
        newShots.push(skippedShot);
        
        const newPlan = { ...plan, shots: newShots };
        setPlan(newPlan);
        
        advanceToNextShot(newPlan); // Pass the new plan to persist it
    }, [plan, progress, advanceToNextShot]);
    
    const handleUpcomingShotClick = (upcomingShotFullIndex: number) => {
        if (!plan || upcomingShotFullIndex >= plan.shots.length) return;

        const currentShotIndex = progress.currentShotIndex;
        if (currentShotIndex === upcomingShotFullIndex) return;

        const newShots = [...plan.shots];
        // Swap the current shot with the clicked upcoming shot
        [newShots[currentShotIndex], newShots[upcomingShotFullIndex]] = [newShots[upcomingShotFullIndex], newShots[currentShotIndex]];

        const newPlan = { ...plan, shots: newShots };
        setPlan(newPlan);
        persistPlan(newPlan);

        // Reset timer for the new current shot
        const newProgress = { ...progress, currentShotStartTime: Date.now() };
        setProgress(newProgress);
        persistProgress(newProgress);
    };

    const handleDragSort = () => {
        if (!plan || dragItem.current === null || dragOverItem.current === null) return;
        const upcomingShots = plan.shots.slice(progress.currentShotIndex + 1);
        const draggedItemContent = upcomingShots.splice(dragItem.current, 1)[0];
        upcomingShots.splice(dragOverItem.current, 0, draggedItemContent);

        const newShots = [
            ...plan.shots.slice(0, progress.currentShotIndex + 1),
            ...upcomingShots
        ];
        
        const newPlan = { ...plan, shots: newShots };
        setPlan(newPlan);
        persistPlan(newPlan);

        dragItem.current = null;
        dragOverItem.current = null;
    };

    const currentShot = plan ? plan.shots[progress.currentShotIndex] : null;
    const isFinished = plan && progress.currentShotIndex >= plan.shots.length;

    const wrapTime = React.useMemo(() => {
        if (!plan) return "--:--";
        let remainingDurationMinutes = 0;
        for (let i = progress.currentShotIndex; i < plan.shots.length; i++) {
            remainingDurationMinutes += plan.shots[i].duration || 0;
        }
        const adjustedRemainingMs = (remainingDurationMinutes * 60 * 1000) + (progress.totalTimeAdjustment * 60 * 1000);
        return new Date(Date.now() + adjustedRemainingMs).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    }, [plan, progress.currentShotIndex, progress.totalTimeAdjustment]);

    const idealEndTime = React.useMemo(() => {
        if (!currentShot) return '--:--';
        const assignedDurationMs = (currentShot.duration || 0) * 60 * 1000;
        return new Date(progress.currentShotStartTime + assignedDurationMs).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    }, [currentShot, progress.currentShotStartTime]);

    return (
        <div className="bg-[#1c2833] text-white min-h-screen flex flex-col p-4 md:p-6">
            <header className="flex flex-col md:flex-row justify-between items-center pb-4 border-b-2 border-blue-500 gap-4">
                <h1 className="text-3xl md:text-4xl font-bold text-yellow-500 mb-2 md:mb-0 text-center md:text-left">{plan?.name || "Loading Production..."}</h1>
                <div className="flex items-center gap-4">
                    {plan?.logo && (
                        <img src={plan.logo} alt="Production Logo" className="max-h-16 max-w-48 object-contain" />
                    )}
                    <div className="text-right">
                        <div className="text-4xl md:text-5xl font-light">{currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}</div>
                        <div className="text-lg md:text-xl text-green-400">Estimated Wrap: <strong>{wrapTime}</strong></div>
                    </div>
                </div>
            </header>

            <main className="flex-1 flex flex-col lg:flex-row gap-6 mt-6">
                <section className="flex-[2] bg-[#2c3e50] p-6 rounded-lg shadow-lg flex flex-col">
                    {isFinished ? (
                        <div className="flex-1 flex flex-col justify-center items-center">
                            <h2 className="text-5xl font-bold text-center">END OF SHOOT 🎉</h2>
                            <p className="text-2xl mt-4">¡WRAP!</p>
                        </div>
                    ) : currentShot && plan ? (
                        <>
                            <h2 className={`text-3xl font-bold mb-4 ${currentShot.type === 'break' ? 'text-yellow-400' : 'text-blue-400'}`}>
                                {currentShot.type === 'break' 
                                    ? `BREAK: ${currentShot.name.toUpperCase()}` 
                                    : `SHOT #${plan.shots.findIndex(s => s.id === currentShot.id) + 1} ${currentShot.name ? `(${currentShot.name})` : ''}`}
                            </h2>

                            {currentShot.type === 'shot' && currentShot.imageRef && (
                                <img 
                                    src={currentShot.imageRef} 
                                    alt="Shot Reference" 
                                    className="max-w-full h-auto max-h-64 object-contain rounded-md mb-4 self-center cursor-pointer hover:opacity-80 transition-opacity"
                                    onClick={() => setIsImageModalOpen(true)}
                                />
                            )}
                            
                            <div className="grid grid-cols-2 gap-4 mb-4">
                                <div className="bg-[#1a232b] p-3 rounded text-center">
                                    <h3 className="text-sm text-gray-400">Assigned Duration</h3>
                                    <p className="text-lg font-bold">{currentShot.duration} min</p>
                                </div>
                                <div className="bg-[#1a232b] p-3 rounded text-center">
                                    <h3 className="text-sm text-gray-400">Ideal End Time</h3>
                                    <p className="text-lg font-bold">{idealEndTime}</p>
                                </div>
                            </div>
                            
                            <div id="countdown-timer" className={`text-8xl font-bold text-center my-4 p-4 bg-gray-800 rounded-lg ${timerColor}`}>{timerDisplay}</div>

                            <div className="bg-[#3c4f64] p-4 rounded-lg mb-6">
                                {currentShot.type === 'shot' ? (
                                    <>
                                        <p><strong>Model/Talent:</strong> {currentShot.model || 'N/A'}</p>
                                        <p><strong>Action:</strong> {currentShot.action || 'N/A'}</p>
                                        <p><strong>Props:</strong> {currentShot.props || 'N/A'}</p>
                                        <p><strong>Camera:</strong> {currentShot.camera || 'N/A'}</p>
                                    </>
                                ) : (
                                    <p className="text-center font-semibold text-lg">Enjoy your break!</p>
                                )}
                            </div>

                            <div className="mt-auto flex flex-col sm:flex-row gap-4">
                                <button onClick={handleSkipShot} className="flex-1 p-4 text-xl bg-gray-600 rounded-lg hover:bg-gray-700 transition-colors">⏩ Skip Shot</button>
                                <button onClick={handleShotCompletion} className={`flex-1 p-4 text-xl rounded-lg transition-colors ${currentShot.type === 'break' ? 'bg-yellow-500 hover:bg-yellow-600' : 'bg-green-500 hover:bg-green-600'}`}>
                                    {currentShot.type === 'break' ? `✅ End Break` : '✅ Complete Shot'}
                                </button>
                            </div>
                        </>
                    ) : <p>Loading shot...</p>}
                </section>

                <section className="flex-1 bg-[#34495e] p-6 rounded-lg shadow-lg">
                    <h2 className="text-2xl font-bold mb-4">Upcoming Shots</h2>
                    <div className="flex flex-col gap-3">
                        {plan?.shots.slice(progress.currentShotIndex + 1).map((item, index) => {
                             const fullIndex = progress.currentShotIndex + 1 + index;
                             const shot = item as Shot; // Cast to Shot to access name property
                             return (
                                <div 
                                    key={item.id} 
                                    className="next-shot-card bg-[#49637c] p-4 rounded-lg cursor-pointer hover:bg-[#5a738c] transition-colors"
                                    draggable
                                    onDragStart={() => dragItem.current = index}
                                    onDragEnter={() => dragOverItem.current = index}
                                    onDragEnd={handleDragSort}
                                    onDragOver={(e) => e.preventDefault()}
                                    onClick={() => handleUpcomingShotClick(fullIndex)}
                                >
                                    {item.type === 'break' ? (
                                        <>
                                            <strong className="text-yellow-400">BREAK: {item.name}</strong><br/>
                                            <small>{item.duration} min</small>
                                        </>
                                    ) : (
                                        <>
                                            <strong>Shot #{plan.shots.findIndex(s => s.id === item.id) + 1}{shot.name ? `: ${shot.name}`: ''}</strong><br/>
                                            <small>Model: {shot.model || 'N/A'} | Action: {shot.action || 'N/A'}</small>
                                        </>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </section>
            </main>

            {isImageModalOpen && currentShot && currentShot.type === 'shot' && currentShot.imageRef && (
                <div 
                    className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4"
                    onClick={() => setIsImageModalOpen(false)}
                >
                    <img 
                        src={currentShot.imageRef} 
                        alt="Enlarged Shot Reference" 
                        className="max-w-full max-h-full object-contain"
                    />
                    <button 
                        className="absolute top-4 right-4 text-white text-5xl font-bold leading-none hover:text-gray-300"
                    >
                        &times;
                    </button>
                </div>
            )}
        </div>
    );
};

export default DashboardPage;