function PanelSection({ eyebrow, title, children, className = "", actions }) {
  return (
    <section
      className={`rounded-[2rem] border border-white/10 bg-[#10192c]/90 p-5 ${className}`.trim()}
    >
      {(eyebrow || title || actions) && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            {eyebrow ? (
              <p className="text-xs uppercase tracking-[0.28em] text-slate-400">
                {eyebrow}
              </p>
            ) : null}
            {title ? (
              <h3 className="mt-2 text-xl font-semibold text-white">{title}</h3>
            ) : null}
          </div>
          {actions}
        </div>
      )}
      <div className={eyebrow || title || actions ? "mt-5" : ""}>{children}</div>
    </section>
  );
}

export default PanelSection;
