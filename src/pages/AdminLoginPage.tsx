import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../components/Toast';

export const AdminLoginPage: React.FC = () => {
  const { signInGoogle, enterDemoMode } = useAppData();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      await signInGoogle();
      pushToast({
        title: 'Authenticated with Google Workspace',
        description: 'Firestore Admin & Workspace Dispatch actions are active.',
        tone: 'success',
      });
      navigate('/admin');
    } catch (err: any) {
      pushToast({
        title: 'Sign-In Cancelled or Blocked',
        description:
          err?.message ||
          'Popups may be restricted in preview; you can launch the Demo Workspace below.',
        tone: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDemoEnter = () => {
    enterDemoMode();
    navigate('/admin');
  };

  return (
    <div className="min-h-screen bg-[#07090D] text-[#E2E8F0] flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl bg-[#0F131A] border border-white/[0.1] p-8 space-y-6 shadow-2xl">
        <div className="flex flex-col items-center text-center space-y-3">
          <BrandLogo variant="emblem" />
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold text-white">
              Twin Technologies Command Center
            </h1>
            <p className="text-xs text-[#94A3B8]">
              Sign in with your authorized Google account to manage quotes, dispatch schedules, CRM
              sites, and Google Workspace automation.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleGoogleSignIn()}
            className="gsi-material-button w-full"
          >
            <div className="gsi-material-button-content-wrapper">
              <div className="gsi-material-button-icon">
                <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                </svg>
              </div>
              <span>{loading ? 'Connecting Google Account...' : 'Sign in with Google'}</span>
            </div>
          </button>

          <button
            type="button"
            onClick={handleDemoEnter}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] hover:border-[#00A3FF]/50 text-xs font-medium text-[#CBD5E1] hover:text-white transition-colors"
          >
            Open Demo Sandbox Workspace
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="rounded-lg bg-[#07090D] border border-white/[0.06] p-3 text-[11px] text-[#94A3B8] flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-[#00A3FF] shrink-0 mt-0.5" />
          <span>
            Connects Google Calendar, Gmail, Docs, Sheets, Tasks, Forms, and Contacts using scoped
            per-session tokens—never stored in browser storage.
          </span>
        </div>

        <div className="text-center">
          <Link to="/" className="text-xs text-[#94A3B8] hover:text-white">
            &larr; Back to Twin Technologies Public Site
          </Link>
        </div>
      </div>
    </div>
  );
};
