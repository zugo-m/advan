import Link from 'next/link';
import Image from 'next/image';
import Button from '@/components/ui/Button';

export default function Home(){
  return (
    <div className="space-y-12">
      {/* Hero */}
      <section className="grid md:grid-cols-2 gap-10 items-center">
        <div>
          <h1 className="text-3xl md:text-5xl font-extrabold mb-4 leading-tight">Plan your career with a personalized 8‑week roadmap</h1>
          <p className="text-slate-700 mb-6">Get tailored career recommendations, fill skill gaps, and practice interviews — powered by AI providers (local and cloud) such as Ollama, OpenAI, and Anthropic. Designed for Indian students.</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/onboarding"><Button size="lg">Get Started</Button></Link>
            <Link href="/dashboard"><Button variant="secondary" size="lg">View Dashboard</Button></Link>
          </div>
        </div>
        <div className="justify-self-center">
          <Image src="/logo.svg" width={260} height={260} alt="SCA" priority />
        </div>
      </section>

      {/* Features */}
      <section className="grid md:grid-cols-3 gap-6">
        <div className="border rounded-lg p-5 bg-white">
          <h3 className="text-lg font-semibold mb-1">Personalized Plan</h3>
          <p className="text-slate-600">An 8‑week learning plan adapted to your pace (3/5/7 days) with milestones and tasks.</p>
        </div>
        <div className="border rounded-lg p-5 bg-white">
          <h3 className="text-lg font-semibold mb-1">Skill Gaps & Resources</h3>
          <p className="text-slate-600">Know your strengths and gaps, and access curated resources with ratings and prerequisites.</p>
        </div>
        <div className="border rounded-lg p-5 bg-white">
          <h3 className="text-lg font-semibold mb-1">Interview Practice</h3>
          <p className="text-slate-600">Record answers, get structured feedback and scores, and track your progress over time.</p>
        </div>
      </section>
    </div>
  );
}
