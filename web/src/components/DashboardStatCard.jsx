import React from "react";

function DashboardStatCard({
  label,
  value,
  description,
  className = "",
  valueClassName = "",
  labelClassName = "",
  descriptionClassName = "",
  footer,
  progress,
  progressClassName = "bg-cyan-300",
}) {
  // Flaw Fix: Ensure progress stays strictly between 0 and 100
  const clampedProgress =
    progress !== undefined ? Math.min(Math.max(progress, 0), 100) : undefined;

  return (
    <article
      // Flaw Fix: Replaced 'border-white/8' with 'border-white/10' for standard Tailwind support
      className={`rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4 ${className}`.trim()}
    >
      <p className={`text-sm text-slate-400 ${labelClassName}`.trim()}>
        {label}
      </p>
      
      <p className={`mt-2 text-3xl font-semibold text-white ${valueClassName}`.trim()}>
        {value}
      </p>
      
      {/* Flaw Fix: Cleaner conditional rendering using && */}
      {description && (
        <p className={`mt-2 text-sm leading-6 text-slate-400 ${descriptionClassName}`.trim()}>
          {description}
        </p>
      )}
      
      {clampedProgress !== undefined && (
        // Flaw Fix: Added w-full and Accessibility (a11y) tags
        <div 
          className="mt-4 h-2 w-full rounded-full bg-white/10"
          role="progressbar"
          aria-valuenow={clampedProgress}
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <div
            // Flaw Fix: Added duration-300 for smooth width transitions
            className={`h-full rounded-full transition-all duration-300 ${progressClassName}`.trim()}
            style={{ width: `${clampedProgress}%` }}
          />
        </div>
      )}
      
      {footer && <div className="mt-3">{footer}</div>}
    </article>
  );
}

export default DashboardStatCard;