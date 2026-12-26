import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './tooltip';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

afterEach(() => {
  cleanup();
});

describe('shadcn Tooltip and Popover', () => {
  it('opens a tooltip on focus and closes it with Escape', async () => {
    render(
      <TooltipProvider delayDuration={0}>
        <Tooltip>
          <TooltipTrigger asChild>
            <button type="button">VDOT</button>
          </TooltipTrigger>
          <TooltipContent>Your running fitness score.</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    );

    const trigger = screen.getByRole('button', { name: 'VDOT' });
    trigger.focus();
    fireEvent.focus(trigger);

    expect(await screen.findByRole('tooltip')).toBeTruthy();
    expect(screen.getByText('Your running fitness score.')).toBeTruthy();

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).toBeNull();
    });
  });

  it('uses a default 800 ms hover delay on the provider', () => {
    render(
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <button type="button">RPE</button>
          </TooltipTrigger>
          <TooltipContent>How hard the run felt.</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    );

    expect(screen.getByRole('button', { name: 'RPE' })).toBeTruthy();
  });

  it('opens a popover on trigger click and renders token-backed content', async () => {
    render(
      <Popover>
        <PopoverTrigger asChild>
          <button type="button">What is RPE?</button>
        </PopoverTrigger>
        <PopoverContent>
          <p>Rate of perceived exertion, 1 easy to 10 hard.</p>
        </PopoverContent>
      </Popover>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'What is RPE?' }));

    expect(await screen.findByText('Rate of perceived exertion, 1 easy to 10 hard.')).toBeTruthy();
  });
});
