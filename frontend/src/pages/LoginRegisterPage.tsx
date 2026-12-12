import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';
import { useAuth } from '../hooks/useAuth';
import { useUiStore } from '../store/uiStore';
import { useI18n } from '../i18n';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';

export const LoginRegisterPage: React.FC = () => {
  const { t } = useI18n();
  const { setSession } = useAuth();
  const addToast = useUiStore((s) => s.addToast);
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res =
        mode === 'login'
          ? await authService.login(email, password)
          : await authService.register({ email, password, firstName, lastName });
      setSession(res.user, res.token);
      addToast('success', `Benvenuto ${res.user.firstName}!`);
      navigate('/');
    } catch (err) {
      addToast('error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleMock = async () => {
    setLoading(true);
    try {
      const res = await authService.googleMockLogin({
        email: email || 'spettatore.google@example.com',
        firstName: firstName || 'Giulia',
        lastName: lastName || 'Verdi',
      });
      setSession(res.user, res.token);
      addToast('success', 'Accesso Google completato!');
      navigate('/');
    } catch (err) {
      addToast('error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-6">
      <Card className="p-6 sm:p-8 space-y-5">
        <div className="text-center">
          <h1 className="font-display text-3xl font-bold text-velvet-950">
            {mode === 'login' ? t('auth.loginTitle') : t('auth.registerTitle')}
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label={t('auth.firstName')}
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
              <Input
                label={t('auth.lastName')}
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
          )}

          <Input
            label={t('auth.email')}
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <Input
            label={t('auth.password')}
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <Button type="submit" size="lg" className="w-full" isLoading={loading}>
            {mode === 'login' ? t('auth.loginBtn') : t('auth.registerBtn')}
          </Button>
        </form>

        <div className="relative flex items-center justify-center">
          <span className="h-px w-full bg-ivory-200" />
          <span className="bg-white px-3 text-xs uppercase text-slate-400">oppure</span>
          <span className="h-px w-full bg-ivory-200" />
        </div>

        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={handleGoogleMock}
          isLoading={loading}
        >
          {t('auth.googleBtn')}
        </Button>

        <button
          type="button"
          onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
          className="w-full text-center text-xs font-semibold text-velvet-700 hover:underline"
        >
          {mode === 'login' ? t('auth.switchToRegister') : t('auth.switchToLogin')}
        </button>
      </Card>
    </div>
  );
};
