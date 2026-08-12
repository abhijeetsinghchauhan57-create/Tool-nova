import React, { useState } from 'react';
import { GraduationCap, Award, Calendar, BookOpen, CheckSquare, FileText, Clock, HelpCircle, Sparkles, Download, Plus, Trash2 } from 'lucide-react';
import { useToast } from '../Toast';
import { recordToolUsage } from '../../lib/supabase';
import { NotesFormatterTool } from './NotesFormatterTool';

// ============================================================================
// 1. CGPA CALCULATOR TOOL
// ============================================================================
export const CgpaCalculatorTool: React.FC = () => {
  const [semesters, setSemesters] = useState<{ id: string; gpa: number; credits: number }[]>([
    { id: '1', gpa: 8.5, credits: 20 },
    { id: '2', gpa: 9.0, credits: 22 },
  ]);

  const addSemester = () => {
    setSemesters((prev) => [...prev, { id: Math.random().toString(), gpa: 8.0, credits: 20 }]);
  };

  const removeSemester = (id: string) => {
    setSemesters((prev) => prev.filter((s) => s.id !== id));
  };

  const totalCredits = semesters.reduce((acc, s) => acc + s.credits, 0);
  const totalWeighted = semesters.reduce((acc, s) => acc + s.gpa * s.credits, 0);
  const cgpa = totalCredits > 0 ? (totalWeighted / totalCredits).toFixed(2) : '0.00';
  const percentage = (parseFloat(cgpa) * 9.5).toFixed(1);

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4">
        <div className="flex justify-between items-center border-b pb-3">
          <h3 className="font-bold text-slate-800 text-sm">Semester GPAs & Credit Weights</h3>
          <button onClick={addSemester} className="px-3 py-1.5 bg-indigo-50 text-indigo-600 font-bold text-xs rounded-lg flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" /> Add Semester
          </button>
        </div>

        {semesters.map((s, idx) => (
          <div key={s.id} className="flex items-center gap-4 bg-slate-50 p-3 rounded-xl">
            <span className="text-xs font-bold text-slate-500 w-24">Semester {idx + 1}</span>
            <div className="flex-1 grid grid-cols-2 gap-3">
              <input
                type="number"
                step="0.01"
                placeholder="GPA (e.g. 8.5)"
                value={s.gpa}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setSemesters((prev) => prev.map((item) => (item.id === s.id ? { ...item, gpa: val } : item)));
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold"
              />
              <input
                type="number"
                placeholder="Credits (e.g. 20)"
                value={s.credits}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setSemesters((prev) => prev.map((item) => (item.id === s.id ? { ...item, credits: val } : item)));
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold"
              />
            </div>
            <button onClick={() => removeSemester(s.id)} className="text-slate-400 hover:text-red-600 p-1">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-indigo-600 text-white p-6 rounded-2xl text-center shadow-md">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-200">Overall Cumulative CGPA</p>
          <p className="text-4xl font-black mt-1">{cgpa}</p>
        </div>
        <div className="bg-emerald-600 text-white p-6 rounded-2xl text-center shadow-md">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-200">Equivalent Marks Percentage</p>
          <p className="text-4xl font-black mt-1">{percentage}%</p>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. GPA CALCULATOR TOOL
// ============================================================================
export const GpaCalculatorTool: React.FC = () => {
  const [courses, setCourses] = useState<{ id: string; name: string; gradePoint: number; credits: number }[]>([
    { id: '1', name: 'Mathematics', gradePoint: 10, credits: 4 },
    { id: '2', name: 'Physics', gradePoint: 9, credits: 3 },
  ]);

  const addCourse = () => {
    setCourses((prev) => [...prev, { id: Math.random().toString(), name: 'New Subject', gradePoint: 8, credits: 3 }]);
  };

  const removeCourse = (id: string) => {
    setCourses((prev) => prev.filter((c) => c.id !== id));
  };

  const totalCredits = courses.reduce((acc, c) => acc + c.credits, 0);
  const totalPoints = courses.reduce((acc, c) => acc + c.gradePoint * c.credits, 0);
  const gpa = totalCredits > 0 ? (totalPoints / totalCredits).toFixed(2) : '0.00';

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4">
        <div className="flex justify-between items-center border-b pb-3">
          <h3 className="font-bold text-slate-800 text-sm">Courses & Grades</h3>
          <button onClick={addCourse} className="px-3 py-1.5 bg-indigo-50 text-indigo-600 font-bold text-xs rounded-lg flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" /> Add Course
          </button>
        </div>

        {courses.map((c) => (
          <div key={c.id} className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl">
            <input
              type="text"
              value={c.name}
              onChange={(e) => {
                const name = e.target.value;
                setCourses((prev) => prev.map((item) => (item.id === c.id ? { ...item, name } : item)));
              }}
              className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold"
            />
            <select
              value={c.gradePoint}
              onChange={(e) => {
                const val = Number(e.target.value);
                setCourses((prev) => prev.map((item) => (item.id === c.id ? { ...item, gradePoint: val } : item)));
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold bg-white"
            >
              <option value={10}>A+ (10)</option>
              <option value={9}>A (9)</option>
              <option value={8}>B+ (8)</option>
              <option value={7}>B (7)</option>
              <option value={6}>C (6)</option>
              <option value={0}>F (0)</option>
            </select>
            <input
              type="number"
              value={c.credits}
              onChange={(e) => {
                const credits = Number(e.target.value);
                setCourses((prev) => prev.map((item) => (item.id === c.id ? { ...item, credits } : item)));
              }}
              className="w-20 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold"
            />
            <button onClick={() => removeCourse(c.id)} className="text-slate-400 hover:text-red-600 p-1">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <div className="bg-indigo-600 text-white p-6 rounded-2xl text-center shadow-md">
        <p className="text-xs font-bold uppercase tracking-wider text-indigo-200">Semester Grade Point Average (GPA)</p>
        <p className="text-4xl font-black mt-1">{gpa}</p>
      </div>
    </div>
  );
};

// ============================================================================
// 3. STUDENT PERCENTAGE CALCULATOR TOOL
// ============================================================================
export const StudentPercentageCalculatorTool: React.FC = () => {
  const [obtained, setObtained] = useState<number>(425);
  const [maxMarks, setMaxMarks] = useState<number>(500);

  const percentage = maxMarks > 0 ? ((obtained / maxMarks) * 100).toFixed(2) : '0.00';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white p-6 rounded-2xl border border-slate-200">
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Total Marks Obtained</label>
          <input type="number" value={obtained} onChange={(e) => setObtained(Number(e.target.value))} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Maximum Total Marks</label>
          <input type="number" value={maxMarks} onChange={(e) => setMaxMarks(Number(e.target.value))} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm" />
        </div>
      </div>

      <div className="bg-emerald-50 border border-emerald-200 p-6 rounded-2xl text-center">
        <p className="text-xs text-emerald-700 font-bold uppercase">Exam Marks Score</p>
        <p className="text-4xl font-black text-emerald-800 mt-1">{percentage}%</p>
      </div>
    </div>
  );
};

// ============================================================================
// 4. STUDY TIMETABLE GENERATOR TOOL
// ============================================================================
export const StudyTimetableGeneratorTool: React.FC = () => {
  const [subjects, setSubjects] = useState<string>('Mathematics, Physics, Chemistry, English');
  const [hoursPerDay, setHoursPerDay] = useState<number>(4);
  const [schedule, setSchedule] = useState<{ day: string; tasks: string[] }[]>([]);
  const { showToast } = useToast();

  const generateTimetable = () => {
    const list = subjects.split(',').map((s) => s.trim()).filter(Boolean);
    if (!list.length) return;

    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const newSched = days.map((day, idx) => {
      const sub1 = list[idx % list.length];
      const sub2 = list[(idx + 1) % list.length];
      return {
        day,
        tasks: [
          `09:00 AM - 11:00 AM: Focus Study - ${sub1}`,
          `11:00 AM - 11:30 AM: Revision & Practice Quiz`,
          `02:00 PM - 04:00 PM: Deep Learning - ${sub2}`,
        ],
      };
    });

    setSchedule(newSched);
    recordToolUsage('study-timetable-generator', 'Study Timetable Generator', `${list.length} subjects`);
    showToast('Generated weekly study timetable!', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4">
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Enter Exam Subjects (comma separated)</label>
          <input
            type="text"
            value={subjects}
            onChange={(e) => setSubjects(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-semibold text-sm"
          />
        </div>

        <button
          onClick={generateTimetable}
          className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow flex items-center gap-2"
        >
          <Calendar className="w-4 h-4" /> Generate Study Schedule
        </button>
      </div>

      {schedule.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {schedule.map((item, idx) => (
            <div key={idx} className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
              <p className="font-bold text-indigo-600 text-sm border-b pb-1">{item.day}</p>
              {item.tasks.map((t, tIdx) => (
                <p key={tIdx} className="text-xs text-slate-700 font-medium">
                  • {t}
                </p>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 5. QUIZ GENERATOR TOOL
// ============================================================================
export const QuizGeneratorTool: React.FC = () => {
  const [notes, setNotes] = useState('');
  const [quizzes, setQuizzes] = useState<{ question: string; options: string[]; answer: string }[]>([]);
  const { showToast } = useToast();

  const handleGenerate = () => {
    if (!notes.trim()) return;
    const lines = notes.split('\n').filter((l) => l.trim().length > 10);
    const generated = lines.slice(0, 5).map((line, i) => ({
      question: `What is the key takeaway from section ${i + 1}?`,
      options: [line.substring(0, 40) + '...', 'Opposite assertion', 'Irrelevant fact', 'None of the above'],
      answer: line.substring(0, 40) + '...',
    }));

    setQuizzes(generated);
    recordToolUsage('quiz-generator', 'Quiz Generator', 'Generated practice test');
    showToast('Generated practice quiz questions!', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4">
        <label className="text-xs font-bold text-slate-700 block">Paste Study Text or Lecture Notes</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Paste lecture notes or chapter summaries to generate practice quiz cards..."
          className="w-full h-40 p-4 rounded-xl border border-slate-300 text-sm"
        />
        <button onClick={handleGenerate} className="px-6 py-2.5 bg-indigo-600 text-white font-bold text-xs rounded-xl shadow">
          Generate Quiz Cards
        </button>
      </div>

      {quizzes.length > 0 && (
        <div className="space-y-4">
          {quizzes.map((q, idx) => (
            <div key={idx} className="bg-white p-5 rounded-2xl border border-slate-200 space-y-2">
              <p className="font-bold text-slate-800 text-sm">
                Q{idx + 1}: {q.question}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                {q.options.map((opt, oIdx) => (
                  <div key={oIdx} className="p-2.5 bg-slate-50 border rounded-lg text-xs font-medium text-slate-700">
                    {opt}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 6. STUDENT NOTES FORMATTER TOOL
// ============================================================================
export const StudentNotesFormatterTool = NotesFormatterTool;

// ============================================================================
// 7. ASSIGNMENT PLANNER TOOL
// ============================================================================
export const AssignmentPlannerTool: React.FC = () => {
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [tasks, setTasks] = useState<{ id: string; name: string; done: boolean }[]>([]);
  const { showToast } = useToast();

  const handleAddTask = () => {
    if (!title) return;
    setTasks([
      { id: '1', name: 'Gather research sources & literature review', done: false },
      { id: '2', name: 'Draft initial outline & section headings', done: false },
      { id: '3', name: 'Write primary content draft', done: false },
      { id: '4', name: 'Proofread and verify references', done: false },
    ]);
    showToast('Created assignment milestone checklist!', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white p-6 rounded-2xl border border-slate-200">
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Assignment / Project Title</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Physics Research Paper" className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-semibold text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Due Date</label>
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm" />
        </div>
        <div className="sm:col-span-2">
          <button onClick={handleAddTask} className="px-6 py-2.5 bg-indigo-600 text-white font-bold text-xs rounded-xl shadow">
            Generate Milestones Plan
          </button>
        </div>
      </div>

      {tasks.length > 0 && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3">
          <h4 className="font-bold text-slate-800 text-sm border-b pb-2">Milestone Checklist</h4>
          {tasks.map((t) => (
            <label key={t.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl cursor-pointer">
              <input
                type="checkbox"
                checked={t.done}
                onChange={() =>
                  setTasks((prev) => prev.map((item) => (item.id === t.id ? { ...item, done: !item.done } : item)))
                }
                className="rounded text-indigo-600 focus:ring-indigo-500"
              />
              <span className={`text-xs font-semibold ${t.done ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                {t.name}
              </span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 8. EXAM COUNTDOWN TOOL
// ============================================================================
export const ExamCountdownTool: React.FC = () => {
  const [examName, setExamName] = useState('Final Semester Exam');
  const [examDate, setExamDate] = useState('2026-05-15');

  const diffDays = Math.max(0, Math.ceil((new Date(examDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white p-6 rounded-2xl border border-slate-200">
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Exam Name</label>
          <input type="text" value={examName} onChange={(e) => setExamName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-semibold text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Exam Date</label>
          <input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm" />
        </div>
      </div>

      <div className="bg-indigo-600 text-white p-8 rounded-2xl text-center shadow-lg space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-indigo-200">{examName}</p>
        <p className="text-5xl font-black">{diffDays} Days Left</p>
        <p className="text-xs text-indigo-200">Scheduled for {examDate}</p>
      </div>
    </div>
  );
};

// ============================================================================
// 9. GRADE CALCULATOR TOOL
// ============================================================================
export const GradeCalculatorTool: React.FC = () => {
  const [currentGrade, setCurrentGrade] = useState<number>(82);
  const [targetGrade, setTargetGrade] = useState<number>(90);
  const [finalWeight, setFinalWeight] = useState<number>(30);

  const needed = (targetGrade - currentGrade * (1 - finalWeight / 100)) / (finalWeight / 100);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-white p-6 rounded-2xl border border-slate-200">
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Current Grade (%)</label>
          <input type="number" value={currentGrade} onChange={(e) => setCurrentGrade(Number(e.target.value))} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Target Final Grade (%)</label>
          <input type="number" value={targetGrade} onChange={(e) => setTargetGrade(Number(e.target.value))} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Final Exam Weight (%)</label>
          <input type="number" value={finalWeight} onChange={(e) => setFinalWeight(Number(e.target.value))} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-bold text-sm" />
        </div>
      </div>

      <div className="bg-emerald-50 border border-emerald-200 p-6 rounded-2xl text-center">
        <p className="text-xs text-emerald-700 font-bold uppercase">Score Needed on Final Exam</p>
        <p className="text-4xl font-black text-emerald-800 mt-1">{needed.toFixed(1)}%</p>
      </div>
    </div>
  );
};
