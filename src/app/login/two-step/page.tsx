import { TwoStepForm } from '@/components/Security';

export const metadata = { title: 'Enter your code' };

export default function TwoStep() {
  return (
    <main className="door">
      <h1>Enter your code</h1>
      <TwoStepForm />
    </main>
  );
}
