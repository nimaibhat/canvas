// Content script for injecting Cursor for Canvas sidebar

class CursorForCanvasSidebar {
  constructor() {
    this.sidebar = null;
    this.isVisible = false;
    this.isMinimized = false;
    this.courseId = this.extractCourseId();
    this.init();
  }

  extractCourseId() {
    const pathMatch = window.location.pathname.match(/\/courses\/(\d+)/);
    return pathMatch ? pathMatch[1] : null;
  }

  async init() {
    // Check if we're authenticated before showing sidebar
    const authStatus = await this.sendMessage({ action: 'get_auth_status' });

    this.createSidebar();
    this.addToggleButton();
    this.setupEventListeners();

    // Auto-show sidebar if authenticated
    if (authStatus.authenticated) {
      this.showSidebar();
    }
  }

  createSidebar() {
    // Create sidebar container
    this.sidebar = document.createElement('div');
    this.sidebar.id = 'cursor-canvas-sidebar';
    this.sidebar.innerHTML = `
      <div class="cursor-sidebar-header">
        <h3>Cursor for Canvas</h3>
        <div class="cursor-sidebar-controls">
          <button id="cursor-minimize-btn" title="Minimize">−</button>
          <button id="cursor-close-btn" title="Close">×</button>
        </div>
      </div>
      <div class="cursor-sidebar-content">
        <iframe id="cursor-sidebar-iframe" src="${chrome.runtime.getURL('sidebar.html')}" frameborder="0"></iframe>
      </div>
      <div class="cursor-sidebar-resize-handle"></div>
    `;

    // Apply styles
    this.applySidebarStyles();

    // Insert into page
    document.body.appendChild(this.sidebar);
  }

  applySidebarStyles() {
    if (document.getElementById('cursor-sidebar-styles')) return;

    const style = document.createElement('style');
    style.id = 'cursor-sidebar-styles';
    style.textContent = `
      #cursor-canvas-sidebar {
        position: fixed;
        top: 0;
        right: -420px;
        width: 420px;
        height: 100vh;
        background: #ffffff;
        border-left: 1px solid #c7cdd1;
        box-shadow: -1px 0 8px rgba(0,0,0,0.08);
        z-index: 999999;
        display: flex;
        flex-direction: column;
        font-family: "Lato Extended", "Lato", "Helvetica Neue", Helvetica, Arial, sans-serif;
        transition: right 0.2s ease-out;
      }

      #cursor-canvas-sidebar.visible {
        right: 0;
      }

      #cursor-canvas-sidebar.minimized {
        width: 60px;
      }

      #cursor-canvas-sidebar.minimized .cursor-sidebar-content {
        display: none;
      }

      .cursor-sidebar-header {
        background: #ffffff;
        color: #2d3b45;
        padding: 16px 20px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-bottom: 1px solid #c7cdd1;
        min-height: 60px;
      }

      .cursor-sidebar-header h3 {
        margin: 0;
        font-size: 16px;
        font-weight: 400;
        color: #2d3b45;
        letter-spacing: -0.5px;
      }

      .cursor-sidebar-controls {
        display: flex;
        gap: 8px;
      }

      .cursor-sidebar-controls button {
        background: transparent;
        border: 1px solid #c7cdd1;
        color: #556572;
        width: 28px;
        height: 28px;
        border-radius: 3px;
        cursor: pointer;
        font-size: 14px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.15s ease;
      }

      .cursor-sidebar-controls button:hover {
        background: #f5f5f5;
        border-color: #8b969e;
      }

      .cursor-sidebar-content {
        flex: 1;
        overflow: hidden;
      }

      #cursor-sidebar-iframe {
        width: 100%;
        height: 100%;
        border: none;
      }

      .cursor-sidebar-resize-handle {
        position: absolute;
        left: -5px;
        top: 0;
        width: 10px;
        height: 100%;
        cursor: ew-resize;
        background: transparent;
      }

      #cursor-canvas-toggle {
        position: fixed;
        top: 16px;
        right: 16px;
        background: #ffffff;
        color: #2d3b45;
        border: 1px solid #c7cdd1;
        padding: 10px 16px;
        border-radius: 4px;
        cursor: pointer;
        z-index: 999998;
        font-size: 14px;
        font-weight: 400;
        font-family: "Lato Extended", "Lato", "Helvetica Neue", Helvetica, Arial, sans-serif;
        box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        transition: all 0.15s ease;
        letter-spacing: -0.25px;
      }

      #cursor-canvas-toggle:hover {
        background: #f5f5f5;
        border-color: #8b969e;
        box-shadow: 0 2px 5px rgba(0,0,0,0.15);
      }

      #cursor-canvas-toggle.hidden {
        right: 436px;
      }

      body.cursor-sidebar-open {
        margin-right: 420px;
        transition: margin-right 0.2s ease-out;
      }

      @media (max-width: 1200px) {
        body.cursor-sidebar-open {
          margin-right: 0;
        }
      }
    `;

    document.head.appendChild(style);
  }

  addToggleButton() {
    const toggleBtn = document.createElement('button');
    toggleBtn.id = 'cursor-canvas-toggle';
    toggleBtn.textContent = 'AI Assistant';
    toggleBtn.onclick = () => this.toggleSidebar();
    document.body.appendChild(toggleBtn);
  }

  setupEventListeners() {
    // Close button
    this.sidebar.querySelector('#cursor-close-btn').onclick = () => this.hideSidebar();

    // Minimize button
    this.sidebar.querySelector('#cursor-minimize-btn').onclick = () => this.toggleMinimize();

    // Resize functionality
    const resizeHandle = this.sidebar.querySelector('.cursor-sidebar-resize-handle');
    let isResizing = false;

    resizeHandle.addEventListener('mousedown', (e) => {
      isResizing = true;
      document.addEventListener('mousemove', this.handleResize.bind(this));
      document.addEventListener('mouseup', () => {
        isResizing = false;
        document.removeEventListener('mousemove', this.handleResize.bind(this));
      });
    });

    // Listen for messages from sidebar iframe
    window.addEventListener('message', (event) => {
      if (event.origin !== chrome.runtime.getURL('').replace('/', '')) return;

      if (event.data.type === 'CURSOR_SIDEBAR_READY') {
        this.sendContextToSidebar();
      }
    });

    // Watch for URL changes to update course context
    const observer = new MutationObserver(() => {
      const newCourseId = this.extractCourseId();
      if (newCourseId !== this.courseId) {
        this.courseId = newCourseId;
        this.sendContextToSidebar();
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }

  handleResize(e) {
    const newWidth = window.innerWidth - e.clientX;
    if (newWidth >= 300 && newWidth <= 600) {
      this.sidebar.style.width = newWidth + 'px';
      if (this.isVisible && window.innerWidth > 1200) {
        document.body.style.marginRight = newWidth + 'px';
      }
    }
  }

  toggleSidebar() {
    if (this.isVisible) {
      this.hideSidebar();
    } else {
      this.showSidebar();
    }
  }

  showSidebar() {
    this.sidebar.classList.add('visible');
    this.isVisible = true;

    const toggleBtn = document.getElementById('cursor-canvas-toggle');
    if (window.innerWidth > 1200) {
      document.body.classList.add('cursor-sidebar-open');
      toggleBtn.classList.add('hidden');
    }

    this.sendContextToSidebar();
  }

  hideSidebar() {
    this.sidebar.classList.remove('visible');
    this.isVisible = false;

    document.body.classList.remove('cursor-sidebar-open');
    document.getElementById('cursor-canvas-toggle').classList.remove('hidden');
  }

  toggleMinimize() {
    this.sidebar.classList.toggle('minimized');
    this.isMinimized = !this.isMinimized;
  }

  sendContextToSidebar() {
    const iframe = this.sidebar.querySelector('#cursor-sidebar-iframe');
    if (!iframe || !iframe.contentWindow) return;

    const context = {
      courseId: this.courseId,
      url: window.location.href,
      courseName: this.extractCourseName(),
      pageType: this.detectPageType()
    };

    iframe.contentWindow.postMessage({
      type: 'CURSOR_CONTEXT_UPDATE',
      context
    }, chrome.runtime.getURL(''));
  }

  extractCourseName() {
    const breadcrumbs = document.querySelector('.ic-app-crumbs');
    if (breadcrumbs) {
      const courseLink = breadcrumbs.querySelector('a[href*="/courses/"]');
      if (courseLink) return courseLink.textContent.trim();
    }

    const title = document.querySelector('h1, .course-title');
    return title ? title.textContent.trim() : 'Unknown Course';
  }

  detectPageType() {
    const path = window.location.pathname;

    if (path.includes('/assignments')) return 'assignments';
    if (path.includes('/discussion_topics')) return 'discussions';
    if (path.includes('/announcements')) return 'announcements';
    if (path.includes('/quizzes')) return 'quizzes';
    if (path.includes('/grades')) return 'grades';
    if (path.includes('/modules')) return 'modules';
    if (path.includes('/files')) return 'files';
    if (path.includes('/pages')) return 'pages';

    return 'course_home';
  }

  async sendMessage(message) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(message, resolve);
    });
  }
}

// Global sidebar instance
let sidebarInstance = null;

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'show_sidebar') {
    if (sidebarInstance) {
      sidebarInstance.showSidebar();
    }
    sendResponse({ success: true });
  }
});

// Initialize sidebar when page loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    sidebarInstance = new CursorForCanvasSidebar();
  });
} else {
  sidebarInstance = new CursorForCanvasSidebar();
}