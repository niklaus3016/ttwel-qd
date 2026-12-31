import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gradient-to-br from-[#FFF4F6] via-[#FFF9F7] to-[#FFF0EA] flex flex-col items-center justify-center p-6 text-center text-[#1F1618]">
          <div className="w-14 h-14 rounded-2xl bg-[#FFF0F3] text-[#E11D48] flex items-center justify-center text-[22px] font-black shadow-sm">
            520
          </div>
          <h2 className="mt-4 text-[16px] font-bold">页面开小差了</h2>
          <p className="mt-1.5 text-[12.5px] text-[#877276] max-w-[240px]">
            请点击下方按钮重新加载，您的金币与进度数据安全无损
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 h-[40px] px-7 rounded-full bg-gradient-to-r from-[#E11D48] to-[#FB6038] text-white text-[13.5px] font-bold shadow-[0_8px_20px_-6px_rgba(225,29,72,0.48)] active:scale-95 transition-transform cursor-pointer"
          >
            重新加载
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
