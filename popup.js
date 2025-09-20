// Popup script for Cursor for Canvas extension

class PopupManager {
  constructor() {
    this.init();
  }

  async init() {
    await this.updateStatus();
    this.setupEventListeners();
    this.hideLoading();
  }

  async updateStatus() {
    try {
      const status = await this.sendMessage({ action: 'get_auth_status' });

      // Update Canvas status
      const canvasStatus = document.getElementById('canvas-status');
      if (status.authenticated) {
        canvasStatus.textContent = 'Connected';
        canvasStatus.className = 'status-indicator status-connected';
        document.getElementById('setup-canvas').style.display = 'none';
      } else {
        canvasStatus.textContent = 'Not Connected';
        canvasStatus.className = 'status-indicator status-disconnected';
      }

      // Update AI status
      const aiStatus = document.getElementById('ai-status');
      const modelStatusIndicator = document.getElementById('model-status-indicator');

      if (status.aiInitializing) {
        aiStatus.textContent = 'Loading...';
        aiStatus.className = 'status-indicator status-disconnected';
        if (modelStatusIndicator) {
          modelStatusIndicator.textContent = 'Loading...';
          modelStatusIndicator.className = 'status-indicator status-disconnected';
        }
      } else if (status.aiConfigured) {
        aiStatus.textContent = 'Ready';
        aiStatus.className = 'status-indicator status-connected';
        if (modelStatusIndicator) {
          modelStatusIndicator.textContent = 'Ready';
          modelStatusIndicator.className = 'status-indicator status-connected';
        }
        document.getElementById('setup-ai').style.display = 'none';
      } else {
        aiStatus.textContent = 'Not Loaded';
        aiStatus.className = 'status-indicator status-disconnected';
        if (modelStatusIndicator) {
          modelStatusIndicator.textContent = 'Not Loaded';
          modelStatusIndicator.className = 'status-indicator status-disconnected';
        }
      }

      // Pre-fill Canvas URL if available
      if (status.baseURL) {
        document.getElementById('canvas-url').value = status.baseURL;
      }

    } catch (error) {
      console.error('Failed to get status:', error);
      this.showMessage('Failed to check connection status', 'error');
    }
  }

  setupEventListeners() {
    // Save Canvas settings
    document.getElementById('save-canvas').addEventListener('click', async () => {
      const canvasUrl = document.getElementById('canvas-url').value.trim();
      const canvasToken = document.getElementById('canvas-token').value.trim();

      if (!canvasUrl || !canvasToken) {
        this.showMessage('Please fill in both Canvas URL and access token', 'error');
        return;
      }

      try {
        // Validate URL format
        new URL(canvasUrl);

        // Set Canvas URL and token
        await this.sendMessage({
          action: 'authenticate_canvas',
          canvasURL: canvasUrl
        });

        await this.sendMessage({
          action: 'set_canvas_token',
          token: canvasToken
        });

        this.showMessage('Canvas settings saved successfully!', 'success');

        // Clear token field for security
        document.getElementById('canvas-token').value = '';

        // Update status
        setTimeout(() => this.updateStatus(), 1000);

      } catch (error) {
        console.error('Canvas setup error:', error);
        this.showMessage('Failed to save Canvas settings. Please check your URL and token.', 'error');
      }
    });

    // Initialize AI model
    document.getElementById('initialize-ai').addEventListener('click', async () => {
      const button = document.getElementById('initialize-ai');
      const originalText = button.textContent;

      try {
        button.textContent = 'Initializing Model...';
        button.disabled = true;

        this.showMessage('Initializing AI assistant. This will only take a few seconds...', 'success');

        await this.sendMessage({
          action: 'initialize_ai'
        });

        this.showMessage('AI assistant initialized successfully!', 'success');

        // Update status
        setTimeout(() => this.updateStatus(), 1000);

      } catch (error) {
        console.error('AI initialization error:', error);
        this.showMessage('Failed to initialize AI assistant. Please try again.', 'error');
      } finally {
        button.textContent = originalText;
        button.disabled = false;
      }
    });

    // Open sidebar action
    document.getElementById('open-sidebar').addEventListener('click', async () => {
      try {
        // Get current active tab
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

        if (!tab.url.includes('.instructure.com')) {
          this.showMessage('Please navigate to a Canvas page first', 'error');
          return;
        }

        // Try to send message to content script, if it fails, inject it first
        try {
          await chrome.tabs.sendMessage(tab.id, { action: 'show_sidebar' });
        } catch (error) {
          // Content script not injected yet, inject it
          await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ['content.js']
          });

          // Wait a bit for script to initialize, then try again
          setTimeout(async () => {
            try {
              await chrome.tabs.sendMessage(tab.id, { action: 'show_sidebar' });
            } catch (error) {
              console.log('Sidebar should auto-show after content script injection');
            }
          }, 500);
        }

        // Close popup
        window.close();

      } catch (error) {
        console.error('Failed to open sidebar:', error);
        this.showMessage('Failed to open sidebar. Make sure you are on a Canvas page.', 'error');
      }
    });
  }

  showMessage(text, type) {
    const container = document.getElementById('message-container');
    const message = document.createElement('div');
    message.className = `message message-${type}`;
    message.textContent = text;

    // Clear existing messages
    container.innerHTML = '';
    container.appendChild(message);

    // Auto-hide success messages
    if (type === 'success') {
      setTimeout(() => {
        if (message.parentNode) {
          message.parentNode.removeChild(message);
        }
      }, 3000);
    }
  }

  hideLoading() {
    document.getElementById('loading').classList.add('hidden');
    document.getElementById('main-content').classList.remove('hidden');
  }

  async sendMessage(message) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(message, (response) => {
        if (chrome.runtime.lastError) {
          reject(chrome.runtime.lastError);
        } else if (response && response.success === false) {
          reject(new Error(response.error || 'Unknown error'));
        } else {
          resolve(response);
        }
      });
    });
  }
}

// Initialize popup when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  new PopupManager();
});