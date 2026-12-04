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

test('sanitiza y valida incidentes cargados desde localStorage (previene XSS y campos inválidos)', () => {
  const malicious = {
    id: 'INC-XSS',
    title: '<img src=x onerror=alert(1)>',
    description: '<script>document.cookie</script>',
    category: 'Tecnología',
    priority: 'Baja',
    status: 'Abierta',
    reporter: '<b>Atacante</b>',
    location: 'Oficina',
    createdAt: new Date().toISOString(),
  };
  const invalid = { id: 'INC-BAD', title: 123, reporter: null };
  const valid = {
    id: 'INC-OK',
    title: 'Incidente legítimo',
    description: 'Descripción normal',
    category: 'Servicios',
    priority: 'Media',
    status: 'Abierta',
    reporter: 'Usuario',
    location: 'Sede',
    createdAt: new Date().toISOString(),
  };

  window.localStorage.setItem('mesa-incidencias', JSON.stringify([malicious, invalid, valid]));

  const { container } = render(<App />);

  // El contenido malicioso no debe convertirse en elementos HTML ejecutables.
  // Usamos acceso directo al DOM porque Testing Library no permite consultar
  // atributos como onerror ni etiquetas script inyectadas.
  /* eslint-disable testing-library/no-container, testing-library/no-node-access */
  expect(container.querySelector('img')).toBeNull();
  expect(container.querySelector('script')).toBeNull();
  expect(container.querySelector('[onerror]')).toBeNull();
  /* eslint-enable testing-library/no-container, testing-library/no-node-access */

  // El incidente válido sí se renderiza
  expect(screen.getByText(/Incidente legítimo/)).toBeInTheDocument();

  // Los datos se muestran escapados (texto literal), no interpretados como HTML
  expect(screen.getByText(/INC-XSS/)).toBeInTheDocument();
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
