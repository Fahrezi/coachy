import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { Alert, AlertDescription, AlertTitle } from './alert';
import { ScrollArea } from './scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select';
import { Skeleton } from './skeleton';
import { Switch } from './switch';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from './table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './tabs';

afterEach(() => {
  cleanup();
});

describe('shared shadcn primitives', () => {
  it('renders accessible tabs with a selected state', () => {
    render(
      <Tabs defaultValue="training">
        <TabsList aria-label="Progress sections">
          <TabsTrigger value="training">Training</TabsTrigger>
          <TabsTrigger value="fitness">Fitness</TabsTrigger>
        </TabsList>
        <TabsContent value="training">Training panel</TabsContent>
        <TabsContent value="fitness">Fitness panel</TabsContent>
      </Tabs>,
    );

    expect(screen.getByRole('tab', { name: 'Training' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText('Training panel')).toBeTruthy();
    const fitness = screen.getByRole('tab', { name: 'Fitness' });
    fireEvent.mouseDown(fitness, { button: 0 });
    fireEvent.click(fitness);
    expect(fitness.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText('Fitness panel')).toBeTruthy();
  });

  it('toggles the switch and exposes its checked state', () => {
    let checked = false;
    render(
      <Switch
        aria-label="Demo switch"
        onCheckedChange={(value) => {
          checked = value;
        }}
      />,
    );

    const control = screen.getByRole('switch', { name: 'Demo switch' });
    expect(control.getAttribute('data-state')).toBe('unchecked');
    fireEvent.click(control);
    expect(checked).toBe(true);
    expect(control.getAttribute('data-state')).toBe('checked');
  });

  it('renders alerts, skeleton and a table with tokens and accessible structure', () => {
    const { container } = render(
      <div>
        <Alert variant="destructive">
          <AlertTitle>Could not save</AlertTitle>
          <AlertDescription>Try again.</AlertDescription>
        </Alert>
        <Skeleton className="h-4 w-24" />
        <Table>
          <TableCaption>Weekly plan</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>Day</TableHead>
              <TableHead>Run</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>Monday</TableCell>
              <TableCell>Easy run</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>,
    );

    expect(screen.getByRole('alert').textContent).toContain('Could not save');
    expect(container.querySelector('[data-slot="skeleton"]')?.getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByRole('table', { name: 'Weekly plan' })).toBeTruthy();
    expect(screen.getByRole('columnheader', { name: 'Day' })).toBeTruthy();
    expect(screen.getByText('Easy run')).toBeTruthy();
  });

  it('renders a select trigger and scroll area content', () => {
    render(
      <div>
        <Select>
          <SelectTrigger aria-label="Choose a template">
            <SelectValue placeholder="Template A" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="a">Template A</SelectItem>
          </SelectContent>
        </Select>
        <ScrollArea className="h-24">
          <p>Scrollable notes</p>
        </ScrollArea>
      </div>,
    );

    expect(screen.getByRole('combobox', { name: 'Choose a template' })).toBeTruthy();
    expect(screen.getByText('Scrollable notes')).toBeTruthy();
  });
});
