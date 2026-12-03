import React from 'react';

interface Win95WindowProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  headerRight?: React.ReactNode;
  muted?: boolean;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}

export const Win95Window: React.FC<Win95WindowProps> = ({
  title,
  subtitle,
  icon,
  headerRight,
  muted = false,
  className = '',
  bodyClassName = 'p-3 sm:p-4',
  children,
}) => {
  return (
    <section className={`win95-window flex flex-col ${className}`}>
      <div
        className={`flex items-center justify-between gap-2 px-2.5 py-1.5 ${
          muted ? 'win95-titlebar-muted' : 'win95-titlebar'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {icon && <span className="shrink-0 text-[#84CC16]">{icon}</span>}
          <h2 className="text-xs sm:text-[13px] font-bold tracking-wide truncate">{title}</h2>
          {subtitle && (
            <span className="hidden sm:inline text-[11px] text-white/75 font-mono truncate">
              · {subtitle}
            </span>
          )}
        </div>
        {headerRight && <div className="flex items-center gap-1.5 shrink-0">{headerRight}</div>}
      </div>
      <div className={bodyClassName}>{children}</div>
    </section>
  );
};
