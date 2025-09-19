import OnboardingForm from '@/components/forms/OnboardingForm';
import Card from '@/components/ui/Card';

export default function OnboardingPage(){
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Tell us about yourself</h1>
      <Card>
        <OnboardingForm />
      </Card>
    </div>
  );
}
