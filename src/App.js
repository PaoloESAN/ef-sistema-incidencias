import React, { useEffect, useMemo, useState } from 'react';
import './App.css';

const STORAGE_KEY = 'mesa-incidencias';
const statuses = ['Abierta', 'En progreso', 'Resuelta'];
const priorities = ['Alta', 'Media', 'Baja'];
const categories = ['Tecnología', 'Infraestructura', 'Seguridad', 'Servicios', 'Otro'];

/* ---------- Seguridad: saneamiento y validación de datos de localStorage ---------- */

/**
 * Escapa caracteres HTML para evitar que contenido inyectado en localStorage
 * se interprete como HTML/JS si en el futuro se renderiza con innerHTML
 * o se muestra en atributos del DOM.
 */
const escapeHtml = (text) => {
  if (typeof text !== 'string') return String(text ?? '');
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

/**
 * Valida que un objeto incidente tenga todos los campos esperados y que
 * sean del tipo correcto (string). Descarta objetos malformados.
 */
const isValidIncident = (incident) => {
  if (!incident || typeof incident !== 'object') return false;
  const requiredStringFields = [
    'id',
    'title',
    'description',
    'category',
    'priority',
    'status',
    'reporter',
    'location',
    'createdAt',
  ];
  return requiredStringFields.every((field) => typeof incident[field] === 'string');
};

/**
 * Devuelve una copia del incidente con todos sus campos de texto escapados.
 */
const sanitizeIncident = (incident) => ({
  id: escapeHtml(incident.id),
  title: escapeHtml(incident.title),
  description: escapeHtml(incident.description),
  category: escapeHtml(incident.category),
  priority: escapeHtml(incident.priority),
  status: escapeHtml(incident.status),
  reporter: escapeHtml(incident.reporter),
  location: escapeHtml(incident.location),
  createdAt: escapeHtml(incident.createdAt),
});

const daysAgo = (days) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
};

const sampleIncidents = [
  {
    id: 'INC-1042',
    title: 'No se puede acceder al sistema de ventas',
    description: 'El equipo de ventas recibe un error al iniciar sesión.',
    category: 'Tecnología',
    priority: 'Alta',
    status: 'En progreso',
    reporter: 'María López',
    location: 'Oficina central',
    createdAt: daysAgo(0),
  },
  {
    id: 'INC-1041',
    title: 'Filtración de agua en sala de reuniones',
    description: 'Se observa humedad junto a la ventana de la sala 3.',
    category: 'Infraestructura',
    priority: 'Media',
    status: 'Abierta',
    reporter: 'Carlos Ruiz',
    location: 'Piso 2 · Sala 3',
    createdAt: daysAgo(1),
  },
  {
    id: 'INC-1040',
    title: 'Proyector no enciende',
    description: 'El proyector de la sala de capacitación no responde.',
    category: 'Tecnología',
    priority: 'Baja',
    status: 'Resuelta',
    reporter: 'Ana Torres',
    location: 'Piso 1 · Sala de capacitación',
    createdAt: daysAgo(2),
  },
  {
    id: 'INC-1039',
    title: 'Luminaria fundida en el estacionamiento',
    description: 'La luminaria del acceso norte permanece apagada.',
    category: 'Servicios',
    priority: 'Media',
    status: 'Abierta',
    reporter: 'Diego Pérez',
    location: 'Estacionamiento norte',
    createdAt: daysAgo(3),
  },
];

const getStoredIncidents = () => {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return { incidents: sampleIncidents, error: '' };
    const incidents = JSON.parse(stored);
    if (!Array.isArray(incidents)) throw new Error('El formato guardado no es válido.');
    const safeIncidents = incidents.filter(isValidIncident).map(sanitizeIncident);
    return { incidents: safeIncidents, error: '' };
  } catch {
    return {
      incidents: sampleIncidents,
      error: 'No se pudieron leer los datos guardados. Se muestran datos de ejemplo.',
    };
  }
};

const formatDate = (date) =>
  new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(date)
  );

function App() {
  const [storedState] = useState(getStoredIncidents);
  const [incidents, setIncidents] = useState(storedState.incidents);
  const [storageError, setStorageError] = useState(storedState.error);
  const [activeView, setActiveView] = useState('dashboard');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Todos los estados');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: categories[0],
    priority: 'Media',
    reporter: '',
    location: '',
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(incidents));
      setStorageError('');
    } catch {
      setStorageError('No se pudieron guardar los cambios en este navegador.');
    }
  }, [incidents]);

  const summary = useMemo(() => ({
    total: incidents.length,
    open: incidents.filter((incident) => incident.status === 'Abierta').length,
    inProgress: incidents.filter((incident) => incident.status === 'En progreso').length,
    highPriority: incidents.filter(
      (incident) => incident.priority === 'Alta' && incident.status !== 'Resuelta'
    ).length,
  }), [incidents]);

  const visibleIncidents = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('es');
    return incidents.filter((incident) => {
      const matchesStatus = statusFilter === 'Todos los estados' || incident.status === statusFilter;
      const searchable = `${incident.id} ${incident.title} ${incident.category} ${incident.reporter}`
        .toLocaleLowerCase('es');
      return matchesStatus && searchable.includes(query);
    });
  }, [incidents, search, statusFilter]);

  const updateForm = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
  };

  const submitIncident = (event) => {
    event.preventDefault();
    const newIncident = {
      id: `INC-${Date.now().toString().slice(-6)}`,
      title: escapeHtml(form.title),
      description: escapeHtml(form.description),
      category: escapeHtml(form.category),
      priority: escapeHtml(form.priority),
      status: 'Abierta',
      reporter: escapeHtml(form.reporter),
      location: escapeHtml(form.location),
      createdAt: new Date().toISOString(),
    };
    setIncidents((current) => [newIncident, ...current]);
    setForm({
      title: '',
      description: '',
      category: categories[0],
      priority: 'Media',
      reporter: '',
      location: '',
    });
    setIsFormOpen(false);
    setActiveView('incidents');
    setNotice(`La incidencia ${newIncident.id} fue registrada.`);
  };

  const updateStatus = (id, status) => {
    setIncidents((current) =>
      current.map((incident) => (incident.id === id ? { ...incident, status } : incident))
    );
    setNotice(`Estado de ${id} actualizado a "${status}".`);
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#inicio" onClick={() => setActiveView('dashboard')}>
          <span className="brand-mark" aria-hidden="true">i</span>
          <span>in<span className="brand-accent">cide</span>ncias</span>
        </a>
        <p className="sidebar-label">GESTIÓN</p>
        <nav className="side-nav" aria-label="Navegación principal">
          <button
            className={activeView === 'dashboard' ? 'nav-item active' : 'nav-item'}
            onClick={() => setActiveView('dashboard')}
          >
            <span className="nav-icon" aria-hidden="true">▦</span> Panel general
          </button>
          <button
            className={activeView === 'incidents' ? 'nav-item active' : 'nav-item'}
            onClick={() => setActiveView('incidents')}
          >
            <span className="nav-icon" aria-hidden="true">☷</span> Incidencias
            <span className="nav-count">{summary.open + summary.inProgress}</span>
          </button>
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <span className="help-icon" aria-hidden="true">?</span>
            <strong>¿Necesitas ayuda?</strong>
            <p>Registra una incidencia y nuestro equipo te ayudará a resolverla.</p>
            <button onClick={() => setIsFormOpen(true)}>Crear reporte <span aria-hidden="true">→</span></button>
          </div>
          <div className="profile">
            <div className="avatar">ES</div>
            <div><strong>Equipo de soporte</strong><span>Administrador</span></div>
            <span className="profile-menu" aria-hidden="true">···</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">Inicio <span>/</span> {activeView === 'dashboard' ? 'Panel general' : 'Incidencias'}</div>
          <div className="topbar-right">
            <span className="today-label">{formatDate(new Date())}</span>
            <button className="icon-button notification-button" aria-label="Notificaciones">
              ♧<i aria-hidden="true" />
            </button>
            <div className="avatar top-avatar">ES</div>
          </div>
        </header>

        <div className="page-content">
          <section className="page-heading">
            <div>
              <p className="eyebrow">CENTRO DE OPERACIONES</p>
              <h1>{activeView === 'dashboard' ? 'Panel de incidencias' : 'Todas las incidencias'}</h1>
              <p className="page-subtitle">Registra, organiza y da seguimiento a los reportes de tu equipo.</p>
            </div>
            <button className="primary-button" onClick={() => setIsFormOpen(true)}>
              <span aria-hidden="true">＋</span> Reportar incidencia
            </button>
          </section>

          {(storageError || notice) && (
            <div className={storageError ? 'notice error-notice' : 'notice success-notice'} role="status">
              <span>{storageError || notice}</span>
              <button aria-label="Cerrar aviso" onClick={() => { setNotice(''); setStorageError(''); }}>×</button>
            </div>
          )}

          {activeView === 'dashboard' && (
            <section className="summary-grid" aria-label="Resumen de incidencias">
              <article className="summary-card">
                <div className="summary-top"><span>Total de reportes</span><span className="summary-icon blue">▤</span></div>
                <strong>{summary.total}</strong><p>Incidencias registradas</p>
              </article>
              <article className="summary-card">
                <div className="summary-top"><span>Abiertas</span><span className="summary-icon orange">◷</span></div>
                <strong>{summary.open}</strong><p>Requieren atención</p>
              </article>
              <article className="summary-card">
                <div className="summary-top"><span>En progreso</span><span className="summary-icon purple">↻</span></div>
                <strong>{summary.inProgress}</strong><p>En proceso de resolución</p>
              </article>
              <article className="summary-card">
                <div className="summary-top"><span>Prioridad alta</span><span className="summary-icon red">↑</span></div>
                <strong>{summary.highPriority}</strong><p>Casos urgentes pendientes</p>
              </article>
            </section>
          )}

          <section className="incidents-panel">
            <div className="panel-heading">
              <div>
                <h2>{activeView === 'dashboard' ? 'Incidencias recientes' : 'Listado de incidencias'}</h2>
                <p>Consulta los reportes y actualiza su estado.</p>
              </div>
              <button className="text-button" onClick={() => setActiveView(activeView === 'dashboard' ? 'incidents' : 'dashboard')}>
                {activeView === 'dashboard' ? 'Ver todas' : 'Volver al panel'} <span aria-hidden="true">→</span>
              </button>
            </div>

            <div className="table-toolbar">
              <label className="search-box">
                <span aria-hidden="true">⌕</span>
                <input
                  type="search"
                  placeholder="Buscar por título, ID o responsable..."
                  aria-label="Buscar incidencias"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
              <label className="filter-select">
                <span className="filter-label">Estado:</span>
                <select aria-label="Filtrar por estado" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                  <option>Todos los estados</option>
                  {statuses.map((status) => <option key={status}>{status}</option>)}
                </select>
              </label>
            </div>

            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>INCIDENCIA</th>
                    <th>CATEGORÍA</th>
                    <th>PRIORIDAD</th>
                    <th>REPORTADO POR</th>
                    <th>FECHA</th>
                    <th>ESTADO</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleIncidents.map((incident) => (
                    <tr key={incident.id}>
                      <td>
                        <div className="incident-title">{incident.title}</div>
                        <div className="incident-id">{incident.id} <span>·</span> {incident.location}</div>
                      </td>
                      <td><span className="category-label">{incident.category}</span></td>
                      <td><span className={`priority-badge priority-${incident.priority.toLowerCase()}`}><i />{incident.priority}</span></td>
                      <td><span className="reporter"><span className="reporter-avatar">{incident.reporter.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span>{incident.reporter}</span></td>
                      <td className="date-cell">{formatDate(incident.createdAt)}</td>
                      <td>
                        <select
                          className={`status-select status-${incident.status.toLowerCase().replace(' ', '-')}`}
                          aria-label={`Cambiar estado de ${incident.id}`}
                          value={incident.status}
                          onChange={(event) => updateStatus(incident.id, event.target.value)}
                        >
                          {statuses.map((status) => <option key={status}>{status}</option>)}
                        </select>
                      </td>
                    </tr>
                  ))}
                  {visibleIncidents.length === 0 && (
                    <tr><td className="empty-state" colSpan="6">No hay incidencias que coincidan con la búsqueda.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="table-footer">
              <span>Mostrando <strong>{visibleIncidents.length}</strong> de <strong>{incidents.length}</strong> incidencias</span>
              <span className="live-status"><i /> Datos actualizados</span>
            </div>
          </section>
          <footer className="page-footer">Centro de incidencias <span>·</span> Seguimiento claro, soluciones oportunas.</footer>
        </div>
      </main>

      {isFormOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsFormOpen(false); }}>
          <section className="incident-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <div className="modal-heading">
              <div><p className="eyebrow">NUEVO REPORTE</p><h2 id="modal-title">Registrar incidencia</h2></div>
              <button className="modal-close" aria-label="Cerrar formulario" onClick={() => setIsFormOpen(false)}>×</button>
            </div>
            <p className="modal-description">Describe lo ocurrido para que podamos darle seguimiento.</p>
            <form onSubmit={submitIncident}>
              <label className="form-field">
                <span>Título de la incidencia <b>*</b></span>
                <input name="title" value={form.title} onChange={updateForm} placeholder="Ej. No funciona el acceso a la plataforma" required minLength="4" />
              </label>
              <label className="form-field">
                <span>Descripción <b>*</b></span>
                <textarea name="description" value={form.description} onChange={updateForm} placeholder="Agrega detalles que ayuden a resolver el problema..." required minLength="8" rows="3" />
              </label>
              <div className="form-row">
                <label className="form-field">
                  <span>Categoría</span>
                  <select name="category" value={form.category} onChange={updateForm}>
                    {categories.map((category) => <option key={category}>{category}</option>)}
                  </select>
                </label>
                <label className="form-field">
                  <span>Prioridad</span>
                  <select name="priority" value={form.priority} onChange={updateForm}>
                    {priorities.map((priority) => <option key={priority}>{priority}</option>)}
                  </select>
                </label>
              </div>
              <div className="form-row">
                <label className="form-field">
                  <span>Reportado por <b>*</b></span>
                  <input name="reporter" value={form.reporter} onChange={updateForm} placeholder="Nombre y apellido" required />
                </label>
                <label className="form-field">
                  <span>Ubicación</span>
                  <input name="location" value={form.location} onChange={updateForm} placeholder="Oficina, área o sede" />
                </label>
              </div>
              <div className="modal-actions">
                <button type="button" className="secondary-button" onClick={() => setIsFormOpen(false)}>Cancelar</button>
                <button type="submit" className="primary-button">Registrar incidencia</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default App;
