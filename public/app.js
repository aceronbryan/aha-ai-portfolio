const state = {
  projects: [],
  config: {},
  filter: 'All',
  activeProject: null
};

const projectGrid = document.querySelector('#project-grid');
const projectSelect = document.querySelector('#project-select');
const dialog = document.querySelector('#project-dialog');
const form = document.querySelector('#inquiry-form');
const formStatus = document.querySelector('#form-status');
const successPanel = document.querySelector('#success-panel');

function text(tag, value, className) {
  const node = document.createElement(tag);
  node.textContent = value;
  if (className) node.className = className;
  return node;
}

function applyConfig(config) {
  state.config = config;
  document.title = `${config.siteName} — AHA Innovations Automation Portfolio`;
  document.querySelectorAll('[data-site-name]').forEach((node) => { node.textContent = config.siteName; });
  document.querySelectorAll('[data-owner-name]').forEach((node) => { node.textContent = config.ownerName; });
  document.querySelectorAll('[data-contact-email]').forEach((node) => {
    node.textContent = config.contactEmail;
    node.href = `mailto:${config.contactEmail}`;
  });
}

function renderProjects() {
  const projects = state.filter === 'All'
    ? state.projects
    : state.projects.filter((project) => project.category === state.filter);

  projectGrid.replaceChildren();
  projects.forEach((project) => {
    const card = document.createElement('article');
    card.className = 'project-card reveal is-visible';
    card.dataset.category = project.category;

    const top = document.createElement('div');
    top.className = 'project-card-top';
    top.append(text('span', project.number, 'project-number'));

    const meta = document.createElement('div');
    meta.className = 'project-meta';
    meta.append(text('span', project.category), text('span', project.difficulty));
    top.append(meta);

    const title = text('h3', project.name);
    const summary = text('p', project.summary);

    const bottom = document.createElement('div');
    bottom.className = 'project-card-bottom';
    const tags = document.createElement('div');
    project.bestFor.slice(0, 3).forEach((item) => tags.append(text('small', item)));

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'project-open';
    button.dataset.slug = project.slug;
    button.setAttribute('aria-label', `View ${project.name}`);
    button.textContent = '+';
    bottom.append(tags, button);

    card.append(top, title, summary, bottom);
    card.addEventListener('click', () => openProject(project.slug));
    projectGrid.append(card);
  });

  if (!projects.length) projectGrid.append(text('p', 'No systems match this filter.'));
}

function populateProjectSelect() {
  state.projects.forEach((project) => {
    const option = document.createElement('option');
    option.value = project.slug;
    option.textContent = `${project.number} — ${project.name}`;
    projectSelect.append(option);
  });
}

function fillList(selector, values, ordered = false) {
  const list = document.querySelector(selector);
  list.replaceChildren();
  values.forEach((value) => list.append(text('li', value)));
  if (ordered) list.start = 1;
}

function openProject(slug, updateUrl = true) {
  const project = state.projects.find((item) => item.slug === slug);
  if (!project) return;
  state.activeProject = project;

  document.querySelector('#dialog-number').textContent = project.number;
  document.querySelector('#dialog-category').textContent = project.category;
  document.querySelector('#dialog-difficulty').textContent = project.difficulty;
  document.querySelector('#dialog-title').textContent = project.name;
  document.querySelector('#dialog-summary').textContent = project.summary;
  document.querySelector('#dialog-outcome').textContent = project.outcome;
  document.querySelector('#dialog-ai-role').textContent = project.aiRole;
  fillList('#dialog-workflow', project.workflow, true);
  fillList('#dialog-deliverables', project.deliverables);
  fillList('#dialog-safeguards', project.safeguards);
  fillList('#dialog-kpis', project.kpis);

  const stakeholders = document.querySelector('#dialog-stakeholders');
  stakeholders.replaceChildren();
  Object.entries(project.stakeholderValue).forEach(([label, value]) => {
    const item = document.createElement('div');
    item.append(text('strong', label), text('p', value));
    stakeholders.append(item);
  });

  const bestFor = document.querySelector('#dialog-best-for');
  bestFor.replaceChildren();
  project.bestFor.forEach((value) => bestFor.append(text('span', value)));

  const cta = document.querySelector('#dialog-cta');
  cta.dataset.projectPrefill = project.slug;

  if (updateUrl) {
    const url = new URL(window.location.href);
    url.searchParams.set('project', slug);
    history.replaceState({}, '', url);
  }
  if (!dialog.open) dialog.showModal();
}

function closeProject() {
  if (dialog.open) dialog.close();
  state.activeProject = null;
  const url = new URL(window.location.href);
  url.searchParams.delete('project');
  history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
}

function setupFilters() {
  document.querySelectorAll('.filter').forEach((button) => {
    button.addEventListener('click', () => {
      state.filter = button.dataset.filter;
      document.querySelectorAll('.filter').forEach((item) => {
        const active = item === button;
        item.classList.toggle('active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      renderProjects();
    });
  });
}

function prefillProject(slug) {
  if (state.projects.some((project) => project.slug === slug)) projectSelect.value = slug;
}

function setupPrefillLinks() {
  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-project-prefill]');
    if (!target) return;
    const slug = target.dataset.projectPrefill;
    prefillProject(slug);
    if (target.closest('dialog')) closeProject();
  });
}

function clearErrors() {
  form.querySelectorAll('[aria-invalid="true"]').forEach((field) => field.removeAttribute('aria-invalid'));
  form.querySelectorAll('.field-error').forEach((field) => { field.textContent = ''; });
  formStatus.textContent = '';
}

function showErrors(errors = {}) {
  clearErrors();
  Object.entries(errors).forEach(([name, message]) => {
    const field = form.elements[name];
    const error = form.querySelector(`[data-error="${name}"]`);
    if (field) field.setAttribute('aria-invalid', 'true');
    if (error) error.textContent = message;
  });
  const first = form.querySelector('[aria-invalid="true"]');
  if (first) first.focus();
}

function formPayload() {
  const data = new FormData(form);
  return {
    name: data.get('name'),
    email: data.get('email'),
    company: data.get('company'),
    audience: data.get('audience'),
    project: data.get('project'),
    budget: data.get('budget'),
    timeline: data.get('timeline'),
    message: data.get('message'),
    consent: data.get('consent') === 'on',
    website: data.get('website')
  };
}

function clientValidate(payload) {
  const errors = {};
  if (!payload.name || payload.name.trim().length < 2) errors.name = 'Enter your name.';
  if (!/^\S+@\S+\.\S+$/.test(payload.email || '')) errors.email = 'Enter a valid email address.';
  if (!payload.audience) errors.audience = 'Select who this is for.';
  if (!payload.project) errors.project = 'Select a workflow.';
  if (!payload.budget) errors.budget = 'Select a budget range.';
  if (!payload.timeline) errors.timeline = 'Select a timeline.';
  if (!payload.message || payload.message.trim().length < 20) errors.message = 'Tell us a little more (at least 20 characters).';
  if (!payload.consent) errors.consent = 'Consent is required.';
  return errors;
}

async function submitInquiry(event) {
  event.preventDefault();
  clearErrors();
  const payload = formPayload();
  const localErrors = clientValidate(payload);
  if (Object.keys(localErrors).length) {
    showErrors(localErrors);
    formStatus.textContent = 'Please review the highlighted fields.';
    return;
  }

  const submit = form.querySelector('[type="submit"]');
  const submitLabel = submit.querySelector('span');
  submit.disabled = true;
  submitLabel.textContent = 'Sending…';

  try {
    const response = await fetch('/api/inquiries', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await response.json();
    if (!response.ok) {
      if (result.errors) showErrors(result.errors);
      throw new Error(result.message || 'Unable to submit the inquiry.');
    }

    form.hidden = true;
    successPanel.hidden = false;
    document.querySelector('#success-title').textContent = result.message;
    const bookingLink = document.querySelector('#booking-link');
    const bookingUrl = result.bookingUrl || state.config.bookingUrl;
    if (bookingUrl) {
      bookingLink.href = bookingUrl;
      bookingLink.hidden = false;
    } else {
      bookingLink.hidden = true;
    }
    successPanel.focus?.();
  } catch (error) {
    formStatus.textContent = error.message || 'Something went wrong. Please try again.';
  } finally {
    submit.disabled = false;
    submitLabel.textContent = 'Send project inquiry';
  }
}

function setupForm() {
  form.addEventListener('submit', submitInquiry);
  form.addEventListener('input', (event) => {
    const name = event.target.name;
    event.target.removeAttribute('aria-invalid');
    const error = form.querySelector(`[data-error="${name}"]`);
    if (error) error.textContent = '';
  });
  document.querySelector('#reset-form').addEventListener('click', () => {
    form.reset();
    clearErrors();
    form.hidden = false;
    successPanel.hidden = true;
    form.elements.name.focus();
  });
}

function setupDialog() {
  document.querySelector('.dialog-close').addEventListener('click', closeProject);
  dialog.addEventListener('click', (event) => {
    const bounds = dialog.getBoundingClientRect();
    const outside = event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom;
    if (outside) closeProject();
  });
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeProject();
  });
}

function setupReveal() {
  const nodes = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    nodes.forEach((node) => node.classList.add('is-visible'));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  nodes.forEach((node) => observer.observe(node));
}

async function initialize() {
  document.querySelector('#year').textContent = new Date().getFullYear();
  setupFilters();
  setupPrefillLinks();
  setupDialog();
  setupForm();
  setupReveal();

  try {
    const [projectsResponse, configResponse] = await Promise.all([
      fetch('/api/projects', { headers: { accept: 'application/json' } }),
      fetch('/api/config', { headers: { accept: 'application/json' } })
    ]);
    if (!projectsResponse.ok || !configResponse.ok) throw new Error('Could not load site data.');
    const projectData = await projectsResponse.json();
    const config = await configResponse.json();
    state.projects = projectData.projects;
    applyConfig(config);
    renderProjects();
    populateProjectSelect();

    const requestedProject = new URL(window.location.href).searchParams.get('project');
    if (requestedProject) openProject(requestedProject, false);
  } catch (error) {
    projectGrid.replaceChildren(text('p', 'The project library could not load. Refresh the page or contact the site owner.'));
    console.error(error);
  }
}

initialize();
