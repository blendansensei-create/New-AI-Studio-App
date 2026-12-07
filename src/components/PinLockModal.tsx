import React, { useEffect, useState } from 'react';
import { Delete, Lock, ShieldCheck } from 'lucide-react';

interface PinPadProps {
  title: string;
  subtitle: string;
  errorMessage?: string | null;
  verifying?: boolean;
  onComplete: (pin: string) => void;
}

export const PinPadCard: React.FC<PinPadProps> = ({
  title,
  subtitle,
  errorMessage,
  verifying = false,
  onComplete,
}) => {
  const [digits, setDigits] = useState<string>('');

  const appendDigit = (d: string) => {
    if (verifying || digits.length >= 4) return;
    const next = digits + d;
    setDigits(next);
    if (next.length === 4) {
      onComplete(next);
      setTimeout(() => setDigits(''), 350);
    }
  };

  const backspace = () => {
    if (verifying) return;
    setDigits((prev) => prev.slice(0, -1));
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        appendDigit(e.key);
      } else if (e.key === 'Backspace') {
        backspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'back'];

  return (
    <div className="max-w-sm mx-auto bg-[#FFFDF9] border border-[#DED7C6] rounded-2xl p-6 sm:p-8 text-center">
      <div className="w-12 h-12 mx-auto rounded-xl bg-[#EBF1EC] border border-[#1B4332]/20 flex items-center justify-center text-[#1B4332]">
        {verifying ? <ShieldCheck className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
      </div>
      <h2 className="mt-4 text-xl font-semibold text-[#1C2621]">{title}</h2>
      <p className="mt-1.5 text-xs text-[#526058] leading-relaxed">{subtitle}</p>

      {/* 4-Digit Indicator */}
      <div className="mt-6 flex items-center justify-center gap-3" aria-label="PIN entry">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`w-11 h-12 rounded-xl border flex items-center justify-center font-mono text-xl font-bold transition-colors ${
              i < digits.length
                ? 'border-[#1B4332] bg-[#EBF1EC] text-[#1B4332]'
                : 'border-[#DED7C6] bg-[#F7F4EC] text-[#9AA39C]'
            }`}
          >
            {i < digits.length ? '•' : ''}
          </div>
        ))}
      </div>

      {errorMessage && (
        <p role="alert" className="mt-3 text-xs font-medium text-[#B91C1C]">
          {errorMessage}
        </p>
      )}

      {/* Touch-Friendly 4x3 Numeric Pad */}
      <div className="mt-6 grid grid-cols-3 gap-2.5">
        {keys.map((k) => {
          if (k === 'clear') {
            return (
              <button
                key={k}
                type="button"
                onClick={() => setDigits('')}
                className="min-h-[52px] rounded-xl border border-[#EAE4D4] bg-[#F7F4EC] text-xs font-semibold text-[#526058] hover:bg-[#EFE9DA] cursor-pointer"
              >
                Clear
              </button>
            );
          }
          if (k === 'back') {
            return (
              <button
                key={k}
                type="button"
                onClick={backspace}
                aria-label="Delete digit"
                className="min-h-[52px] rounded-xl border border-[#EAE4D4] bg-[#F7F4EC] text-[#526058] hover:bg-[#EFE9DA] flex items-center justify-center cursor-pointer"
              >
                <Delete className="w-5 h-5" />
              </button>
            );
          }
          return (
            <button
              key={k}
              type="button"
              onClick={() => appendDigit(k)}
              className="min-h-[52px] rounded-xl border border-[#DED7C6] bg-[#FFFDF9] text-lg font-mono font-semibold text-[#1C2621] hover:bg-[#EBF1EC] hover:border-[#1B4332]/40 active:scale-[0.97] transition-all cursor-pointer"
            >
              {k}
            </button>
          );
        })}
      </div>
    </div>
  );
};
