import React from "react";

interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  className?: string;
}

export function FormInput({ label, className = "", ...props }: FormInputProps) {
  return (
    <div className="flex flex-col gap-1 w-full">
      <label className="text-[11.5px] font-medium text-gray-400">
        {label}
      </label>
      <input
        className={`w-full rounded-xl px-5 py-2.5 text-[13px] font-normal text-gray-900 placeholder-gray-400 outline-none transition-colors duration-200 focus:ring-1 focus:ring-blue-400 ${className}`}
        style={{ backgroundColor: '#EDEDED' }}
        {...props}
      />
    </div>
  );
}

interface FormSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: { value: string; label: string }[];
  className?: string;
}

export function FormSelect({ label, options, className = "", ...props }: FormSelectProps) {
  return (
    <div className="flex flex-col gap-1 w-full">
      <label className="text-[11.5px] font-medium text-gray-400">
        {label}
      </label>
      <select
        className={`w-full rounded-xl px-5 py-2.5 text-[13px] font-normal text-gray-900 outline-none transition-colors duration-200 focus:ring-1 focus:ring-blue-400 appearance-none bg-no-repeat bg-[right_1.25rem_center] ${className}`}
        style={{
          backgroundColor: '#EDEDED',
          backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%239CA3AF' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><polyline points='6 9 12 15 18 9'></polyline></svg>")`,
          backgroundSize: "16px"
        }}
        {...props}
      >
        {options.map(opt => (
          <option key={opt.value} value={opt.value} className="bg-white">
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

interface FormTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  className?: string;
}

export function FormTextarea({ label, className = "", ...props }: FormTextareaProps) {
  return (
    <div className="flex flex-col gap-1 w-full">
      <label className="text-[11.5px] font-medium text-gray-400">
        {label}
      </label>
      <textarea
        className={`w-full rounded-xl px-5 py-2.5 text-[13px] font-normal text-gray-900 placeholder-gray-400 outline-none transition-colors duration-200 focus:ring-1 focus:ring-blue-400 resize-none h-20 ${className}`}
        style={{ backgroundColor: '#EDEDED' }}
        {...props}
      />
    </div>
  );
}
