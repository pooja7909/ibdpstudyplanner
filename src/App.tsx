/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { GoogleGenerativeAI } from "@google/generative-ai";
import { 
  Calendar as CalendarIcon, 
  BookOpen, 
  Clock, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Circle,
  ChevronLeft,
  ChevronRight,
  Download,
  AlertCircle,
  Play,
  Pause,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay, 
  addDays, 
  isWeekend,
  differenceInDays
} from 'date-fns';
import { 
  SubjectId, 
  Subject, 
  Topic, 
  StudyBlock, 
  ExamEvent 
} from './types';
import { SUBJECT_MAP, EXAMS, SPECIAL_DATES } from './constants';

export default function App() {
  // State
  const [currentMonth, setCurrentMonth] = useState(new Date(2026, 4, 1)); // May 2026
  const [topics, setTopics] = useState<Topic[]>(() => {
    const saved = localStorage.getItem('study-o-topics');
    if (saved) return JSON.parse(saved);

    // Template Topics from User Image
    const templateTopics: Topic[] = [
      { id: 't1', subjectId: 'ECON_HL', title: 'Unit 1: Introduction', completed: false },
      { id: 't2', subjectId: 'ECON_HL', title: 'Unit 2: Microeconomics', completed: false },
      { id: 't3', subjectId: 'MATH_AI_HL', title: 'Unit 1: Numbers/Algebra', completed: false },
      { id: 't4', subjectId: 'MATH_AI_HL', title: 'Unit 2: Functions', completed: false },
      { id: 't5', subjectId: 'MATH_AI_HL', title: 'Unit 3: Geometry/Trig', completed: false },
      { id: 't6', subjectId: 'MATH_AI_HL', title: 'Unit 4: Stats/Prob', completed: false },
      { id: 't7', subjectId: 'MATH_AI_HL', title: 'Unit 5: Calculus', completed: false },
      { id: 't8', subjectId: 'MATH_AI_HL', title: 'Unit 6', completed: false },
      { id: 't9', subjectId: 'MATH_AI_HL', title: 'Unit 7', completed: false },
      { id: 't10', subjectId: 'MATH_AI_HL', title: 'Unit 8', completed: false },
      { id: 't11', subjectId: 'CHEM_HL', title: 'Structure 1', completed: false },
      { id: 't12', subjectId: 'CHEM_HL', title: 'Structure 2', completed: false },
      { id: 't13', subjectId: 'CHEM_HL', title: 'Structure 3', completed: false },
      { id: 't14', subjectId: 'CHEM_HL', title: 'Reactivity 1', completed: false },
    ];
    return templateTopics;
  });

  const [studyBlocks, setStudyBlocks] = useState<StudyBlock[]>(() => {
    const saved = localStorage.getItem('study-o-blocks');
    if (saved) return JSON.parse(saved);

    // Initial Template Schedule - Rough Draft
    return [
      // Week 1
      { id: 'b1', day: '2026-04-27', subjectId: 'ECON_HL', topicId: 't1', startTime: '17:00', endTime: '18:30' },
      { id: 'b2', day: '2026-04-28', subjectId: 'MATH_AI_HL', topicId: 't3', startTime: '16:30', endTime: '18:30' },
      { id: 'b3', day: '2026-04-29', subjectId: 'CHEM_HL', topicId: 't11', startTime: '17:00', endTime: '19:00' },
      { id: 'b4', day: '2026-04-30', subjectId: 'MATH_AI_HL', topicId: 't4', startTime: '17:00', endTime: '18:30' },
      { id: 'b5', day: '2026-05-01', subjectId: 'ECON_HL', topicId: 't2', startTime: '10:00', endTime: '12:00' },
      { id: 'b6', day: '2026-05-02', subjectId: 'CHEM_HL', topicId: 't12', startTime: '09:00', endTime: '11:00' },
      { id: 'b7', day: '2026-05-03', subjectId: 'MATH_AI_HL', topicId: 't5', startTime: '14:00', endTime: '16:30' },
      
      // Week 2
      { id: 'b8', day: '2026-05-04', subjectId: 'CHEM_HL', topicId: 't13', startTime: '17:00', endTime: '19:00' },
      { id: 'b9', day: '2026-05-05', subjectId: 'MATH_AI_HL', topicId: 't6', startTime: '17:00', endTime: '18:30' },
      { id: 'b10', day: '2026-05-06', subjectId: 'ECON_HL', topicId: 't1', startTime: '17:00', endTime: '18:30' }, // Revision
      { id: 'b11', day: '2026-05-07', subjectId: 'CHEM_HL', topicId: 't14', startTime: '17:00', endTime: '19:00' },
      { id: 'b12', day: '2026-05-08', subjectId: 'MATH_AI_HL', topicId: 't7', startTime: '17:00', endTime: '19:00' },
      { id: 'b13', day: '2026-05-09', subjectId: 'MATH_AI_HL', topicId: 't8', startTime: '10:00', endTime: '12:00' },
      { id: 'b14', day: '2026-05-10', subjectId: 'CHEM_HL', topicId: 't11', startTime: '14:00', endTime: '16:00' },
    ];
  });
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [activeSubject, setActiveSubject] = useState<SubjectId>('ECON_HL');
  
  // Topic Editing State
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [editingTopicTitle, setEditingTopicTitle] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);

  // Timer State
  const [timerBlockId, setTimerBlockId] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(0); // seconds
  const [isTimerActive, setIsTimerActive] = useState(false);

  // Timer Effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isTimerActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isTimerActive) {
      setIsTimerActive(false);
      setTimerBlockId(null);
      // Optional: Sound or Notification
    }
    return () => clearInterval(interval);
  }, [isTimerActive, timeLeft]);

  const startTimer = (blockId: string, minutes: number = 25) => {
    setTimerBlockId(blockId);
    setTimeLeft(minutes * 60);
    setIsTimerActive(true);
  };

  const toggleTimer = () => setIsTimerActive(!isTimerActive);

  const today = useMemo(() => new Date(2026, 3, 27), []);
  const nextExam = useMemo(() => {
    return EXAMS.find(e => new Date(e.date) >= today);
  }, [today]);

  const daysToExam = useMemo(() => {
    if (!nextExam) return null;
    return differenceInDays(new Date(nextExam.date), today);
  }, [nextExam, today]);

  // Persistence
  useEffect(() => {
    localStorage.setItem('study-o-topics', JSON.stringify(topics));
  }, [topics]);

  useEffect(() => {
    localStorage.setItem('study-o-blocks', JSON.stringify(studyBlocks));
  }, [studyBlocks]);

  // Actions
  const addTopic = (title: string) => {
    if (!title.trim()) return;
    const topicId = crypto.randomUUID();
    const newTopic: Topic = {
      id: topicId,
      subjectId: activeSubject,
      title,
      completed: false
    };
    
    // Auto-schedule logic: pick multiple random slots in the next 14 days
    const newScheduledBlocks: StudyBlock[] = [];
    const numSessions = 3; // Schedule 3 revision slots for each new topic
    
    for (let i = 0; i < numSessions; i++) {
      const randomDaysAhead = Math.floor(Math.random() * 21); // Spread over 3 weeks
      const targetDate = addDays(today, randomDaysAhead);
      const dayStr = format(targetDate, 'yyyy-MM-dd');
      
      // Random timings: 16:00, 17:30, 19:00
      const startTimes = ['16:00', '17:30', '19:00', '10:00', '14:00'];
      const startTime = startTimes[Math.floor(Math.random() * startTimes.length)];
      
      newScheduledBlocks.push({
        id: crypto.randomUUID(),
        day: dayStr,
        subjectId: activeSubject,
        topicId: topicId,
        startTime,
        endTime: format(addDays(new Date(`2026-01-01T${startTime}`), 0), 'HH:mm') // Dummy calculation for end time
      });
    }

    // Fix end times (make them 90 mins after start)
    const finalizedBlocks = newScheduledBlocks.map(b => {
      const [h, m] = b.startTime.split(':').map(Number);
      let endH = h + 1;
      let endM = m + 30;
      if (endM >= 60) {
        endH++;
        endM -= 60;
      }
      return {
        ...b,
        endTime: `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`
      };
    });

    setTopics([...topics, newTopic]);
    setStudyBlocks([...studyBlocks, ...finalizedBlocks]);
  };

  const toggleTopic = (id: string) => {
    setTopics(topics.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const deleteTopic = (id: string) => {
    setTopics(topics.filter(t => t.id !== id));
    setStudyBlocks(studyBlocks.filter(b => b.topicId !== id));
  };

  const generateDraftSchedule = async () => {
    if (!confirm('This will replace your current schedule with a new draft plan. Continue?')) return;

    let apiKey: string | undefined;
    try {
      apiKey = process.env.GEMINI_API_KEY;
    } catch (e) {
      // process might be undefined in some environments
    }

    if (apiKey) {
      setIsGenerating(true);
      try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

        const prompt = `
          Generate a 14-day IB study plan. 
          Today is ${format(today, 'yyyy-MM-dd')}.
          Subjects: ${JSON.stringify(Object.values(SUBJECT_MAP).map(s => s.name))}
          Topics: ${JSON.stringify(topics.map(t => t.title))}
          Exams: ${JSON.stringify(EXAMS.map(e => ({ title: e.title, date: e.date })))}
          
          Return ONLY a JSON array of StudyBlock objects. 
          Example: [{"id": "b1", "day": "2026-05-01", "subjectId": "MATH_AI_HL", "topicId": "t1", "startTime": "17:00", "endTime": "18:30"}]
          
          Use the following IDs if possible:
          Subjects: ${Object.keys(SUBJECT_MAP).join(', ')}
          Topics: ${topics.map(t => t.id).join(', ')}
          
          Plan 2 sessions per day. Keep it simple.
        `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();
        const jsonMatch = text.match(/\[[\s\S]*\]/);
        const cleanedJson = jsonMatch ? jsonMatch[0] : text;
        const newBlocks = JSON.parse(cleanedJson);
        
        if (Array.isArray(newBlocks) && newBlocks.length > 0) {
          setStudyBlocks(newBlocks);
          setIsGenerating(false);
          return;
        }
      } catch (e) {
        console.error("AI Generation failed:", e);
      }
    }

    // Fallback to local logic if AI fails or no API key
    setIsGenerating(false);
    if (!apiKey) {
      console.warn("No GEMINI_API_KEY found, using local planner.");
    }
    const newBlocks: StudyBlock[] = [];
    const subjects = Object.values(SUBJECT_MAP);
    const startDate = new Date(2026, 3, 27); // Today
    
    // Simple distribution: 2 sessions per day, rotating subjects
    let currentDayOffset = 0;
    let topicPickers: Record<string, number> = {};
    
    for (let i = 0; i < 21; i++) { // Plan for 3 weeks
      const date = addDays(startDate, i);
      const dateStr = format(date, 'yyyy-MM-dd');
      
      // Afternoon session
      const sub1 = subjects[i % subjects.length];
      const sub1Topics = topics.filter(t => t.subjectId === sub1.id);
      if (sub1Topics.length > 0) {
        topicPickers[sub1.id] = (topicPickers[sub1.id] || 0) % sub1Topics.length;
        newBlocks.push({
          id: `draft-${i}-1`,
          day: dateStr,
          subjectId: sub1.id,
          topicId: sub1Topics[topicPickers[sub1.id]].id,
          startTime: '16:30',
          endTime: '18:00'
        });
        topicPickers[sub1.id]++;
      }

      // Evening session
      const sub2 = subjects[(i + 2) % subjects.length];
      const sub2Topics = topics.filter(t => t.subjectId === sub2.id);
      if (sub2Topics.length > 0) {
        topicPickers[sub2.id] = (topicPickers[sub2.id] || 0) % sub2Topics.length;
        newBlocks.push({
          id: `draft-${i}-2`,
          day: dateStr,
          subjectId: sub2.id,
          topicId: sub2Topics[topicPickers[sub2.id]].id,
          startTime: '19:00',
          endTime: '20:30'
        });
        topicPickers[sub2.id]++;
      }
    }

    setStudyBlocks(newBlocks);
  };

  const updateTopicTitle = (id: string, newTitle: string) => {
    if (!newTitle.trim()) {
      setEditingTopicId(null);
      return;
    }
    setTopics(topics.map(t => t.id === id ? { ...t, title: newTitle } : t));
    setEditingTopicId(null);
  };

  const addStudyBlock = (date: Date, subjectId: SubjectId, topicId?: string, recurrence?: 'none' | 'daily' | 'weekly', recurCount: number = 7) => {
    const newBlocks: StudyBlock[] = [];
    
    if (!recurrence || recurrence === 'none') {
      const dayStr = format(date, 'yyyy-MM-dd');
      newBlocks.push({
        id: crypto.randomUUID(),
        day: dayStr,
        subjectId,
        topicId,
        startTime: '17:00',
        endTime: '19:00'
      });
    } else {
      const increment = recurrence === 'daily' ? 1 : 7;
      for (let i = 0; i < recurCount; i++) {
        const targetDate = addDays(date, i * increment);
        const dayStr = format(targetDate, 'yyyy-MM-dd');
        newBlocks.push({
          id: crypto.randomUUID(),
          day: dayStr,
          subjectId,
          topicId,
          startTime: '17:00',
          endTime: '19:00'
        });
      }
    }
    setStudyBlocks([...studyBlocks, ...newBlocks]);
  };

  const deleteBlock = (id: string) => {
    setStudyBlocks(studyBlocks.filter(b => b.id !== id));
  };

  // Calendar Logic
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);

  const calendarDays = eachDayOfInterval({ start: startDate, end: endDate });

  const getDayExams = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return EXAMS.filter(e => e.date === dateStr);
  };

  const getDaySpecial = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return SPECIAL_DATES.find(s => s.date === dateStr);
  };

  const getDayBlocks = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return studyBlocks.filter(b => b.day === dateStr);
  };

  return (
    <div className="min-h-screen bg-white text-[#1c1c1c] font-sans selection:bg-black selection:text-white">
      {/* Header */}
      <header className="py-6 px-10 flex justify-between items-center bg-white border-b border-zinc-100 sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-[#1c1c1c] rounded-xl flex items-center justify-center rotate-6 shadow-lg">
            <BookOpen className="text-white w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight leading-none text-[#1c1c1c]">IB Study Oasis</h1>
            <p className="text-[9px] font-mono uppercase opacity-30 mt-0.5 tracking-widest">May 2026 Revision</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <button 
            onClick={() => window.print()}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-zinc-200 rounded-xl text-[10px] font-bold uppercase transition-all hover:bg-zinc-50 active:scale-95"
          >
            <Download size={14} />
            Export Planner
          </button>
        </div>
      </header>

      <main className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-0 h-[calc(100vh-89px)]">
        {/* Sidebar */}
        <div className="bg-[#fcfcfc] overflow-y-auto border-r border-zinc-100 p-8 space-y-10">
          {/* Quick Status */}
          <section className="grid grid-cols-2 gap-4">
            <div className={`p-5 rounded-2xl ${daysToExam && daysToExam <= 7 ? 'bg-rose-600' : 'bg-[#1c1c1c]'} text-white shadow-sm`}>
              <p className="text-3xl font-black tracking-tighter leading-none">{daysToExam}</p>
              <p className="text-[8px] font-mono uppercase opacity-50 mt-1">Days to {nextExam?.title.split(' ')[0]}</p>
            </div>
            <button 
              onClick={generateDraftSchedule}
              disabled={isGenerating}
              className={`p-5 rounded-2xl bg-white border-2 border-dashed border-zinc-200 shadow-sm transition-all hover:border-zinc-400 hover:bg-zinc-50 flex flex-col items-center justify-center gap-1 group w-full ${isGenerating ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <div className={`w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center group-hover:bg-zinc-200 transition-colors ${isGenerating ? 'animate-pulse' : ''}`}>
                <Sparkles size={16} className={isGenerating ? 'text-rose-500' : 'text-zinc-600'} />
              </div>
              <p className="text-[10px] font-bold uppercase tracking-tight text-[#1c1c1c]">
                {isGenerating ? 'Generating...' : 'AI Planner'}
              </p>
            </button>
          </section>

          <section className="mb-8">
            <h2 className="text-[10px] font-mono uppercase opacity-30 mb-4 tracking-widest">Select Subject</h2>
            <div className="grid grid-cols-2 gap-3">
              {Object.values(SUBJECT_MAP).map((sub) => {
                const subTopics = topics.filter(t => t.subjectId === sub.id);
                const progress = subTopics.length > 0 
                  ? Math.round((subTopics.filter(t => t.completed).length / subTopics.length) * 100) 
                  : 0;
                
                return (
                  <button
                    key={sub.id}
                    onClick={() => setActiveSubject(sub.id)}
                    style={{ 
                      backgroundColor: activeSubject === sub.id ? `${sub.color}25` : `${sub.color}08`,
                      borderColor: activeSubject === sub.id ? sub.color : `${sub.color}20`,
                      color: activeSubject === sub.id ? sub.color : '#71717a'
                    }}
                    className={`
                      p-4 border text-left rounded-2xl transition-all relative overflow-hidden group shadow-sm
                      ${activeSubject === sub.id ? 'ring-1' : 'hover:border-zinc-200'}
                    `}
                  >
                    <p className="text-[9px] font-mono leading-none font-bold opacity-60 uppercase mb-1">{sub.level}</p>
                    <p className="text-sm font-black tracking-tight">{sub.name}</p>
                    <div className="h-0.5 bg-zinc-100 rounded-full mt-2 overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${progress}%`, backgroundColor: sub.color }} />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="bg-zinc-50 rounded-2xl p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-[10px] font-mono uppercase opacity-30 tracking-widest">Revision Topics</h2>
              <div 
                className="w-2 h-2 rounded-full" 
                style={{ backgroundColor: SUBJECT_MAP[activeSubject].color }}
              />
            </div>
            
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                const input = e.currentTarget.elements.namedItem('topic') as HTMLInputElement;
                addTopic(input.value);
                input.value = '';
              }}
              className="flex gap-2 mb-6"
            >
              <input 
                name="topic"
                type="text" 
                placeholder={`Add ${SUBJECT_MAP[activeSubject].name} topic...`}
                className="flex-1 bg-white border border-zinc-100 px-4 py-3 text-sm focus:outline-none rounded-xl transition-all shadow-sm"
                autoComplete="off"
              />
              <button 
                className="text-white w-12 h-12 rounded-xl flex items-center justify-center transition-transform active:scale-95 shadow-md"
                style={{ backgroundColor: SUBJECT_MAP[activeSubject].color }}
              >
                <Plus size={20} />
              </button>
            </form>

            <div className="space-y-3">
              {topics.filter(t => t.subjectId === activeSubject).map((topic) => (
                <motion.div 
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  key={topic.id}
                  className={`group flex items-center gap-3 p-4 rounded-xl transition-all ${topic.completed ? 'bg-zinc-100 opacity-50' : 'bg-white shadow-sm border border-zinc-50'}`}
                >
                  <button onClick={() => toggleTopic(topic.id)} className="shrink-0 transition-transform active:scale-90">
                    {topic.completed ? (
                      <CheckCircle2 className="text-emerald-500 w-5 h-5" />
                    ) : (
                      <Circle className="text-zinc-200 w-5 h-5" />
                    )}
                  </button>
                  {editingTopicId === topic.id ? (
                    <input
                      autoFocus
                      className="text-sm font-medium flex-1 bg-transparent border-b border-black focus:outline-none py-0 px-0"
                      value={editingTopicTitle}
                      onChange={(e) => setEditingTopicTitle(e.target.value)}
                      onBlur={() => updateTopicTitle(topic.id, editingTopicTitle)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') updateTopicTitle(topic.id, editingTopicTitle);
                        if (e.key === 'Escape') setEditingTopicId(null);
                      }}
                    />
                  ) : (
                    <span 
                      onClick={() => {
                        setEditingTopicId(topic.id);
                        setEditingTopicTitle(topic.title);
                      }}
                      className={`text-sm font-medium flex-1 cursor-text transition-colors hover:text-black/60 ${topic.completed ? 'line-through opacity-50' : ''}`}
                    >
                      {topic.title}
                    </span>
                  )}
                  <button 
                    onClick={() => deleteTopic(topic.id)}
                    className="opacity-0 group-hover:opacity-100 text-zinc-300 hover:text-rose-500 transition-all"
                  >
                    <Trash2 size={16} />
                  </button>
                </motion.div>
              ))}
            </div>
          </section>
        </div>

        {/* Calendar View */}
        <div className="bg-white overflow-y-auto p-4 lg:p-10 relative">
          {/* Calendar Controls */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-baseline gap-4">
              <h1 className="text-8xl font-black tracking-tighter uppercase leading-none text-black">
                {format(currentMonth, 'MMM')} 
              </h1>
              <span className="text-xl font-mono opacity-20">2026</span>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                className="p-3 border border-black bg-white hover:bg-black hover:text-white transition-colors"
              >
                <ChevronLeft size={24} />
              </button>
              <button 
                onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                className="p-3 border border-black bg-white hover:bg-black hover:text-white transition-colors"
              >
                <ChevronRight size={24} />
              </button>
            </div>
          </div>

          {/* Grid Headers */}
          <div className="grid grid-cols-7 gap-4 mb-4">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <div key={day} className="py-2 text-[10px] font-mono font-bold uppercase tracking-widest text-center opacity-30">
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-4">
            {calendarDays.map((day, i) => {
              const exams = getDayExams(day);
              const special = getDaySpecial(day);
              const blocks = getDayBlocks(day);
              const isToday = isSameDay(day, today);
              const isMonthMatch = isSameMonth(day, monthStart);
              
              return (
                <div 
                  key={i}
                  onClick={() => setSelectedDate(day)}
                  className={`
                    min-h-[160px] p-4 relative group transition-all rounded-3xl cursor-pointer
                    ${!isMonthMatch ? 'bg-zinc-50/50 opacity-40' : 'bg-white border border-zinc-100 shadow-sm hover:shadow-lg'}
                    ${isToday ? 'ring-2 ring-rose-500 ring-offset-4' : ''}
                  `}
                >
                  <span className={`
                    text-2xl font-black tracking-tight leading-none
                    ${exams.length > 0 && isMonthMatch ? 'text-rose-600' : 'text-[#1c1c1c]'}
                  `}>
                    {format(day, 'd')}
                  </span>
                  
                  {/* Indicators */}
                  <div className="mt-4 space-y-2">
                    {/* Special Dates / Holidays */}
                    {special && (
                      <div className={`px-2 py-1 text-[9px] font-black uppercase rounded-lg ${special.type === 'holiday' ? 'bg-amber-50 text-amber-600' : 'bg-rose-50 text-rose-500'}`}>
                        {special.title}
                      </div>
                    )}

                    {/* Exams */}
                    {exams.map((exam, idx) => (
                      <div 
                        key={idx}
                        className="bg-[#1c1c1c] text-white p-2 rounded-xl text-[9px] font-bold uppercase tracking-tighter leading-tight"
                      >
                        <p className="opacity-40">{exam.session}</p>
                        <p>{exam.title}</p>
                      </div>
                    ))}

                    {/* Study Blocks List */}
                    <div className="space-y-1 pt-2">
                      {blocks.slice(0, 3).map((block) => {
                        const subject = SUBJECT_MAP[block.subjectId];
                        const topic = topics.find(t => t.id === block.topicId);
                        return (
                          <div 
                            key={block.id}
                            className="p-1 rounded text-[8px] font-bold leading-tight truncate shadow-sm"
                            style={{ 
                              backgroundColor: `${subject.color}15`, 
                              color: subject.color,
                              borderLeft: `2px solid ${subject.color}`
                            }}
                          >
                            <span className="opacity-60 uppercase mr-1">{subject.name.substring(0, 4)}:</span>
                            {topic ? topic.title : 'Study session'}
                          </div>
                        );
                      })}
                      {blocks.length > 3 && (
                        <div className="text-[7px] font-mono opacity-30 text-center font-bold">+{blocks.length - 3} MORE BLOCKS</div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>

      {/* Date Overlay / Side Panel (Portal-like) */}
      <AnimatePresence>
        {selectedDate && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedDate(null)}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100]"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-white border-l border-black z-[101] shadow-2xl flex flex-col"
            >
              <div className="p-8 border-b border-black">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <p className="text-xs font-mono uppercase opacity-50 tracking-widest">{format(selectedDate, 'EEEE')}</p>
                    <h2 className="text-4xl font-black uppercase tracking-tighter">{format(selectedDate, 'MMMM do')}</h2>
                  </div>
                  <button 
                    onClick={() => setSelectedDate(null)}
                    className="p-2 border border-black hover:bg-black hover:text-white transition-colors"
                  >
                    <ChevronRight size={24} />
                  </button>
                </div>

                {/* Day Info */}
                {getDayExams(selectedDate).length > 0 && (
                  <div className="bg-red-50 border border-red-200 p-3 rounded-lg mb-4">
                    <p className="text-[10px] font-mono text-red-500 uppercase tracking-widest mb-1 flex items-center gap-1">
                      <AlertCircle size={10} /> Active Exams
                    </p>
                    {getDayExams(selectedDate).map((e, idx) => (
                      <div key={idx} className="flex justify-between items-center">
                        <span className="text-sm font-black">{e.title}</span>
                        <span className="text-xs font-mono opacity-50">{e.session} • {e.duration}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-8 bg-[#FBFBFA]">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xs font-mono uppercase opacity-50 tracking-widest">Study Slots</h3>
                  <div className="flex flex-col gap-2">
                    <div className="flex gap-2">
                      <select 
                        value={activeSubject}
                        onChange={(e) => setActiveSubject(e.target.value as SubjectId)}
                        className="text-[10px] font-mono border-b border-black bg-transparent focus:outline-none"
                      >
                        {Object.values(SUBJECT_MAP).map(s => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                      <button 
                        onClick={() => addStudyBlock(selectedDate, activeSubject)}
                        className="bg-black text-white p-1 rounded hover:scale-105 transition-transform"
                        title="Add Single Session"
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                    <div className="flex gap-1">
                      <button 
                        onClick={() => addStudyBlock(selectedDate, activeSubject, undefined, 'daily', 7)}
                        className="text-[8px] font-mono border border-black px-1.5 py-0.5 hover:bg-black hover:text-white transition-colors uppercase"
                      >
                        +Daily (7d)
                      </button>
                      <button 
                        onClick={() => addStudyBlock(selectedDate, activeSubject, undefined, 'weekly', 4)}
                        className="text-[8px] font-mono border border-black px-1.5 py-0.5 hover:bg-black hover:text-white transition-colors uppercase"
                      >
                        +Weekly (4w)
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  {getDayBlocks(selectedDate).map((block) => {
                    const subject = SUBJECT_MAP[block.subjectId];
                    return (
                      <div 
                        key={block.id}
                        className="bg-white border-2 border-black p-4 rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] relative"
                      >
                        <div className="flex gap-4 items-center">
                          <div 
                            className="w-3 h-12 shrink-0 rounded-full" 
                            style={{ backgroundColor: subject.color }} 
                          />
                          <div className="flex-1">
                            <select 
                              className="w-full text-xs font-mono opacity-50 uppercase tracking-widest bg-transparent mb-1 appearance-none cursor-pointer"
                              value={block.topicId || ''}
                              onChange={(e) => {
                                const newBlocks = studyBlocks.map(b => 
                                  b.id === block.id ? { ...b, topicId: e.target.value } : b
                                );
                                setStudyBlocks(newBlocks);
                              }}
                            >
                              <option value="">No Topic Selected</option>
                              {topics.filter(t => t.subjectId === block.subjectId).map(t => (
                                <option key={t.id} value={t.id}>{t.title}</option>
                              ))}
                            </select>
                            <h4 className="text-lg font-black tracking-tight">{subject.name}</h4>
                            <div className="flex items-center gap-2 mt-2">
                              <input 
                                type="time"
                                value={block.startTime}
                                onChange={(e) => {
                                  setStudyBlocks(studyBlocks.map(b => b.id === block.id ? { ...b, startTime: e.target.value } : b));
                                }}
                                className="text-[10px] font-mono border border-zinc-200 px-1 rounded"
                              />
                              <span className="text-zinc-300">→</span>
                              <input 
                                type="time"
                                value={block.endTime}
                                onChange={(e) => {
                                  setStudyBlocks(studyBlocks.map(b => b.id === block.id ? { ...b, endTime: e.target.value } : b));
                                }}
                                className="text-[10px] font-mono border border-zinc-200 px-1 rounded"
                              />
                              
                              <div className="ml-auto flex items-center gap-2">
                                {timerBlockId === block.id ? (
                                  <button 
                                    onClick={toggleTimer}
                                    className={`flex items-center gap-1.5 px-2 py-1 rounded text-[10px] font-black uppercase tracking-tighter transition-colors ${isTimerActive ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}
                                  >
                                    {isTimerActive ? 'Pause' : 'Resume'}
                                    <span className="font-mono">
                                      {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
                                    </span>
                                  </button>
                                ) : (
                                  <div className="flex bg-zinc-50 rounded-lg p-0.5 border border-zinc-200">
                                    {[25, 30, 60].map(m => (
                                      <button 
                                        key={m}
                                        onClick={() => startTimer(block.id, m)}
                                        className="px-2 py-1 text-[8px] font-black uppercase hover:bg-black hover:text-white rounded transition-colors"
                                      >
                                        {m}m
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                          <button 
                            onClick={() => deleteBlock(block.id)}
                            className="text-zinc-300 hover:text-red-500 transition-colors"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {getDayBlocks(selectedDate).length === 0 && (
                    <div className="py-20 text-center text-zinc-300 flex flex-col items-center">
                      <Clock size={40} className="mb-2 opacity-20" />
                      <p className="text-xs font-mono uppercase tracking-tighter">Plan your sessions here</p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Floating Timer Notification */}
      <AnimatePresence>
        {timerBlockId && (
          <motion.div 
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] bg-black text-white px-6 py-3 rounded-full flex items-center gap-4 shadow-2xl border border-white/20 backdrop-blur-xl"
          >
            <div className="flex flex-col">
              <span className="text-[8px] font-mono uppercase opacity-50 tracking-widest leading-none">Focus Session</span>
              <span className="text-sm font-black tracking-tight leading-none truncate max-w-[120px]">
                {SUBJECT_MAP[studyBlocks.find(b => b.id === timerBlockId)?.subjectId || 'ECON_HL'].name}
              </span>
            </div>
            
            <div className="h-6 w-[1px] bg-white/20" />
            
            <div className="text-xl font-mono font-bold w-16 text-center">
              {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
            </div>

            <button 
              onClick={toggleTimer}
              className={`p-2 rounded-full transition-colors ${isTimerActive ? 'bg-white text-black hover:bg-zinc-200' : 'bg-emerald-500 text-white hover:bg-emerald-600'}`}
            >
              {isTimerActive ? <Pause size={18} /> : <Play size={18} />}
            </button>
            
            <button 
              onClick={() => {
                setTimerBlockId(null);
                setIsTimerActive(false);
              }}
              className="p-1 text-white/30 hover:text-white transition-colors"
            >
              <Trash2 size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
