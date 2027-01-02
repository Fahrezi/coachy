import type { HTMLAttributes, TableHTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from 'react';

import { cn } from '../../lib/utils';

export function Table({ className, ...props }: TableHTMLAttributes<HTMLTableElement>): React.ReactElement {
  return (
    <div className="w-full overflow-x-auto">
      <table
        data-slot="table"
        className={cn('w-full caption-bottom border-collapse text-sm', className)}
        {...props}
      />
    </div>
  );
}

export function TableHeader({ className, ...props }: HTMLAttributes<HTMLTableSectionElement>): React.ReactElement {
  return <thead data-slot="table-header" className={cn('[&_tr]:border-b [&_tr]:border-[var(--border)]', className)} {...props} />;
}

export function TableBody({ className, ...props }: HTMLAttributes<HTMLTableSectionElement>): React.ReactElement {
  return <tbody data-slot="table-body" className={cn('[&_tr:last-child]:border-0', className)} {...props} />;
}

export function TableRow({ className, ...props }: HTMLAttributes<HTMLTableRowElement>): React.ReactElement {
  return <tr data-slot="table-row" className={cn('border-b border-[var(--border)]', className)} {...props} />;
}

export function TableHead({ className, ...props }: ThHTMLAttributes<HTMLTableCellElement>): React.ReactElement {
  return (
    <th
      data-slot="table-head"
      scope="col"
      className={cn('px-4 py-3 text-left align-middle text-sm font-medium text-[var(--muted-foreground)]', className)}
      {...props}
    />
  );
}

export function TableCell({ className, ...props }: TdHTMLAttributes<HTMLTableCellElement>): React.ReactElement {
  return <td data-slot="table-cell" className={cn('px-4 py-3 align-middle text-[var(--foreground)]', className)} {...props} />;
}

export function TableCaption({ className, ...props }: HTMLAttributes<HTMLTableCaptionElement>): React.ReactElement {
  return <caption data-slot="table-caption" className={cn('mt-2 text-sm text-[var(--muted-foreground)]', className)} {...props} />;
}
