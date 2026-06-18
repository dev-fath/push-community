import { Suspense } from 'react';
import { LoginForm } from './login-form';

export default function LoginPage() {
  return (
    <div className="container" style={{ maxWidth: 420 }}>
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  );
}
