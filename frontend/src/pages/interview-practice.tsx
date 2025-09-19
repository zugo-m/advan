import { useEffect, useRef, useState } from 'react';
import Card from '@/components/ui/Card';
import { useApp } from '@/context/AppContext';
import { api } from '@/lib/api';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Textarea from '@/components/ui/Textarea';

export default function InterviewPracticePage(){
  const { profile, addToast } = useApp();
  const [recording, setRecording] = useState(false);
  const [mediaSupported, setMediaSupported] = useState(false);
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [question, setQuestion] = useState('Tell me about a challenging project you worked on.');
  const [transcript, setTranscript] = useState('');
  const [attemptId, setAttemptId] = useState<number | null>(null);
  const [score, setScore] = useState<any>(null);
  const [busyUpload, setBusyUpload] = useState(false);
  const [busyScore, setBusyScore] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const supported = typeof navigator !== 'undefined'
        && 'mediaDevices' in navigator
        && typeof (navigator.mediaDevices as any).getUserMedia === 'function';
      setMediaSupported(!!supported);
    }
  }, []);

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      chunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        const b = new Blob(chunksRef.current, { type: 'audio/webm' });
        setBlob(b);
        const url = URL.createObjectURL(b);
        setMediaUrl(url);
        if (timerRef.current) { window.clearInterval(timerRef.current); timerRef.current = null; }
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setRecording(true);
      setSeconds(0);
      timerRef.current = window.setInterval(() => setSeconds(prev => prev + 1), 1000);
    } catch (e: any) {
      addToast({ type: 'error', message: e?.message || 'Mic permission denied' });
    }
  };

  const stop = () => {
    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current?.stream.getTracks().forEach(t => t.stop());
    setRecording(false);
    if (timerRef.current) { window.clearInterval(timerRef.current); timerRef.current = null; }
  };

  const upload = async () => {
    try {
      if (!profile?.id) { addToast({ type: 'error', message: 'Create a profile first (Onboarding)' }); return; }
      if (!blob) { addToast({ type: 'error', message: 'Record something first' }); return; }
      const file = new File([blob], 'answer.webm', { type: 'audio/webm' });
      setBusyUpload(true);
      const out = await api.interviewUpload(profile.id, file, question, transcript || undefined);
      setAttemptId(out.attemptId);
      addToast({ type: 'success', message: 'Uploaded' });
    } catch (e: any) {
      addToast({ type: 'error', message: e?.message || 'Upload failed' });
    } finally {
      setBusyUpload(false);
    }
  };

  const scoreNow = async () => {
    try {
      const payload: any = attemptId ? { attemptId } : { transcript };
      setBusyScore(true);
      const out = await api.interviewScore(payload);
      setScore(out.score);
      addToast({ type: 'success', message: 'Scored' });
    } catch (e: any) {
      addToast({ type: 'error', message: e?.message || 'Score failed' });
    } finally {
      setBusyScore(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Interview Practice</h1>
      <Card title="Record your answer">
        <div className="space-y-3">
          <Input label="Question" value={question} onChange={e=>setQuestion(e.target.value)} />
          <Textarea label="Transcript (optional)" rows={4} value={transcript} onChange={e=>setTranscript(e.target.value)} />

          <div className="flex items-center gap-2 flex-wrap">
            {mediaSupported ? (
              recording ? (
                <Button variant="danger" onClick={stop}>Stop</Button>
              ) : (
                <Button onClick={start}>Start Recording</Button>
              )
            ) : (
              <p className="text-slate-600 text-sm">Recording not supported in this browser</p>
            )}
            <Button variant="secondary" onClick={()=>{ setBlob(null); setMediaUrl(null); setAttemptId(null); setScore(null); setSeconds(0); }}>Reset</Button>
            <Button variant="secondary" onClick={upload} disabled={!blob || !profile?.id} loading={busyUpload}>Upload</Button>
            <Button variant="primary" onClick={scoreNow} disabled={!attemptId && !transcript} loading={busyScore}>Score</Button>
          </div>
          <div className="flex items-center justify-between text-sm text-slate-600">
            <div>{recording ? `Recording… ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}` : (blob ? 'Recorded clip ready' : 'No recording yet')}</div>
            {mediaUrl && <audio controls src={mediaUrl} className="w-[240px]" />}
          </div>
        </div>
      </Card>

      {score && (
        <Card title="Results">
          <div className="space-y-3 text-slate-700">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-sm">Overall: {score.overall}</span>
              <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-sm">Communication: {score.categories?.communication}</span>
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-sm">Structure: {score.categories?.structure}</span>
              <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-sm">Technical: {score.categories?.technicalDepth}</span>
            </div>
            <div>
              <p className="font-medium">Feedback:</p>
              <p className="text-sm">{score.feedback?.summary}</p>
              <ul className="list-disc list-inside text-sm">
                {(score.feedback?.tips || []).map((t: string, i: number) => <li key={i}>{t}</li>)}
              </ul>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
