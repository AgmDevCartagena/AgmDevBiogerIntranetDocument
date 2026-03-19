import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { ProcessesNavbar } from '@/components/processes-navbar';

function renderNavbar(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ProcessesNavbar />
    </MemoryRouter>,
  );
}

describe('ProcessesNavbar', () => {
  it('should render all navigation items', () => {
    renderNavbar();
    expect(screen.getByText('Gestión Integral')).toBeInTheDocument();
    expect(screen.getByText('Mapa de Procesos')).toBeInTheDocument();
    expect(screen.getByText('Objetivos del SGI')).toBeInTheDocument();
    expect(screen.getByText('Políticas del SGI')).toBeInTheDocument();
  });

  it('should highlight active link', () => {
    renderNavbar('/pages/process-map');
    const activeLink = screen.getByText('Mapa de Procesos');
    expect(activeLink.className).toContain('border-primary');
  });

  it('should not highlight inactive links', () => {
    renderNavbar('/pages/process-map');
    const inactiveLink = screen.getByText('Gestión Integral');
    expect(inactiveLink.className).not.toContain('border-primary');
  });

  it('should have correct link targets', () => {
    renderNavbar();
    expect(screen.getByText('Gestión Integral').closest('a')).toHaveAttribute(
      'href',
      '/processes/gestion-integral',
    );
    expect(screen.getByText('Mapa de Procesos').closest('a')).toHaveAttribute(
      'href',
      '/pages/process-map',
    );
  });
});
