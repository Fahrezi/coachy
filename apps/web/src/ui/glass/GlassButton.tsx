import type { ReactElement } from 'react';

import { Button, type ButtonProps } from '../../components/ui/button';

export type GlassButtonVariant = 'primary' | 'secondary' | 'ghost';

export interface GlassButtonProps extends Omit<ButtonProps, 'variant' | 'asChild'> {
  readonly variant?: GlassButtonVariant;
  readonly className?: string;
}

/**
 * Legacy button name kept as a bridge over the shadcn `Button`. It stays a native
 * `<button type="button">` so Enter and Space activate it with no extra key handling.
 */
export function GlassButton({
  variant = 'primary',
  className,
  ...rest
}: GlassButtonProps): ReactElement {
  const mapped =
    variant === 'primary' ? 'default' : variant === 'secondary' ? 'secondary' : 'ghost';

  return <Button variant={mapped} className={className} {...rest} />;
}
