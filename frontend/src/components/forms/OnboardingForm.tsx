import { useState } from 'react';
import { useRouter } from 'next/router';
import { useApp } from '@/context/AppContext';
import type { Profile } from '@/lib/types';
import { api } from '@/lib/api';
import { extractFromResumeText, extractSkillsFromResume } from '@/lib/extract';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Textarea from '@/components/ui/Textarea';

const requiredStr = (s: string) => s.trim().length > 0;

export default function OnboardingForm(){
  const router = useRouter();
  const { setProfile, generate, loading, error, addToast } = useApp();
  const [mode, setMode] = useState<'survey' | 'resume'>('survey');
  const [age, setAge] = useState<number>(18);
  const [education, setEducation] = useState('Class 12');
  const [interests, setInterests] = useState('programming, mathematics');
  const [strengths, setStrengths] = useState('logical thinking, problem-solving');
  const [experience, setExperience] = useState('');
  const [goals, setGoals] = useState('Crack a beginner internship in 8–12 weeks');
  const [pace, setPace] = useState<3 | 5 | 7>(5);
  const [durationWeeks, setDurationWeeks] = useState<number>(8);
  const [label, setLabel] = useState('');
  const [resumeText, setResumeText] = useState<string>('');
  const [resumeInfo, setResumeInfo] = useState<{ bytes: number } | null>(null);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [formError, setFormError] = useState<string | undefined>(undefined);
  // Skills with levels
  const [skills, setSkills] = useState<{ name: string; level: 'beginner'|'intermediate'|'advanced' }[]>([]);
  const [skillName, setSkillName] = useState('');
  const [skillLevel, setSkillLevel] = useState<'beginner'|'intermediate'|'advanced'>('beginner');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(undefined);

    if (!age || age < 13 || age > 65) return setFormError('Please provide a valid age (13-65).');
    if (!requiredStr(education)) return setFormError('Education is required.');
    if (mode === 'survey') {
      if (!requiredStr(interests)) return setFormError('At least one interest is required.');
      if (!requiredStr(strengths)) return setFormError('At least one strength is required.');
      if (!requiredStr(goals)) return setFormError('Please describe your goals.');
    }

    const profile: Profile = {
      age,
      education: education.trim(),
      interests: interests.split(',').map(s=>s.trim()).filter(Boolean),
      strengths: strengths.split(',').map(s=>s.trim()).filter(Boolean),
      experience: experience.split(',').map(s=>s.trim()).filter(Boolean),
      goals: goals.trim(),
      pace,
      durationWeeks,
      label: label.trim() || undefined,
      resumeText: resumeText || undefined,
      skills: skills.length ? skills : undefined
    };

    const id = await setProfile(profile);
    if (id){
      await generate({ ...profile, id });
      router.push('/dashboard');
    }
  };

  const onResumeSelected = async (file?: File | null) => {
    if (!file) return;
    try {
      setUploadingResume(true);
      const res = await api.uploadResume(file);
      setResumeText(res.text);
      setResumeInfo({ bytes: res.bytes });
    } catch (e: any) {
      setFormError(e?.message || 'Failed to upload/parse resume');
    } finally {
      setUploadingResume(false);
    }
  };

  // Saved examples the user can load
  const examples: Record<string, any> = {
    frontend_intern: {
      label: 'Ali Alriz', age: 22, education: 'B.Sc. Computer Science', pace: 5, durationWeeks: 4,
      interests: 'Frontend Developer, UI/UX', strengths: 'Communication, Problem-solving, Attention to detail',
      experience: 'Personal portfolio, College coding club', goals: 'Land a frontend internship in 4 weeks by mastering React and shipping 2 portfolio projects.',
      skills: [
        { name: 'JavaScript', level: 'intermediate' },
        { name: 'HTML', level: 'advanced' },
        { name: 'CSS', level: 'advanced' },
        { name: 'Data Structures', level: 'beginner' },
        { name: 'Git', level: 'beginner' }
      ]
    },
    data_analyst: {
      label: 'Sara Khan', age: 23, education: 'B.Sc. Statistics', pace: 5, durationWeeks: 6,
      interests: 'Data Analyst, BI', strengths: 'Analytical thinking, Attention to detail',
      experience: 'Excel dashboards, College projects', goals: 'Get a junior data analyst role by building SQL, Excel and Tableau skills and a portfolio dashboard.',
      skills: [
        { name: 'Excel', level: 'advanced' },
        { name: 'SQL', level: 'beginner' },
        { name: 'Python', level: 'beginner' }
      ]
    },
    backend_dev: {
      label: 'Omar Aziz', age: 24, education: 'B.Tech CSE', pace: 5, durationWeeks: 8,
      interests: 'Backend Developer, APIs', strengths: 'Problem-solving, System design basics',
      experience: 'College API project', goals: 'Become job-ready for backend roles by mastering Node.js, REST, auth, and testing.',
      skills: [
        { name: 'JavaScript', level: 'intermediate' },
        { name: 'Node.js', level: 'beginner' },
        { name: 'Git', level: 'beginner' }
      ]
    },
    ui_ux_designer: {
      label: 'Neha Verma', age: 21, education: 'B.Des.', pace: 5, durationWeeks: 6,
      interests: 'UI Designer, UX Research', strengths: 'Visual design, Empathy',
      experience: 'Figma mockups, College design projects', goals: 'Create a portfolio of 3 case studies and learn wireframing, prototyping, and usability testing.',
      skills: [
        { name: 'Figma', level: 'intermediate' },
        { name: 'Wireframing', level: 'beginner' },
        { name: 'Prototyping', level: 'beginner' }
      ]
    },
    mobile_dev: {
      label: 'Ravi Singh', age: 22, education: 'BCA', pace: 5, durationWeeks: 8,
      interests: 'Mobile Developer, React Native', strengths: 'Persistence, Communication',
      experience: 'Small React apps', goals: 'Build and publish 2 simple React Native apps and learn basic testing and store submission.',
      skills: [
        { name: 'JavaScript', level: 'intermediate' },
        { name: 'React', level: 'beginner' }
      ]
    },
    cloud_beginner: {
      label: 'Arjun Patel', age: 25, education: 'B.Sc. IT', pace: 3, durationWeeks: 6,
      interests: 'Cloud Engineer, DevOps', strengths: 'Problem-solving, Curiosity',
      experience: 'Linux basics', goals: 'Get hands-on with AWS, understand EC2, S3, IAM, and CI/CD fundamentals.',
      skills: [
        { name: 'Linux', level: 'beginner' },
        { name: 'Git', level: 'beginner' }
      ]
    },
    data_engineer: {
      label: 'Farah Ali', age: 24, education: 'B.Sc. CS', pace: 5, durationWeeks: 8,
      interests: 'Data Engineer', strengths: 'Structured thinking, Ownership',
      experience: 'SQL basics', goals: 'Learn ETL basics, data warehousing concepts, and build a small pipeline with Python.',
      skills: [
        { name: 'SQL', level: 'intermediate' },
        { name: 'Python', level: 'beginner' }
      ]
    },
    ai_ml_beginner: {
      label: 'Isha Sharma', age: 22, education: 'B.Tech ECE', pace: 5, durationWeeks: 8,
      interests: 'ML Engineer, AI', strengths: 'Math foundation, Determination',
      experience: 'NumPy, basic Python', goals: 'Understand ML basics, train a few models, and build a small end-to-end demo.',
      skills: [
        { name: 'Python', level: 'intermediate' },
        { name: 'NumPy', level: 'beginner' }
      ]
    },
    qa_tester: {
      label: 'Kunal Mehta', age: 23, education: 'B.Sc. CS', pace: 5, durationWeeks: 4,
      interests: 'QA Tester, SDET', strengths: 'Attention to detail, Communication',
      experience: 'Manual testing in college project', goals: 'Learn testing basics, write automated tests, and create a testing portfolio.',
      skills: [
        { name: 'JavaScript', level: 'beginner' },
        { name: 'Testing', level: 'beginner' }
      ]
    }
  };
  const exampleKeys = Object.keys(examples);
  const [exampleIndex, setExampleIndex] = useState<number>(0);

  function generateRandomProfile(){
    const domains = [
      {
        label: 'Aisha Khan', edu: 'B.Sc. IT', pace: 5, weeks: 6,
        interests: ['Cloud Engineer','DevOps'],
        strengths: ['Persistence','Communication'],
        experience: ['Linux basics','Small React apps'],
        skills: [
          { name: 'Linux', level: 'beginner' },
          { name: 'Git', level: 'beginner' },
          { name: 'AWS', level: 'beginner' }
        ]
      },
      {
        label: 'Rahul Verma', edu: 'B.Sc. Statistics', pace: 5, weeks: 6,
        interests: ['Data Analyst','BI Analyst'],
        strengths: ['Analytical thinking','Attention to detail'],
        experience: ['Excel dashboards','College projects'],
        skills: [
          { name: 'Excel', level: 'advanced' },
          { name: 'Python', level: 'beginner' },
          { name: 'SQL', level: 'beginner' }
        ]
      },
      {
        label: 'Neha Rao', edu: 'B.Des.', pace: 5, weeks: 6,
        interests: ['UI/UX Designer','UX Research'],
        strengths: ['Empathy','Visual design'],
        experience: ['Figma mockups','Usability testing'],
        skills: [
          { name: 'Figma', level: 'intermediate' },
          { name: 'Wireframing', level: 'beginner' },
          { name: 'Prototyping', level: 'beginner' }
        ]
      },
      {
        label: 'Ishita Singh', edu: 'B.Pharm', pace: 5, weeks: 6,
        interests: ['Clinical Data Analyst','Healthcare Informatics'],
        strengths: ['Detail-oriented','Documentation'],
        experience: ['Hospital internship','Lab projects'],
        skills: [
          { name: 'Statistics', level: 'intermediate' },
          { name: 'Excel', level: 'intermediate' }
        ]
      },
      {
        label: 'Arun Das', edu: 'B.Com', pace: 5, weeks: 6,
        interests: ['Business Analyst','Operations Analyst'],
        strengths: ['Structured thinking','Communication'],
        experience: ['Retail internship','Inventory systems'],
        skills: [
          { name: 'Excel', level: 'advanced' },
          { name: 'SQL', level: 'beginner' }
        ]
      }
    ];
    const pick = domains[Math.floor(Math.random()*domains.length)];
    return pick;
  }

  const loadExample = (key: string) => {
    const ex = examples[key];
    const randomize = Math.random() < 0.5 || !ex;
    if (randomize) {
      const r = generateRandomProfile();
      setLabel(r.label);
      setAge(18 + Math.floor(Math.random()*10));
      setEducation(r.edu);
      setPace(r.pace as 3|5|7);
      setDurationWeeks(r.weeks);
      setInterests(r.interests.join(', '));
      setStrengths(r.strengths.join(', '));
      setExperience(r.experience.join(', '));
      setGoals('Generate a practical plan and build a small portfolio in 6–8 weeks.');
      setSkills(r.skills as any);
      setMode('survey');
      return;
    }
    // fallback to stock example
    setLabel(ex.label || '');
    setAge(ex.age || 18);
    setEducation(ex.education || '');
    setPace(ex.pace || 5 as 3|5|7);
    setDurationWeeks(ex.durationWeeks || 4);
    setInterests(ex.interests || '');
    setStrengths(ex.strengths || '');
    setExperience(ex.experience || '');
    setGoals(ex.goals || '');
    setSkills(Array.isArray(ex.skills) ? ex.skills : []);
    setMode('survey');
  };

  return (
    <form onSubmit={submit} className="space-y-8 max-w-4xl mx-auto">
      {/* Mode toggle + Load example */}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant={mode==='survey'?'primary':'secondary'} onClick={()=>setMode('survey')}>Fill Survey</Button>
        <Button type="button" variant={mode==='resume'?'primary':'secondary'} onClick={()=>setMode('resume')}>Upload Resume</Button>
        <span className="mx-2 text-slate-300">|</span>
        <Button
          type="button"
          variant="secondary"
          title="Load example (random scenario)"
          onClick={() => {
            if (exampleKeys.length === 0) return;
            // pick a random example; avoid immediate repeat
            let idx = Math.floor(Math.random() * exampleKeys.length);
            if (exampleKeys.length > 1 && idx === exampleIndex) {
              idx = (idx + 1) % exampleKeys.length;
            }
            const key = exampleKeys[idx];
            loadExample(key);
            setExampleIndex(idx);
          }}
        >Load example</Button>
        <Button
          type="button"
          variant="secondary"
          title="Generate a randomized profile"
          onClick={() => {
            const r = generateRandomProfile();
            setLabel(r.label);
            setAge(18 + Math.floor(Math.random()*10));
            setEducation(r.edu);
            setPace(r.pace as 3|5|7);
            setDurationWeeks(r.weeks);
            setInterests(r.interests.join(', '));
            setStrengths(r.strengths.join(', '));
            setExperience(r.experience.join(', '));
            setGoals('Generate a practical plan and build a small portfolio in 6–8 weeks.');
            setSkills(r.skills as any);
            setMode('survey');
          }}
        >Randomize</Button>
      </div>
      <p className="text-xs text-slate-600">Tip: Survey and Resume modes feed the same pipeline. Resume can auto-fill your Interests/Strengths/Experience and skills with levels.</p>

      {formError && <p className="text-red-600">{formError}</p>}
      {error && <p className="text-red-600">{error}</p>}

      {/* Profile & Preferences */}
      <section className="border rounded-lg p-4 space-y-6">
        <h3 className="text-lg font-semibold">Profile & Preferences</h3>
        <div className="grid md:grid-cols-2 gap-6">
          <Input label="Profile Label (optional)" placeholder="e.g., Riya – Class 12, PCM" value={label} onChange={e=>setLabel(e.target.value)} />
          <Input label="Age" type="number" value={age} onChange={e=>setAge(parseInt(e.target.value))} min={13} max={65} required />
          <Input label="Education" placeholder="e.g., Class 12, B.Tech CSE" value={education} onChange={e=>setEducation(e.target.value)} required />
          <div>
            <label className="block text-sm font-medium">Weekly Pace</label>
            <div className="mt-2 flex gap-4 text-sm" role="radiogroup" aria-label="Weekly pace">
              {[3,5,7].map((p)=> (
                <label key={p} className="flex items-center gap-2">
                  <input type="radio" name="pace" checked={pace===p} onChange={() => setPace(p as 3|5|7)} />
                  <span>{p} days/week</span>
                </label>
              ))}
            </div>
            <p className="text-xs text-slate-500 mt-1">How many days per week do you want tasks? You can change this later.</p>
          </div>
          {mode==='survey' && (
            <>
              <Input label="Career Interests (comma-separated)" placeholder="Frontend Developer, Data Analyst" value={interests} onChange={e=>setInterests(e.target.value)} required={mode==='survey'} />
              <Input label="Strengths (comma-separated)" placeholder="communication, problem-solving" value={strengths} onChange={e=>setStrengths(e.target.value)} required={mode==='survey'} />
              <Input label="Experience (optional, comma-separated)" placeholder="coding competitions, personal portfolio" value={experience} onChange={e=>setExperience(e.target.value)} />
            </>
          )}
          <div className="grid gap-2">
            <Textarea label="Goals" rows={3} value={goals} onChange={e=>setGoals(e.target.value)} hint={`Describe what you want to achieve in the next ${durationWeeks || 8} weeks.`} required={mode==='survey'} />
          </div>
          <div>
            <label className="block text-sm font-medium">Plan length (weeks)</label>
            <input type="number" min={1} max={52} value={durationWeeks} onChange={e=>setDurationWeeks(Math.max(1, Math.min(52, parseInt(e.target.value || '0') || 0)))} className="mt-1 border rounded px-3 py-2 w-full" />
            <p className="text-xs text-slate-500 mt-1">Choose a plan duration (1–52 weeks). The plan and resources will adapt.</p>
          </div>
        </div>
      </section>

      {/* Skills with levels (hidden in resume mode to avoid duplication; resume suggestions will populate skills) */}
      {mode==='survey' && (
        <section className="space-y-3 border rounded-lg p-4">
          <h3 className="text-lg font-semibold">Skills & Levels (optional)</h3>
          <p className="text-sm text-slate-600">Add skills you already know and select your level. This helps refine gap analysis.</p>
          <div className="flex flex-wrap gap-3 items-end">
            <div className="flex-1 min-w-[220px]">
              <Input label="Skill name" placeholder="e.g., JavaScript" value={skillName} onChange={e=>setSkillName(e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium">Level</label>
              <select className="mt-1 border rounded px-3 py-2 text-sm" value={skillLevel} onChange={e=>setSkillLevel(e.target.value as any)}>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
            <Button type="button" onClick={() => {
              const name = skillName.trim();
              if (!name) return;
              setSkills(prev => {
                const exists = prev.some(s => s.name.toLowerCase() === name.toLowerCase());
                if (exists) return prev.map(s => s.name.toLowerCase() === name.toLowerCase() ? { ...s, level: skillLevel } : s);
                return [...prev, { name, level: skillLevel }];
              });
              setSkillName('');
              setSkillLevel('beginner');
            }}>Add Skill</Button>
          </div>
          {skills.length > 0 && (
            <div className="space-y-2">
              <ul className="divide-y rounded border">
                {skills.map((s, idx) => (
                  <li key={idx} className="flex items-center justify-between px-3 py-2 text-sm">
                    <div>
                      <span className="font-medium">{s.name}</span>
                      <span className="text-slate-500"> — {s.level}</span>
                    </div>
                    <div className="flex gap-2">
                      <Button type="button" variant="secondary" onClick={() => {
                        // cycle level
                        setSkills(prev => prev.map((x,i) => i===idx ? { ...x, level: x.level === 'beginner' ? 'intermediate' : x.level === 'intermediate' ? 'advanced' : 'beginner' } : x));
                      }}>Change Level</Button>
                      <Button type="button" variant="secondary" onClick={() => setSkills(prev => prev.filter((_,i)=>i!==idx))}>Remove</Button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {mode === 'resume' && (
        <section className="space-y-4 border rounded-lg p-4">
          <div>
            <label className="block text-sm font-medium">Upload Resume (PDF, DOCX, or TXT)</label>
            <div className="mt-1 flex items-center gap-3">
              <input type="file" accept=".pdf,.docx,.txt" onChange={e=>onResumeSelected(e.target.files?.[0] || null)} disabled={uploadingResume} />
              {uploadingResume && <span className="text-xs text-slate-600">Parsing…</span>}
            </div>
            {resumeInfo && <p className="text-xs text-slate-500 mt-1">Extracted ~{resumeInfo.bytes} characters</p>}
          </div>
          {resumeText && (
            <div className="flex items-center gap-3">
              <Button type="button" variant="secondary"
                onClick={() => {
                  const hints = extractFromResumeText(resumeText);
                  const mergedInterests = Array.from(new Set((interests + (interests? ', ' : '') + hints.interests.join(', ')).split(',').map(s=>s.trim()).filter(Boolean))).join(', ');
                  const mergedStrengths = Array.from(new Set((strengths + (strengths? ', ' : '') + hints.strengths.join(', ')).split(',').map(s=>s.trim()).filter(Boolean))).join(', ');
                  const mergedExperience = Array.from(new Set((experience + (experience? ', ' : '') + hints.experience.join(', ')).split(',').map(s=>s.trim()).filter(Boolean))).join(', ');
                  setInterests(mergedInterests);
                  setStrengths(mergedStrengths);
                  setExperience(mergedExperience);
                  // extract skills with levels and merge into skills list
                  const extracted = extractSkillsFromResume(resumeText);
                  setSkills(prev => {
                    const map = new Map(prev.map(s => [s.name.toLowerCase(), s]));
                    for (const sk of extracted) {
                      const key = sk.name.toLowerCase();
                      if (!map.has(key)) map.set(key, { name: sk.name, level: sk.level });
                    }
                    return Array.from(map.values()).slice(0, 20);
                  });
                  // toast with counts
                  addToast?.({ type: 'info', message: `Extracted ${extracted.length} skills, ${hints.interests.length} interests, ${hints.strengths.length} strengths.` });
                }}>
                Suggest from resume
              </Button>
              <span className="text-xs text-slate-500">We’ll prefill Interests/Strengths/Experience. You can edit before generating.</span>
            </div>
          )}
          {resumeText && (
            <div>
              <label className="block text-sm font-medium">Extract Preview</label>
              <Textarea value={resumeText.slice(0, 800)} readOnly rows={6} className="text-xs" />
              <p className="text-xs text-slate-500 mt-1">Previewing first 800 characters sent to the model.</p>
            </div>
          )}
        </section>
      )}

      <div className="flex gap-3">
        <Button type="submit" disabled={loading} loading={loading}>Save & Generate Plan</Button>
      </div>
    </form>
  );
}
