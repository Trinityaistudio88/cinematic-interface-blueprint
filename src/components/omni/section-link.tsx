import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

interface SectionLinkProps {
  env: string;
  section?: string | null;
  className?: string;
  activeClassName?: string;
  children: ReactNode;
  onClick?: () => void;
  title?: string;
  "aria-label"?: string;
}

/** Link to any registered screen. Command's landing screen lives at "/". */
export function SectionLink({
  env,
  section,
  className,
  activeClassName,
  children,
  ...rest
}: SectionLinkProps) {
  const active = activeClassName ? { className: activeClassName } : {};
  const index = !section || section === "index";
  if (index && env === "command") {
    return (
      <Link
        to="/"
        className={className}
        activeProps={active}
        activeOptions={{ exact: true }}
        {...rest}
      >
        {children}
      </Link>
    );
  }
  if (index) {
    return (
      <Link
        to="/$env"
        params={{ env }}
        className={className}
        activeProps={active}
        activeOptions={{ exact: true }}
        {...rest}
      >
        {children}
      </Link>
    );
  }
  return (
    <Link
      to="/$env/$section"
      params={{ env, section }}
      className={className}
      activeProps={active}
      {...rest}
    >
      {children}
    </Link>
  );
}
