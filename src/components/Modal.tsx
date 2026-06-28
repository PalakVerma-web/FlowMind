import React from "react";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  badgeText?: string;
  children: React.ReactNode;
}

export default function Modal({ isOpen, onClose, title, badgeText, children }: ModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-[#f0f0ee]/85 z-50 flex items-center justify-center p-4">
      {/* Container: Type B rounded-xl with generous padding */}
      <div
        className="w-full max-w-md rounded-xl p-6 relative flex flex-col gap-4 animate-[fadeIn_0.2s_ease-out]"
        style={{ backgroundColor: '#EDEDED' }}
      >
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 transition-colors duration-200"
          aria-label="Close modal"
        >
          ✕
        </button>

        <div>
          {badgeText && (
            <p className="text-[11.5px] font-medium text-blue-500 mb-1.5 uppercase tracking-wide">
              {badgeText}
            </p>
          )}
          <h2 className="text-[1.5rem] font-medium text-gray-900 tracking-tight leading-[1.15]">
            {title}
          </h2>
        </div>

        <div className="flex flex-col gap-3">
          {children}
        </div>
      </div>
    </div>
  );
}
