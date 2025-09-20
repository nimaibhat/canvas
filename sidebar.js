// Sidebar script for Cursor for Canvas AI assistant

class CursorSidebar {
  constructor() {
    this.context = null;
    this.isAuthenticated = false;
    this.isConfigured = false;
    this.messages = [];
    this.init();
  }

  async init() {
    await this.checkAuthentication();
    this.setupEventListeners();
    this.setupQuickActions();
    this.setupExampleQueries();
    this.notifyReady();

    // Auto-resize textarea
    this.setupTextareaResize();
  }

  async checkAuthentication() {
    try {
      const status = await this.sendMessage({ action: 'get_auth_status' });
      this.isAuthenticated = status.authenticated;
      this.isConfigured = status.aiConfigured;
      this.isInitializing = status.aiInitializing;

      if (!this.isAuthenticated || (!this.isConfigured && !this.isInitializing)) {
        this.showNotConfigured();
      } else if (this.isInitializing) {
        this.showLoading('Initializing AI assistant...');
      } else {
        this.showChatInterface();
      }
    } catch (error) {
      console.error('Failed to check authentication:', error);
      this.showNotConfigured();
    }
  }

  showNotConfigured() {
    document.getElementById('loading').classList.add('hidden');
    document.getElementById('not-configured').classList.remove('hidden');
    document.getElementById('chat-container').classList.add('hidden');
  }

  showChatInterface() {
    document.getElementById('loading').classList.add('hidden');
    document.getElementById('not-configured').classList.add('hidden');
    document.getElementById('chat-container').classList.remove('hidden');
  }

  showLoading(message) {
    document.getElementById('loading').classList.remove('hidden');
    document.getElementById('not-configured').classList.add('hidden');
    document.getElementById('chat-container').classList.add('hidden');

    const loadingElement = document.querySelector('#loading p');
    if (loadingElement) {
      loadingElement.textContent = message;
    }
  }

  setupEventListeners() {
    const sendBtn = document.getElementById('send-btn');
    const chatInput = document.getElementById('chat-input');
    const openSettingsBtn = document.getElementById('open-settings');

    // Send message
    sendBtn.addEventListener('click', () => this.sendUserMessage());

    // Enter to send (Shift+Enter for new line)
    chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.sendUserMessage();
      }
    });

    // Open settings
    if (openSettingsBtn) {
      openSettingsBtn.addEventListener('click', () => {
        chrome.runtime.openOptionsPage();
      });
    }

    // Listen for context updates from content script
    window.addEventListener('message', (event) => {
      if (event.data.type === 'CURSOR_CONTEXT_UPDATE') {
        this.updateContext(event.data.context);
      }
    });
  }

  setupQuickActions() {
    const quickBtns = document.querySelectorAll('.quick-btn');
    quickBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        this.handleQuickAction(action);
      });
    });
  }

  setupExampleQueries() {
    const exampleQueries = document.querySelectorAll('.example-query');
    exampleQueries.forEach(query => {
      query.addEventListener('click', () => {
        const queryText = query.dataset.query;
        document.getElementById('chat-input').value = queryText;
        this.sendUserMessage();
      });
    });
  }

  setupTextareaResize() {
    const textarea = document.getElementById('chat-input');
    textarea.addEventListener('input', () => {
      textarea.style.height = 'auto';
      textarea.style.height = Math.min(textarea.scrollHeight, 100) + 'px';
    });
  }

  updateContext(context) {
    this.context = context;
    const contextBar = document.getElementById('context-bar');
    const contextText = document.getElementById('context-text');

    if (context.courseName && context.courseId) {
      contextText.textContent = `${context.courseName} • ${this.getPageTypeLabel(context.pageType)}`;
      contextBar.classList.remove('hidden');
    } else {
      contextBar.classList.add('hidden');
    }
  }

  getPageTypeLabel(pageType) {
    const labels = {
      'assignments': 'Assignments',
      'discussions': 'Discussions',
      'announcements': 'Announcements',
      'quizzes': 'Quizzes',
      'grades': 'Grades',
      'modules': 'Modules',
      'files': 'Files',
      'pages': 'Pages',
      'course_home': 'Course Home'
    };
    return labels[pageType] || 'Canvas';
  }

  async handleQuickAction(action) {
    if (!this.context || !this.context.courseId) {
      this.addMessage('Please navigate to a specific course page first.', 'system');
      return;
    }

    const queries = {
      'assignments': 'Show me all assignments for this course, especially any that are due soon.',
      'discussions': 'Summarize recent discussion topics and posts in this course.',
      'announcements': 'What are the latest announcements for this course?',
      'quizzes': 'Show me upcoming quizzes and their details.',
      'grades': 'Give me an overview of my grades in this course.'
    };

    const query = queries[action];
    if (query) {
      document.getElementById('chat-input').value = query;
      this.sendUserMessage();
    }
  }

  async sendUserMessage() {
    const input = document.getElementById('chat-input');
    const message = input.value.trim();

    if (!message) return;

    // Clear input and hide empty state
    input.value = '';
    input.style.height = 'auto';
    this.hideEmptyState();

    // Add user message
    this.addMessage(message, 'user');

    // Show typing indicator
    this.showTyping();

    try {
      const response = await this.sendMessage({
        action: 'process_ai_query',
        query: message,
        context: this.context || {}
      });

      if (response.success) {
        this.addMessage(response.data, 'assistant');
      } else {
        this.addMessage(`Sorry, I encountered an error: ${response.error}`, 'error');
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      this.addMessage('Sorry, I encountered an error while processing your request.', 'error');
    } finally {
      this.hideTyping();
    }
  }

  addMessage(text, type) {
    const messagesContainer = document.getElementById('messages');
    const message = document.createElement('div');
    message.className = `message ${type}`;

    // Format message content
    if (type === 'assistant') {
      message.innerHTML = this.formatAssistantMessage(text);
    } else {
      message.textContent = text;
    }

    messagesContainer.appendChild(message);

    // Scroll to bottom
    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    // Store message
    this.messages.push({ text, type, timestamp: Date.now() });
  }

  formatAssistantMessage(text) {
    // Basic markdown-like formatting
    let formatted = text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`(.*?)`/g, '<code>$1</code>')
      .replace(/\n/g, '<br>');

    // Format code blocks
    formatted = formatted.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');

    return formatted;
  }

  hideEmptyState() {
    const emptyState = document.getElementById('empty-state');
    if (emptyState) {
      emptyState.style.display = 'none';
    }
  }

  showTyping() {
    document.getElementById('typing-indicator').classList.remove('hidden');
    document.getElementById('send-btn').disabled = true;
  }

  hideTyping() {
    document.getElementById('typing-indicator').classList.add('hidden');
    document.getElementById('send-btn').disabled = false;
  }

  notifyReady() {
    // Notify content script that sidebar is ready
    window.parent.postMessage({
      type: 'CURSOR_SIDEBAR_READY'
    }, '*');
  }

  async sendMessage(message) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(message, (response) => {
        if (chrome.runtime.lastError) {
          reject(chrome.runtime.lastError);
        } else {
          resolve(response);
        }
      });
    });
  }
}

// Initialize sidebar when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  new CursorSidebar();
});