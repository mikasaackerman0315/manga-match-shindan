import { ArrowRightIcon } from "./UiIcons";

export function PageContainer({ as: Tag = "div", className = "", children }) {
  return <Tag className={`page-container ${className}`}>{children}</Tag>;
}

export function PageIntro({ eyebrow, title, description, actions, className = "" }) {
  return (
    <div className={`page-intro ${className}`}>
      {eyebrow ? <p className="page-eyebrow">{eyebrow}</p> : null}
      <h1 className="page-title">{title}</h1>
      {description ? <p className="page-description">{description}</p> : null}
      {actions ? <div className="mt-6 flex flex-wrap gap-3">{actions}</div> : null}
    </div>
  );
}

export function SectionHeader({ eyebrow, title, description, action, className = "" }) {
  return (
    <div className={`section-header ${className}`}>
      <div>
        {eyebrow ? <p className="page-eyebrow">{eyebrow}</p> : null}
        <h2 className="section-title">{title}</h2>
        {description ? <p className="section-description">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function PrimaryButton({ as: Tag = "button", className = "", children, ...props }) {
  return <Tag className={`ui-button ui-button-primary ${className}`} {...props}>{children}</Tag>;
}

export function SecondaryButton({ as: Tag = "button", className = "", children, ...props }) {
  return <Tag className={`ui-button ui-button-secondary ${className}`} {...props}>{children}</Tag>;
}

export function TextLink({ href, className = "", children }) {
  return <a href={href} className={`ui-text-link ${className}`}>{children}<ArrowRightIcon className="h-4 w-4" /></a>;
}

export function Tag({ children, tone = "neutral", className = "" }) {
  return <span className={`ui-tag ui-tag-${tone} ${className}`}>{children}</span>;
}

export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="empty-state">
      {icon ? <div className="empty-state-icon">{icon}</div> : null}
      <h2 className="text-lg font-semibold text-[var(--text-primary)]">{title}</h2>
      {description ? <p className="mt-2 max-w-md text-sm leading-6 text-[var(--text-secondary)]">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
