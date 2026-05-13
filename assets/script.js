// assets/script.js - JobHandy Portal Core Logic
// Modular vanilla JS with localStorage, auth, CRUD, UI rendering

// ===== DATA UTILITIES =====
const DATA_KEYS = {
  USERS: 'users',
  JOBS: 'jobs',
  APPLICATIONS: 'applications',
  CURRENT_USER: 'currentUser'
};

function getData(key) {
  return JSON.parse(localStorage.getItem(key)) || [];
}

function setData(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

function getCurrentUser() {
  return getData(DATA_KEYS.CURRENT_USER);
}

function setCurrentUser(user) {
  setData(DATA_KEYS.CURRENT_USER, user);
}

function clearCurrentUser() {
  localStorage.removeItem(DATA_KEYS.CURRENT_USER);
}

// ===== AUTHENTICATION =====
const ADMIN_CREDENTIALS = { email: 'admin@gmail.com', password: 'admin123' };

function registerUser(name, email, password) {
  const users = getData(DATA_KEYS.USERS);
  if (users.find(u => u.email === email)) {
    return { success: false, message: 'Email already registered' };
  }
  const newUser = {
    id: Date.now().toString(),
    name,
    email,
    password, // In production, hash this
    role: 'seeker'
  };
  users.push(newUser);
  setData(DATA_KEYS.USERS, users);
  return { success: true, user: newUser };
}

function login(email, password) {
  // Check admin
  if (email === ADMIN_CREDENTIALS.email && password === ADMIN_CREDENTIALS.password) {
    return { success: true, user: { id: 'admin', name: 'Admin', role: 'admin' } };
  }
  
  // Check users
  const users = getData(DATA_KEYS.USERS);
  const user = users.find(u => u.email === email && u.password === password);
  if (user) {
    return { success: true, user };
  }
  
  return { success: false, message: 'Invalid credentials' };
}

function logout() {
  clearCurrentUser();
  window.location.href = 'index.html';
}

// ===== JOBS CRUD (Admin only) =====
function getJobs() {
  return getData(DATA_KEYS.JOBS);
}

function addJob(job) {
  const jobs = getJobs();
  job.id = Date.now().toString();
  jobs.push(job);
  setData(DATA_KEYS.JOBS, jobs);
}

function updateJob(updatedJob) {
  const jobs = getJobs();
  const index = jobs.findIndex(j => j.id === updatedJob.id);
  if (index > -1) {
    jobs[index] = updatedJob;
    setData(DATA_KEYS.JOBS, jobs);
    return true;
  }
  return false;
}

function deleteJob(jobId) {
  const jobs = getJobs();
  const filtered = jobs.filter(j => j.id !== jobId);
  setData(DATA_KEYS.JOBS, filtered);
}

// ===== APPLICATIONS =====
function getApplications() {
  return getData(DATA_KEYS.APPLICATIONS);
}

function getUserApplications(userId) {
  return getApplications().filter(app => app.userId === userId);
}

function addApplication(application) {
  const applications = getApplications();
  application.id = Date.now().toString();
  application.status = 'pending';
  applications.push(application);
  setData(DATA_KEYS.APPLICATIONS, applications);
  return application;
}

function updateApplicationStatus(appId, status) {
  const applications = getApplications();
  const app = applications.find(a => a.id === appId);
  if (app) {
    app.status = status;
    setData(DATA_KEYS.APPLICATIONS, applications);
    return true;
  }
  return false;
}

function updateApplicationRemark(appId, remark) {
  const applications = getApplications();
  const app = applications.find(a => a.id === appId);
  if (app) {
    app.remark = remark;
    setData(DATA_KEYS.APPLICATIONS, applications);
    return true;
  }
  return false;
}

// ===== VALIDATION =====
function validateForm(fields) {
  for (let field of fields) {
    const value = field.value.trim();
    if (!value) {
      showMessage(field.parentElement, ` ${field.name || 'This field'} is required`, 'error');
      field.focus();
      return false;
    }
  }
  return true;
}

function showMessage(container, message, type = 'error') {
  // Remove existing messages
  const existing = container.querySelector('.alert');
  if (existing) existing.remove();
  
  const alert = document.createElement('div');
  alert.className = `alert alert-${type}`;
  alert.textContent = message;
  container.insertBefore(alert, container.firstElementChild);
  
  setTimeout(() => alert.remove(), 5000);
}

// ===== UI HELPERS =====
function showModal(title, message, onConfirm) {
  const modal = document.getElementById('confirmModal') || createModal();
  document.querySelector('.modal-content h3').textContent = title;
  document.querySelector('.modal-content p').textContent = message;
  document.getElementById('confirmBtn').onclick = onConfirm;
  modal.classList.add('open');
}

function createModal() {
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.id = 'confirmModal';
  modal.innerHTML = `
    <div class="modal-content">
      <h3>Confirm</h3>
      <p></p>
      <div style="display: flex; gap: 1rem; justify-content: center; margin-top: 1.5rem;">
        <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
        <button class="btn btn-danger" id="confirmBtn">Confirm</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  return modal;
}

function closeModal() {
  document.querySelector('.modal').classList.remove('open');
}

function redirectByRole() {
  const user = getCurrentUser();
  if (!user) {
    window.location.href = 'login.html';
    return;
  }
  const page = window.location.pathname.split('/').pop().replace('.html', '');
  if (user.role === 'admin' && ['user-dashboard', 'apply-job', 'my-applications'].includes(page)) {
    window.location.href = 'admin-dashboard.html';
  } else if (user.role === 'seeker' && ['admin-dashboard', 'manage-jobs', 'view-applications'].includes(page)) {
    window.location.href = 'user-dashboard.html';
  }
}

// ===== PAGE RENDERERS =====
function renderJobs(jobs, container, isDashboard = false) {
  container.innerHTML = '';
  if (!jobs.length) {
    container.innerHTML = '<p class="text-secondary text-center py-8">No jobs match your search. Try a different keyword.</p>';
    return;
  }
  jobs.forEach(job => {
    const card = document.createElement('div');
    card.className = 'card job-card fade-in';
    card.innerHTML = `
      <h3>${job.title}</h3>
      <div class="company">${job.company}</div>
      <div class="description">${job.description.substring(0, 150)}${job.description.length > 150 ? '...' : ''}</div>
      <div class="job-actions">
        ${isDashboard ? `<button class="btn btn-secondary btn-small" onclick="viewJob('${job.id}')">View</button>` : ''}
        <a href="apply-job.html?id=${job.id}" class="btn btn-primary btn-small">Apply Now</a>
      </div>
    `;
    container.appendChild(card);
  });
}

function renderApplications(apps, container, isUser = false) {
  container.innerHTML = '';
  if (!apps.length) {
    container.innerHTML = '<div class="text-center py-12"><h3 class="text-xl font-semibold text-gray-500 mb-4">No applications yet</h3><p class="text-gray-400">Your applications will appear here once you apply for jobs.</p><a href="user-dashboard.html" class="btn btn-primary mt-4 inline-block">Browse Jobs</a></div>';
    return;
  }
  
  const isAdmin = !isUser && getCurrentUser()?.role === 'admin';
  
  let html = '<div class="table-container"><table><thead><tr>';
  html += '<th>Job Title</th><th>Company</th>';
  if (isAdmin) html += '<th>Applicant</th>';
  html += '<th>Date Applied</th><th>Status</th>';
  html += '<th>Admin Remarks</th>';
  html += '<th>Actions</th></tr></thead><tbody>';



  apps.forEach(app => {
    const job = getJobs().find(j => j.id === app.jobId);
    const dateApplied = new Date(parseInt(app.id)).toLocaleDateString();
    const statusClass = app.status || 'pending';
    
    html += `
      <tr class="app-row">
        <td class="font-medium">${job ? job.title : 'N/A'}</td>
        <td>${job ? job.company : 'N/A'}</td>
        ${isAdmin ? `<td>${app.fullname}</td>` : ''}
        <td>${dateApplied}</td>
        <td><span class="status status-${statusClass}">${statusClass.toUpperCase()}</span></td>`;
    
    if (isAdmin) {
      html += `<td class="text-small">
        <div style="margin-bottom: 0.5rem;">${app.remark || '<span class="text-gray-400">No remarks</span>'}</div>
        <button class="btn btn-secondary btn-small" style="padding: 2px 8px; font-size: 10px;" onclick="addRemark('${app.id}')">Edit Remark</button>
      </td>`;

      html += `<td>

        <div class="flex gap-2">
          <button class="btn btn-success btn-small" onclick="updateStatus('${app.id}', 'accepted')">Accept</button>
          <button class="btn btn-danger btn-small" onclick="updateStatus('${app.id}', 'rejected')">Reject</button>
          <button class="btn btn-secondary btn-small" onclick="viewAppDetails('${app.id}')">Details</button>
        </div>
      </td>`;
    } else {
      html += `<td class="text-small">${app.remark || ''}</td>`;
      html += `<td>
        <div class="flex gap-2">
          <button class="btn btn-secondary btn-small" onclick="viewAppDetails('${app.id}')">View Details</button>
          <button class="btn btn-danger btn-small" onclick="withdrawApp('${app.id}')">Withdraw</button>
        </div>
      </td>`;
    }
    html += '</tr>';
  });
  html += '</tbody></table></div>';
  container.innerHTML = html;
}

function renderStats() {
  if (!getCurrentUser()?.role === 'admin') return;
  const users = getData(DATA_KEYS.USERS).length;
  const jobs = getJobs().length;
  const apps = getApplications().length;
  
  document.getElementById('stat-users').textContent = users;
  document.getElementById('stat-jobs').textContent = jobs;
  document.getElementById('stat-apps').textContent = apps;
}

// ===== DASHBOARD SPECIFIC FUNCTIONS =====
function seedDefaultJobs() {
  const jobs = getJobs();
  if (jobs.length === 0) {
    const defaults = [
      {
        id: '1',
        title: 'Web Developer',
        company: 'Tech Solutions',
        description: 'Build and maintain websites using HTML, CSS, JavaScript. Join our innovative team to create amazing user experiences.'
      },
      {
        id: '2',
        title: 'Graphic Designer',
        company: 'Creative Studio',
        description: 'Design logos, banners, and marketing materials. Bring brands to life with your creative vision and design skills.'
      },
      {
        id: '3',
        title: 'Data Encoder',
        company: 'DataCorp',
        description: 'Input and manage company data accurately. Ensure data integrity and support business operations with precise data entry.'
      }
    ];
    setData(DATA_KEYS.JOBS, defaults);
    return defaults;
  }
  return jobs;
}

function filterJobs(searchTerm = '') {
  const jobs = seedDefaultJobs();
  if (!searchTerm) return jobs;
  return jobs.filter(job => 
    job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    job.company.toLowerCase().includes(searchTerm.toLowerCase())
  );
}

function loadDashboardJobs(searchTerm = '') {
  const jobs = filterJobs(searchTerm);
  const container = document.getElementById('jobsList');
  const countElement = document.getElementById('jobCount');
  if (countElement) {
    countElement.textContent = jobs.length;
  }
  if (container) {
    renderJobs(jobs, container, true);
  }
}

// Global event listeners
document.addEventListener('DOMContentLoaded', function() {
  // Auto-redirect if needed
  if (['admin-dashboard','user-dashboard','manage-jobs','view-applications','my-applications','apply-job'].some(p => window.location.pathname.includes(p))) {
    setTimeout(redirectByRole, 100);
  }
  
  // Navbar logout
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) logoutBtn.addEventListener('click', logout);
});

// Page-specific initializers (called from HTML)
function initPage() {
  const user = getCurrentUser();
  const navbarUser = document.getElementById('navbarUser');
  if (navbarUser && user) {
    navbarUser.textContent = user.name;
  }
}

// ===== MY APPLICATIONS FUNCTIONS =====
function filterMyApps(searchTerm = '', statusFilter = 'all') {
  let apps = getUserApplications(getCurrentUser().id);
  if (searchTerm) {
    apps = apps.filter(app => {
      const job = getJobs().find(j => j.id === app.jobId);
      const term = searchTerm.toLowerCase();
      return (job && (job.title.toLowerCase().includes(term) || job.company.toLowerCase().includes(term))) ||
             app.fullname.toLowerCase().includes(term);
    });
  }
  if (statusFilter !== 'all') {
    apps = apps.filter(app => app.status === statusFilter);
  }
  return apps;
}

function loadMyApps(searchTerm = '', statusFilter = 'all') {
  const apps = filterMyApps(searchTerm, statusFilter);
  const container = document.getElementById('myAppsList');
  const countEl = document.getElementById('appCount');
  if (countEl) countEl.textContent = apps.length;
  renderApplications(apps, container, true);
}

// Placeholder functions
window.viewAppDetails = function(appId) {
  const app = getApplications().find(a => a.id === appId);
  if (!app) return;
  
  const job = getJobs().find(j => j.id === app.jobId);
  const dateApplied = new Date(parseInt(app.id)).toLocaleDateString();
  
  const modalHtml = `
    <div class="modal app-details-modal" id="appDetailsModal">
      <div class="modal-content" style="max-width: 500px; max-height: 80vh; overflow-y: auto;">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-2xl font-bold">Application Details</h2>
          <button class="text-gray-500 hover:text-gray-700 text-xl" onclick="closeAppDetailsModal()">×</button>
        </div>
        <div class="space-y-4">
          <div>
            <strong>Job Title:</strong> ${job ? job.title : 'N/A'}
          </div>
          <div>
            <strong>Company:</strong> ${job ? job.company : 'N/A'}
          </div>
          <div>
            <strong>Date Applied:</strong> ${dateApplied}
          </div>
          <div>
            <strong>Full Name:</strong> ${app.fullname}
          </div>
          <div>
            <strong>Phone:</strong> ${app.phone}
          </div>
          <div>
            <strong>Resume:</strong> ${app.resumeFilename || 'No resume uploaded'}
          </div>
          <div>
            <strong>Main Responsibilities Response:</strong>
            <p class="mt-2 p-3 bg-gray-50 rounded-lg">${app.responsibilityExplanation || 'N/A'}</p>
          </div>
        </div>
        <div class="mt-6 flex gap-2">
          <button class="btn btn-primary" onclick="closeAppDetailsModal()">Close</button>
          ${getCurrentUser().role === 'admin' ? '<button class="btn btn-danger" onclick="deleteApp(\'' + appId + '\')">Delete Application</button>' : ''}
        </div>
      </div>
    </div>
  `;
  
  // Remove existing modal
  const existing = document.getElementById('appDetailsModal');
  if (existing) existing.remove();
  
  document.body.insertAdjacentHTML('beforeend', modalHtml);
  document.getElementById('appDetailsModal').classList.add('open');
};

function closeAppDetailsModal() {
  const modal = document.getElementById('appDetailsModal');
  if (modal) modal.remove();
}

window.closeAppDetailsModal = closeAppDetailsModal;

window.addRemark = function(appId) {
  const remark = prompt('Enter a remark for this application:');
  if (remark !== null) {
    updateApplicationRemark(appId, remark);
    loadAdminApps();
  }
};

window.deleteApp = function(appId) {
  if (confirm('Delete this application permanently?')) {
    const apps = getApplications();
    const index = apps.findIndex(a => a.id === appId);
    if (index > -1) {
      apps.splice(index, 1);
      setData(DATA_KEYS.APPLICATIONS, apps);
      closeAppDetailsModal();
      if (document.getElementById('applicationsList')) loadAdminApps(); // If admin page
      if (document.getElementById('myAppsList')) loadMyApps(); // If user page
      showMessage(document.body, 'Application deleted.', 'success');
    }
  }
};

window.withdrawApp = function(appId) {
  if (confirm('Withdraw this application?')) {
    const apps = getApplications();
    const appIndex = apps.findIndex(a => a.id === appId);
    if (appIndex > -1) {
      apps.splice(appIndex, 1);
      setData(DATA_KEYS.APPLICATIONS, apps);
      loadMyApps();
      showMessage(document.body, 'Application withdrawn successfully.', 'success');
    }
  }
};

// Export for global use
window.login = login;
window.logout = logout;
window.registerUser = registerUser;
window.getJobs = getJobs;
window.addJob = addJob;
window.deleteJob = deleteJob;
window.addApplication = addApplication;
window.getUserApplications = getUserApplications;
window.renderJobs = renderJobs;
window.renderApplications = renderApplications;
window.showMessage = showMessage;
window.showModal = showModal;
window.closeModal = closeModal;
window.redirectByRole = redirectByRole;
window.initPage = initPage;
window.renderStats = renderStats;
window.seedDefaultJobs = seedDefaultJobs;
window.filterJobs = filterJobs;
window.loadDashboardJobs = loadDashboardJobs;
window.filterMyApps = filterMyApps;
window.loadMyApps = loadMyApps;
window.viewAppDetails = viewAppDetails;
window.addRemark = addRemark;
window.withdrawApp = withdrawApp;

// Additional globals for onclicks
window.viewJob = function(id) {
  const job = getJobs().find(j => j.id === id);
  if (job) {
    document.getElementById('jobTitle').value = job.title;
    document.getElementById('jobCompany').value = job.company;
    document.getElementById('jobDesc').value = job.description;
    document.getElementById('editJobId').value = id;
    document.querySelector('.add-job-form').style.display = 'none';
    document.querySelector('.edit-job-form').style.display = 'block';
  }
};

window.updateStatus = function(appId, status) {
  if (updateApplicationStatus(appId, status)) {
    if (document.getElementById('applicationsList')) {
      loadAdminApps();
    } else {
      renderApplications(getApplications(), document.getElementById('applicationsList'));
    }
    showMessage(document.body, `Status updated to ${status}`, 'success');
  }
};

function loadAdminApps() {
  const apps = getApplications();
  const container = document.getElementById('applicationsList');
  if (container) renderApplications(apps, container);
}
window.loadAdminApps = loadAdminApps;
