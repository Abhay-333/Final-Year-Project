function ProgressMeter({
  label,
  value,
  progress,
  helper,
  barClassName = "bg-cyan-300",
  className = "",
  labelClassName = "",
}) {
  return (
    <div className={className}>
      {(label || value) && (
        <div className={`flex items-center justify-between ${labelClassName}`.trim()}>
          <span>{label}</span>
          <span>{value}</span>
        </div>
      )}
      <div className="mt-2 h-2 rounded-full bg-white/10">
        <div
          className={`h-full rounded-full transition-all ${barClassName}`.trim()}
          style={{ width: `${progress}%` }}
        />
      </div>
      {helper ? <p className="mt-2 text-sm text-slate-300">{helper}</p> : null}
    </div>
  );
}

export default ProgressMeter;
