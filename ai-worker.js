// AI Worker - Simple local AI using a mock implementation for now
// This is a simplified version that will work without external dependencies

class AIWorker {
  constructor() {
    this.isInitialized = false;
    this.isInitializing = false;
    console.log('Simple AI Worker initialized');
  }

  async initialize() {
    if (this.isInitialized) return { success: true };
    if (this.isInitializing) {
      // Wait for initialization to complete
      while (this.isInitializing) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      return { success: this.isInitialized };
    }

    this.isInitializing = true;
    console.log('Initializing simple AI assistant...');

    try {
      // Simulate initialization delay
      await new Promise(resolve => setTimeout(resolve, 2000));

      this.isInitialized = true;
      console.log('Simple AI assistant initialized successfully');
      return { success: true };
    } catch (error) {
      console.error('Failed to initialize AI assistant:', error);
      return {
        success: false,
        error: `Failed to initialize AI assistant: ${error.message}`
      };
    } finally {
      this.isInitializing = false;
    }
  }

  async generateCompletion(messages, options = {}) {
    if (!this.isInitialized) {
      const initResult = await this.initialize();
      if (!initResult.success) {
        return initResult;
      }
    }

    try {
      // Extract the user's query and context
      const userMessage = messages.find(msg => msg.role === 'user')?.content || '';
      const systemMessage = messages.find(msg => msg.role === 'system')?.content || '';

      console.log('Generating AI response for:', userMessage);

      // Simple rule-based responses for Canvas queries
      const response = this.generateCanvasResponse(userMessage, systemMessage);

      console.log('AI response generated successfully');
      return { success: true, data: response };
    } catch (error) {
      console.error('AI generation error:', error);
      return {
        success: false,
        error: `Failed to generate response: ${error.message}. Please try again.`
      };
    }
  }

  generateCanvasResponse(userQuery, systemContext) {
    const query = userQuery.toLowerCase();

    // Parse Canvas data from system context if available
    let contextData = {};
    if (systemContext.includes('Current assignments:')) {
      try {
        const assignmentsMatch = systemContext.match(/Current assignments: ({.*?})/s);
        if (assignmentsMatch) {
          contextData.assignments = JSON.parse(assignmentsMatch[1]);
        }
      } catch (e) {
        console.log('Could not parse assignments data');
      }
    }

    // Assignment-related queries
    if (query.includes('assignment') || query.includes('due')) {
      if (contextData.assignments && Array.isArray(contextData.assignments)) {
        const upcoming = contextData.assignments.filter(a =>
          a.due_at && new Date(a.due_at) > new Date()
        ).slice(0, 5);

        if (upcoming.length > 0) {
          return `Here are your upcoming assignments:\n\n${upcoming.map(a =>
            `• **${a.name}** - Due: ${new Date(a.due_at).toLocaleDateString()}`
          ).join('\n')}\n\nI recommend starting with the earliest due dates first. Would you like more details about any specific assignment?`;
        } else {
          return "Great news! You don't have any upcoming assignments with due dates. Check with your instructor if you're unsure about any coursework.";
        }
      } else {
        return "I can help you with assignments! Please make sure you're on a course page so I can fetch your current assignments.";
      }
    }

    // Discussion-related queries
    if (query.includes('discussion') || query.includes('post')) {
      return "I can help you with discussion posts! Here are some tips:\n\n• Read through existing posts before contributing\n• Provide thoughtful, substantive responses\n• Ask follow-up questions to encourage dialogue\n• Reference course materials when relevant\n\nWould you like me to help you draft a response to a specific discussion?";
    }

    // Quiz/test queries
    if (query.includes('quiz') || query.includes('test') || query.includes('exam')) {
      return "For quizzes and exams, I recommend:\n\n• Review your course syllabus for test dates\n• Check Canvas for practice materials\n• Form study groups with classmates\n• Visit your instructor's office hours\n• Use Canvas's quiz features to practice\n\nLet me know if you need help with specific course content!";
    }

    // Grade-related queries
    if (query.includes('grade') || query.includes('score')) {
      return "To check your grades:\n\n• Go to the Grades section in Canvas\n• Review feedback on submitted assignments\n• Calculate your current average if needed\n• Reach out to your instructor about any concerns\n\nRemember that grades may take time to be posted after submission.";
    }

    // Announcement queries
    if (query.includes('announcement') || query.includes('news')) {
      return "To stay updated with course announcements:\n\n• Check the Announcements section regularly\n• Enable Canvas notifications in your settings\n• Subscribe to course announcement emails\n• Look for important updates from your instructor\n\nRecent announcements often contain crucial course information!";
    }

    // Study help
    if (query.includes('study') || query.includes('help') || query.includes('learn')) {
      return "Here are some effective study strategies:\n\n• Break large topics into smaller chunks\n• Use active recall and spaced repetition\n• Form study groups with classmates\n• Utilize Canvas modules and resources\n• Take practice quizzes if available\n• Attend office hours and ask questions\n\nWhat specific topic or course would you like help with?";
    }

    // General Canvas help
    if (query.includes('canvas') || query.includes('how to')) {
      return "I'm here to help you navigate Canvas! I can assist with:\n\n• Finding assignments and due dates\n• Understanding course structure\n• Locating course materials\n• Managing your academic schedule\n• Study tips and strategies\n\nWhat would you like help with specifically?";
    }

    // Default response
    return "I'm your Canvas AI assistant! I can help you with:\n\n• **Assignments** - View due dates and details\n• **Discussions** - Participate in course discussions\n• **Grades** - Check your academic progress\n• **Announcements** - Stay updated with course news\n• **Study Tips** - Get personalized learning advice\n\nTry asking something like 'What assignments are due this week?' or 'Help me with discussions.'";
  }

  getStatus() {
    return {
      initialized: this.isInitialized,
      initializing: this.isInitializing,
      available: true
    };
  }
}

// Initialize AI Worker
const aiWorker = new AIWorker();

// Listen for messages from background script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    console.log('AI Worker received message:', message.action);

    try {
      switch (message.action) {
        case 'ai_initialize':
          const initResult = await aiWorker.initialize();
          sendResponse(initResult);
          break;

        case 'ai_generate':
          const generateResult = await aiWorker.generateCompletion(
            message.messages,
            message.options
          );
          sendResponse(generateResult);
          break;

        case 'ai_status':
          const status = aiWorker.getStatus();
          sendResponse({ success: true, data: status });
          break;

        default:
          sendResponse({ success: false, error: 'Unknown action' });
      }
    } catch (error) {
      console.error('AI Worker error:', error);
      sendResponse({ success: false, error: error.message });
    }
  })();

  return true; // Keep message channel open for async response
});

console.log('AI Worker ready to receive messages');