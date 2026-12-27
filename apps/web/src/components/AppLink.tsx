import type { AnchorHTMLAttributes, ReactElement } from 'react';
import { Link, useInRouterContext } from 'react-router-dom';

export interface AppLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  readonly to: string;
}

/**
 * Internal app link: React Router `Link` inside a router, plain anchor in isolated tests.
 * Keeps SPA navigation in the app and router-less component tests mountable.
 */
export function AppLink({ to, children, ...props }: AppLinkProps): ReactElement {
  const inRouter = useInRouterContext();

  if (inRouter) {
    return (
      <Link to={to} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <a href={to} {...props}>
      {children}
    </a>
  );
}
