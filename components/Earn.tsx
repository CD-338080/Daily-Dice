'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Image from 'next/image';
import { useGameStore } from '@/utils/game-mechanics';
import { capitalizeFirstLetter, formatNumber, triggerHapticFeedback } from '@/utils/ui';
import { imageMap, usdtTrc20 } from '@/images';
import Time from '@/icons/Time';
import TaskPopup from './popups/TaskPopup';
import { Task } from '@/utils/types';

function UsdtIcon({ size = 24 }: { size?: number }) {
  return (
    <span className="relative inline-block shrink-0" style={{ width: size, height: size }}>
      <Image src={usdtTrc20} alt="USDT" fill className="object-contain" />
    </span>
  );
}

const TaskSkeleton = () => (
  <div className="space-y-6 animate-pulse">
    {[...Array(3)].map((_, categoryIndex) => (
      <div key={categoryIndex}>
        <div className="h-4 bg-slate-800 rounded w-28 mb-3" />
        <div className="space-y-2">
          {[...Array(3)].map((_, taskIndex) => (
            <div key={taskIndex} className="earn-card flex items-center gap-3">
              <div className="w-10 h-10 bg-slate-800 rounded-lg shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="h-4 bg-slate-800 rounded w-32" />
                <div className="h-3 bg-slate-800 rounded w-20" />
              </div>
            </div>
          ))}
        </div>
      </div>
    ))}
  </div>
);

const useFetchTasks = (userTelegramInitData: string) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const response = await fetch(
          `/api/tasks?initData=${encodeURIComponent(userTelegramInitData)}`
        );
        if (!response.ok) {
          throw new Error('Failed to fetch tasks');
        }
        const data = await response.json();
        setTasks(data.tasks);
      } catch (error) {
        console.error('Error fetching tasks:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchTasks();
  }, [userTelegramInitData]);

  return { tasks, setTasks, isLoading };
};

export default function Earn() {
  const { userTelegramInitData } = useGameStore();
  const { tasks, setTasks, isLoading } = useFetchTasks(userTelegramInitData);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  const handleTaskSelection = useCallback((task: Task) => {
    if (!task.isCompleted) {
      triggerHapticFeedback(window);
      setSelectedTask(task);
    }
  }, []);

  const handleTaskUpdate = useCallback(
    (updatedTask: Task) => {
      setTasks((prevTasks) => prevTasks.map((t) => (t.id === updatedTask.id ? updatedTask : t)));
    },
    [setTasks]
  );

  const groupedTasks = useMemo(() => {
    return tasks.reduce(
      (acc, task) => {
        if (!acc[task.category]) {
          acc[task.category] = [];
        }
        acc[task.category].push(task);
        return acc;
      },
      {} as Record<string, Task[]>
    );
  }, [tasks]);

  const completedCount = useMemo(
    () => tasks.filter((t) => t.isCompleted).length,
    [tasks]
  );

  return (
    <div className="earn-root flex justify-center min-h-screen">
      <div className="w-full max-w-xl h-screen flex flex-col text-white relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 earn-bg" />
        <div className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 w-[28rem] h-[28rem] rounded-full bg-[#0d9488]/15 blur-3xl" />
        <div className="pointer-events-none absolute bottom-32 -left-16 w-64 h-64 rounded-full bg-[#f59e0b]/10 blur-3xl" />

        <div className="relative z-10 flex-grow overflow-y-auto no-scrollbar pb-28 px-4 pt-4">
          {/* Hero */}
          <div className="earn-hero">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <p className="text-[10px] uppercase tracking-[0.28em] text-slate-500 font-bold">
                    Daily rewards
                  </p>
                  <span className="earn-chip-red">TRC-20</span>
                </div>
                <h1 className="text-3xl font-black tracking-tight text-white leading-none">
                  Earn USDT
                </h1>
                <p className="text-xs text-slate-400 font-medium mt-2 leading-relaxed">
                  Complete tasks and claim TRC-20 rewards
                </p>
              </div>
              <div className="earn-token-glow">
                <div className="relative w-14 h-14">
                  <Image src={usdtTrc20} alt="USDT TRC-20" fill className="object-contain" />
                </div>
              </div>
            </div>

            {!isLoading && tasks.length > 0 && (
              <div className="mt-4 flex items-center gap-3">
                <div className="earn-progress-track flex-1">
                  <div
                    className="earn-progress-fill"
                    style={{
                      width: `${tasks.length ? (completedCount / tasks.length) * 100 : 0}%`,
                    }}
                  />
                </div>
                <span className="text-[11px] font-bold tabular-nums text-slate-400 shrink-0">
                  {completedCount}/{tasks.length}
                </span>
              </div>
            )}
          </div>

          {/* Tasks */}
          <div className="mt-4">
            {isLoading ? (
              <TaskSkeleton />
            ) : tasks.length === 0 ? (
              <div className="earn-empty">No tasks available right now</div>
            ) : (
              Object.entries(groupedTasks).map(([category, categoryTasks]) => (
                <div key={category} className="mb-5">
                  <div className="flex items-center justify-between mb-3 px-0.5">
                    <h2 className="text-[10px] uppercase tracking-[0.22em] text-[#14b8a6] font-bold">
                      {capitalizeFirstLetter(category)}
                    </h2>
                    <span className="text-[10px] text-slate-600 font-semibold">
                      {categoryTasks.filter((t) => t.isCompleted).length}/{categoryTasks.length}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {categoryTasks.map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        disabled={task.isCompleted}
                        className={`earn-task w-full text-left ${
                          task.isCompleted ? 'earn-task-done' : 'earn-task-active'
                        }`}
                        onClick={() => handleTaskSelection(task)}
                      >
                        <div className="flex items-center min-w-0">
                          <Image
                            src={imageMap[task.image]}
                            alt={task.title}
                            width={40}
                            height={40}
                            className="rounded-xl mr-3 shrink-0"
                          />
                          <div className="flex flex-col min-w-0">
                            <span className="font-bold text-sm truncate text-white">{task.title}</span>
                            <div className="flex items-center mt-1">
                              <UsdtIcon size={18} />
                              <span className="text-[#14b8a6] ml-1.5 text-sm font-bold">
                                +{formatNumber(task.points)} USDT
                              </span>
                            </div>
                          </div>
                        </div>
                        {task.isCompleted ? (
                          <span className="earn-check shrink-0">
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2.5}
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                          </span>
                        ) : task.taskStartTimestamp ? (
                          <span className="text-[#f59e0b] shrink-0">
                            <Time />
                          </span>
                        ) : (
                          <span className="earn-chevron shrink-0">›</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {selectedTask && (
        <TaskPopup
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          onUpdate={handleTaskUpdate}
        />
      )}

      <style jsx global>{`
        .earn-root {
          background: #070b12;
        }
        .earn-bg {
          background:
            radial-gradient(ellipse 80% 50% at 50% -10%, rgba(20, 184, 166, 0.12), transparent 60%),
            linear-gradient(180deg, #0a1018 0%, #070b12 40%, #0c1219 100%);
        }
        .earn-hero {
          padding: 16px;
          border-radius: 20px;
          background: linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(15, 23, 42, 0.7));
          border: 1px solid rgba(148, 163, 184, 0.12);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
        }
        .earn-chip-red {
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.12em;
          padding: 3px 8px;
          border-radius: 999px;
          color: #fda4af;
          background: rgba(244, 63, 94, 0.15);
          border: 1px solid rgba(244, 63, 94, 0.35);
        }
        .earn-token-glow {
          position: relative;
          padding: 4px;
          border-radius: 18px;
          background: radial-gradient(circle, rgba(20, 184, 166, 0.2), transparent 70%);
          flex-shrink: 0;
        }
        .earn-progress-track {
          height: 6px;
          border-radius: 999px;
          background: rgba(30, 41, 59, 0.9);
          overflow: hidden;
        }
        .earn-progress-fill {
          height: 100%;
          border-radius: 999px;
          background: linear-gradient(90deg, #f59e0b, #14b8a6);
          transition: width 0.4s ease;
        }
        .earn-card {
          padding: 14px 16px;
          border-radius: 16px;
          background: rgba(15, 23, 42, 0.7);
          border: 1px solid rgba(148, 163, 184, 0.1);
        }
        .earn-task {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 14px 16px;
          border-radius: 16px;
          background: rgba(15, 23, 42, 0.7);
          border: 1px solid rgba(148, 163, 184, 0.1);
          transition: border-color 0.2s ease, transform 0.15s ease, opacity 0.2s ease;
        }
        .earn-task-active:hover {
          border-color: rgba(20, 184, 166, 0.35);
        }
        .earn-task-active:active {
          transform: scale(0.99);
        }
        .earn-task-done {
          opacity: 0.55;
          cursor: default;
        }
        .earn-check {
          width: 28px;
          height: 28px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #042f2e;
          background: linear-gradient(135deg, #5eead4, #14b8a6);
        }
        .earn-chevron {
          width: 28px;
          height: 28px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 20px;
          font-weight: 700;
          color: #64748b;
          background: rgba(30, 41, 59, 0.8);
          border: 1px solid rgba(71, 85, 105, 0.4);
        }
        .earn-empty {
          text-align: center;
          color: #64748b;
          background: rgba(15, 23, 42, 0.55);
          border: 1px solid rgba(148, 163, 184, 0.1);
          border-radius: 16px;
          padding: 28px 20px;
          font-weight: 500;
          font-size: 13px;
        }
      `}</style>
    </div>
  );
}
