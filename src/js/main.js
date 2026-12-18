// Import styles
import '@scss/main.scss';

// Import Bootstrap 5
import { initHeader, read, store } from './header.js';
import * as bootstrap from 'bootstrap';

// Import Font Awesome
import '@fortawesome/fontawesome-free/css/all.css';

// Make Bootstrap available globally for legacy code
window.bootstrap = bootstrap;

// Main application initialization
document.addEventListener('DOMContentLoaded', () => {
  initializeSidebar();
  initHeader();
  initializeTooltips();
  initializePopovers();
});

// Sidebar toggle functionality
function initializeSidebar() {
  const leftPanel = document.getElementById('left-panel');
  const sidebarToggle = document.getElementById('sidebar-toggle');
  const body = document.body;

  // Only apply saved collapsed state on desktop
  if (window.innerWidth > 991) {
    const isCollapsed = read('sidebarCollapsed') === 'true';
    if (isCollapsed && leftPanel) {
      leftPanel.classList.add('collapsed');
    }
  }

  // Create overlay element if it doesn't exist
  let overlay = document.querySelector('.sidebar-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay';
    body.appendChild(overlay);
  }

  // Toggle sidebar
  if (sidebarToggle && leftPanel) {
    sidebarToggle.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();

      if (window.innerWidth <= 991) {
        // Mobile behavior - slide in/out
        const isOpen = leftPanel.classList.contains('mobile-open');

        if (isOpen) {
          // Close sidebar
          leftPanel.classList.remove('mobile-open');
          overlay.classList.remove('show');
          body.style.overflow = ''; // Re-enable scrolling
        } else {
          // Open sidebar
          leftPanel.classList.add('mobile-open');
          overlay.classList.add('show');
          body.style.overflow = 'hidden'; // Prevent body scroll when menu is open
        }
      } else {
        // Desktop behavior - collapse/expand
        leftPanel.classList.toggle('collapsed');
        const collapsed = leftPanel.classList.contains('collapsed');
        store('sidebarCollapsed', collapsed);
      }
    });
  }

  // Close mobile sidebar when clicking overlay
  if (overlay) {
    overlay.addEventListener('click', () => {
      if (window.innerWidth <= 991) {
        leftPanel?.classList.remove('mobile-open');
        overlay.classList.remove('show');
        body.style.overflow = '';
      }
    });
  }

  // Initialize dropdown functionality
  initializeDropdowns();

  // Set active nav item based on current page
  setActiveNavItem();

  // Handle window resize
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (window.innerWidth > 991) {
        // Remove mobile classes on desktop
        leftPanel?.classList.remove('mobile-open');
        document.querySelector('.sidebar-overlay')?.classList.remove('show');
      }
    }, 250);
  });
}

// Handle dropdown toggles
function initializeDropdowns() {
  const navLinks = document.querySelectorAll('.has-submenu > .nav-link');

  navLinks.forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();

      const parent = link.closest('.has-submenu');
      const isOpen = parent.classList.contains('open');

      // Close all other dropdowns
      document.querySelectorAll('.has-submenu.open').forEach(item => {
        if (item !== parent) {
          item.classList.remove('open');
          item.querySelector('.nav-link').setAttribute('aria-expanded', 'false');
        }
      });

      // Toggle current dropdown
      parent.classList.toggle('open', !isOpen);
      link.setAttribute('aria-expanded', String(!isOpen));
    });
  });

  // Handle submenu link clicks
  document.querySelectorAll('.submenu-link').forEach(link => {
    link.addEventListener('click', () => {
      // Remove active class from all submenu links
      document.querySelectorAll('.submenu-link').forEach(l => l.classList.remove('active'));
      // Add active class to clicked link
      link.classList.add('active');
    });
  });
}

// Set active navigation item
function setActiveNavItem() {
  const page = location.pathname.split('/').pop() || 'index.html';
  const tool = new URLSearchParams(location.search).get('tool');
  const links = [...document.querySelectorAll('#left-panel .nav-link, #left-panel .submenu-link')];
  const direct = links.find(link => link.getAttribute('href') === page);
  const target =
    page === 'index.html' && tool
      ? links.find(
          link =>
            new URL(link.href).searchParams.get('tool') === tool &&
            link.getAttribute('href') !== '#'
        )
      : null;
  const current = target || direct;
  if (!current) return;
  current.classList.add('active');
  current.setAttribute('aria-current', 'page');
  const parent = current.closest('.has-submenu');
  if (parent) {
    parent.classList.add('open');
    parent.querySelector('.nav-link').setAttribute('aria-expanded', 'true');
  }
}

// Initialize Bootstrap tooltips
function initializeTooltips() {
  const tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltip"]');
  tooltipTriggerList.forEach(tooltipTriggerEl => {
    new bootstrap.Tooltip(tooltipTriggerEl);
  });
}

// Initialize Bootstrap popovers
function initializePopovers() {
  const popoverTriggerList = document.querySelectorAll('[data-bs-toggle="popover"]');
  popoverTriggerList.forEach(popoverTriggerEl => {
    new bootstrap.Popover(popoverTriggerEl);
  });
}

// Utility function for API calls
export async function fetchData(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return await response.json();
}

// Format numbers with commas
export function formatNumber(num) {
  return new Intl.NumberFormat('en-US').format(num);
}

// Format currency
export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

// Format dates
export function formatDate(date, format = 'short') {
  const options =
    format === 'short'
      ? { year: 'numeric', month: 'short', day: 'numeric' }
      : { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' };

  return new Intl.DateTimeFormat('en-US', options).format(new Date(date));
}

// Add loading state to element
export function setLoading(element, isLoading = true) {
  if (isLoading) {
    element.classList.add('loading');
    element.setAttribute('disabled', 'disabled');
  } else {
    element.classList.remove('loading');
    element.removeAttribute('disabled');
  }
}

// Debounce function for search inputs
export function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Export for use in other modules
export { bootstrap };
