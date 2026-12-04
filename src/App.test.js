import { fireEvent, render, screen, within } from '@testing-library/react';
import App from './App';

beforeEach(() => {
  window.localStorage.clear();
});

test('shows incident overview and seeded reports', () => {
  render(<App />);

  expect(screen.getByRole('heading', { name: /panel de incidencias/i })).toBeInTheDocument();
  expect(screen.getByText('No se puede acceder al sistema de ventas')).toBeInTheDocument();
  expect(screen.getByRole('combobox', { name: 'Cambiar estado de INC-1042' })).toHaveValue('En progreso');
});

test('registers a report, filters it, and updates its status', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: /reportar incidencia/i }));

  fireEvent.change(screen.getByLabelText('Título de la incidencia *'), {
    target: { value: 'Correo institucional fuera de servicio' },
  });
  fireEvent.change(screen.getByLabelText('Descripción *'), {
    target: { value: 'El equipo no puede enviar ni recibir correos.' },
  });
  fireEvent.change(screen.getByLabelText('Reportado por *'), {
    target: { value: 'Lucía Gómez' },
  });
  fireEvent.change(screen.getByLabelText('Ubicación'), {
    target: { value: 'Sede norte' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Registrar incidencia' }));

  expect(screen.getByText('Correo institucional fuera de servicio')).toBeInTheDocument();
  expect(screen.getByText(/fue registrada/i)).toBeInTheDocument();

  fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar incidencias' }), {
    target: { value: 'Lucía Gómez' },
  });
  expect(screen.getByText('Correo institucional fuera de servicio')).toBeInTheDocument();
  expect(screen.queryByText('Proyector no enciende')).not.toBeInTheDocument();

  const statusControl = screen.getAllByRole('combobox', { name: /cambiar estado de INC-/i })[0];
  fireEvent.change(statusControl, { target: { value: 'En progreso' } });
  expect(statusControl).toHaveValue('En progreso');
  expect(window.localStorage.getItem('mesa-incidencias')).toContain('Correo institucional fuera de servicio');
});

test('filters incident list by status', () => {
  render(<App />);
  fireEvent.change(screen.getByRole('combobox', { name: 'Filtrar por estado' }), {
    target: { value: 'Resuelta' },
  });

  const table = screen.getByRole('table');
  expect(within(table).getByText('Proyector no enciende')).toBeInTheDocument();
  expect(within(table).queryByText('No se puede acceder al sistema de ventas')).not.toBeInTheDocument();
});
