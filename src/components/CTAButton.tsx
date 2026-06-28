import React from "react";

interface CTAButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "destructive" | "text";
  showArrow?: boolean;
  children: React.ReactNode;
  className?: string;
}

export default function CTAButton({
  variant = "primary",
  showArrow = true,
  children,
  className = "",
  ...props
}: CTAButtonProps) {
  let baseClass = "inline-flex items-center justify-center gap-2 text-[13px] font-medium rounded-full px-5 py-2.5 transition-all duration-200 group cursor-pointer outline-none";
  let variantClass = "";

  if (variant === "primary") {
    variantClass = "text-blue-500 border border-blue-400 bg-transparent hover:bg-blue-500 hover:text-white hover:border-blue-500";
  } else if (variant === "secondary") {
    variantClass = "text-gray-700 border border-gray-300 bg-transparent hover:bg-[#E4E4E2] hover:border-gray-400";
  } else if (variant === "destructive") {
    variantClass = "text-red-500 border border-red-300 bg-transparent hover:bg-red-500 hover:text-white hover:border-red-500";
  } else if (variant === "text") {
    baseClass = "inline-flex items-center gap-1.5 text-[11.5px] font-medium text-blue-500 hover:text-blue-600 transition-colors duration-200 group cursor-pointer outline-none";
  }

  return (
    <button className={`${baseClass} ${variantClass} ${className}`} {...props}>
      {children}
      {showArrow && (
        <span className="inline-block transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true">
          →
        </span>
      )}
    </button>
  );
}
