import React from 'react';
import { SchoolCrest } from './SchoolCrest';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let friendly = 'An unexpected error occurred while syncing data.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error) {
        if (String(parsed.error).includes('Quota exceeded')) {
          friendly = 'Daily cloud sync quota has been reached. Local practice remains available until quota resets tomorrow.';
        } else if (String(parsed.error).includes('Missing or insufficient permissions')) {
          friendly = 'Access was denied for that cloud record. Please sign in again or check your pupil link.';
        } else {
          friendly = parsed.error;
        }
      }
    } catch {
      if (error?.message) friendly = error.message;
    }
    return { hasError: true, message: friendly };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F4EC] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#FFFDF9] border border-[#DED7C6] rounded-2xl p-8 text-center">
            <div className="flex justify-center mb-4">
              <SchoolCrest size={56} />
            </div>
            <h1 className="text-xl font-semibold text-[#1C2621]">St Kieran&apos;s Math App</h1>
            <p className="mt-2 text-sm text-[#526058] leading-relaxed">{this.state.message}</p>
            <button
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="mt-6 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1B4332] text-[#FFFDF9] text-sm font-medium hover:bg-[#143326] transition-colors"
            >
              Return to App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
