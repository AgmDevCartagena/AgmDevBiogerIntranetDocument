import { describe, it, expect } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { BreadcrumbProvider, useBreadcrumb } from '@/context/BreadcrumbContext';

function TestConsumer() {
  const { breadcrumbs, setBreadcrumbs } = useBreadcrumb();
  return (
    <div>
      <ul data-testid="crumbs">
        {breadcrumbs.map((b, i) => (
          <li key={i}>{b.label}</li>
        ))}
      </ul>
      <button onClick={() => setBreadcrumbs([['Procesos', '/processes']])}>
        Set
      </button>
    </div>
  );
}

describe('BreadcrumbContext', () => {
  it('should provide GAN DYNAMIC as default breadcrumb', () => {
    render(
      <BreadcrumbProvider>
        <TestConsumer />
      </BreadcrumbProvider>,
    );

    const items = screen.getByTestId('crumbs').querySelectorAll('li');
    expect(items).toHaveLength(1);
    expect(items[0].textContent).toBe('GAN DYNAMIC');
  });

  it('should update breadcrumbs when setBreadcrumbs is called', () => {
    render(
      <BreadcrumbProvider>
        <TestConsumer />
      </BreadcrumbProvider>,
    );

    act(() => {
      screen.getByText('Set').click();
    });

    const items = screen.getByTestId('crumbs').querySelectorAll('li');
    expect(items).toHaveLength(2);
    expect(items[0].textContent).toBe('GAN DYNAMIC');
    expect(items[1].textContent).toBe('Procesos');
  });

  it('should return noop context outside provider', () => {
    render(<TestConsumer />);
    const items = screen.getByTestId('crumbs').querySelectorAll('li');
    expect(items).toHaveLength(0);
  });
});
