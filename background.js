// Background service worker for Cursor for Canvas extension

class CanvasAPI {
  constructor() {
    this.baseURL = null;
    this.accessToken = null;
  }

  async getAccessToken() {
    const result = await chrome.storage.local.get(['canvas_access_token']);
    return result.canvas_access_token;
  }

  async setAccessToken(token) {
    await chrome.storage.local.set({ canvas_access_token: token });
    this.accessToken = token;
  }

  async getCanvasBaseURL() {
    const result = await chrome.storage.local.get(['canvas_base_url']);
    return result.canvas_base_url;
  }

  async setCanvasBaseURL(url) {
    await chrome.storage.local.set({ canvas_base_url: url });
    this.baseURL = url;
  }

  async makeAPIRequest(endpoint, options = {}) {
    const token = await this.getAccessToken();
    const baseURL = await this.getCanvasBaseURL();

    if (!token || !baseURL) {
      throw new Error('Not authenticated with Canvas');
    }

    const url = `${baseURL}/api/v1${endpoint}`;
    const headers = {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...options.headers
    };

    const response = await fetch(url, {
      ...options,
      headers
    });

    if (!response.ok) {
      throw new Error(`Canvas API error: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  async getCourses() {
    return this.makeAPIRequest('/courses?enrollment_state=active');
  }

  async getAssignments(courseId) {
    return this.makeAPIRequest(`/courses/${courseId}/assignments`);
  }

  async getDiscussionTopics(courseId) {
    return this.makeAPIRequest(`/courses/${courseId}/discussion_topics`);
  }

  async getDiscussionEntries(courseId, topicId) {
    return this.makeAPIRequest(`/courses/${courseId}/discussion_topics/${topicId}/entries`);
  }

  async getAnnouncements(courseId) {
    return this.makeAPIRequest(`/courses/${courseId}/discussion_topics?only_announcements=true`);
  }

  async getQuizzes(courseId) {
    return this.makeAPIRequest(`/courses/${courseId}/quizzes`);
  }

  async getGrades(courseId) {
    return this.makeAPIRequest(`/courses/${courseId}/enrollments?user_id=self&include[]=grades`);
  }
}

class LocalAI {
  constructor() {
    this.isInitialized = false;
    this.isInitializing = false;
  }

  async initialize() {
    if (this.isInitialized) return;
    if (this.isInitializing) {
      // Wait for initialization to complete
      while (this.isInitializing) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      return;
    }

    this.isInitializing = true;

    try {
      // Simulate initialization delay
      await new Promise(resolve => setTimeout(resolve, 2000));

      this.isInitialized = true;
      console.log('Local AI assistant initialized successfully');
    } catch (error) {
      console.error('Failed to initialize local AI assistant:', error);
      throw error;
    } finally {
      this.isInitializing = false;
    }
  }

  async makeCompletion(messages, options = {}) {
    if (!this.isInitialized) {
      await this.initialize();
    }

    try {
      // Extract the user's query and context
      const userMessage = messages.find(msg => msg.role === 'user')?.content || '';
      const systemMessage = messages.find(msg => msg.role === 'system')?.content || '';

      console.log('Generating AI response for:', userMessage);

      // Simple rule-based responses for Canvas queries
      const response = this.generateCanvasResponse(userMessage, systemMessage);

      console.log('AI response generated successfully');
      return response;
    } catch (error) {
      console.error('AI generation error:', error);
      throw error;
    }
  }

  generateCanvasResponse(userQuery, systemContext) {
    const query = userQuery.toLowerCase();

    console.log('Generating response for query:', query);
    console.log('System context:', systemContext);

    // Check if user is on a course page
    const hasCourseContext = systemContext.includes('You have access to course ID') ||
                            systemContext.includes('Current assignments:') ||
                            systemContext.includes('Discussion topics:') ||
                            systemContext.includes('Announcements:') ||
                            systemContext.includes('Quizzes:');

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
      } else if (hasCourseContext) {
        return "I can see you're on a course page! I'm trying to fetch your assignment data now. If this is taking a while, there might be an issue with your Canvas API connection. Try checking your Canvas access token in the extension settings.";
      } else {
        return "I can help you with assignments! Please make sure you're on a course page so I can fetch your current assignments.";
      }
    }

    // Discussion-related queries
    if (query.includes('discussion') || query.includes('post')) {
      if (hasCourseContext) {
        return "I can help you with discussion posts! Here are some tips:\n\n• Read through existing posts before contributing\n• Provide thoughtful, substantive responses\n• Ask follow-up questions to encourage dialogue\n• Reference course materials when relevant\n\nI can also help fetch recent discussion topics for this course. Would you like me to help you draft a response to a specific discussion?";
      } else {
        return "I can help you with discussion posts! Please navigate to a specific course page so I can fetch current discussion topics for you.";
      }
    }

    // Quiz/test queries
    if (query.includes('quiz') || query.includes('test') || query.includes('exam')) {
      if (hasCourseContext) {
        return "For quizzes and exams, I recommend:\n\n• Review your course syllabus for test dates\n• Check Canvas for practice materials\n• Form study groups with classmates\n• Visit your instructor's office hours\n• Use Canvas's quiz features to practice\n\nI can help fetch quiz information for this course. Let me know if you need help with specific course content!";
      } else {
        return "For quizzes and exams, I recommend:\n\n• Review your course syllabus for test dates\n• Check Canvas for practice materials\n• Form study groups with classmates\n• Visit your instructor's office hours\n• Use Canvas's quiz features to practice\n\nPlease navigate to a specific course page so I can fetch quiz information for you.";
      }
    }

    // Grade-related queries
    if (query.includes('grade') || query.includes('score')) {
      if (hasCourseContext) {
        return "To check your grades:\n\n• Go to the Grades section in Canvas\n• Review feedback on submitted assignments\n• Calculate your current average if needed\n• Reach out to your instructor about any concerns\n\nI can help fetch grade information for this course. Remember that grades may take time to be posted after submission.";
      } else {
        return "To check your grades:\n\n• Go to the Grades section in Canvas\n• Review feedback on submitted assignments\n• Calculate your current average if needed\n• Reach out to your instructor about any concerns\n\nPlease navigate to a specific course page so I can fetch grade information for you.";
      }
    }

    // Announcement queries
    if (query.includes('announcement') || query.includes('news')) {
      if (hasCourseContext) {
        return "To stay updated with course announcements:\n\n• Check the Announcements section regularly\n• Enable Canvas notifications in your settings\n• Subscribe to course announcement emails\n• Look for important updates from your instructor\n\nI can help fetch recent announcements for this course. Recent announcements often contain crucial course information!";
      } else {
        return "To stay updated with course announcements:\n\n• Check the Announcements section regularly\n• Enable Canvas notifications in your settings\n• Subscribe to course announcement emails\n• Look for important updates from your instructor\n\nPlease navigate to a specific course page so I can fetch announcements for you.";
      }
    }

    // Study help
    if (query.includes('study') || query.includes('help') || query.includes('learn')) {
      if (hasCourseContext) {
        return "Here are some effective study strategies:\n\n• Break large topics into smaller chunks\n• Use active recall and spaced repetition\n• Form study groups with classmates\n• Utilize Canvas modules and resources\n• Take practice quizzes if available\n• Attend office hours and ask questions\n\nI can help with course-specific study materials. What specific topic or assignment would you like help with?";
      } else {
        return "Here are some effective study strategies:\n\n• Break large topics into smaller chunks\n• Use active recall and spaced repetition\n• Form study groups with classmates\n• Utilize Canvas modules and resources\n• Take practice quizzes if available\n• Attend office hours and ask questions\n\nPlease navigate to a specific course page so I can provide more targeted study help.";
      }
    }

    // General Canvas help
    if (query.includes('canvas') || query.includes('how to')) {
      if (hasCourseContext) {
        return "I'm here to help you navigate Canvas! I can assist with:\n\n• Finding assignments and due dates for this course\n• Understanding course structure\n• Locating course materials\n• Managing your academic schedule\n• Study tips and strategies\n\nI have access to this course's data. What would you like help with specifically?";
      } else {
        return "I'm here to help you navigate Canvas! I can assist with:\n\n• Finding assignments and due dates\n• Understanding course structure\n• Locating course materials\n• Managing your academic schedule\n• Study tips and strategies\n\nPlease navigate to a specific course page for more targeted assistance.";
      }
    }

    // Default response
    if (hasCourseContext) {
      return "I'm your Canvas AI assistant! I can help you with this course:\n\n• **Assignments** - View due dates and details\n• **Discussions** - Participate in course discussions\n• **Grades** - Check your academic progress\n• **Announcements** - Stay updated with course news\n• **Study Tips** - Get personalized learning advice\n\nTry asking something like 'What assignments are due this week?' or 'Help me with discussions.'";
    } else {
      return "I'm your Canvas AI assistant! I can help you with:\n\n• **Assignments** - View due dates and details\n• **Discussions** - Participate in course discussions\n• **Grades** - Check your academic progress\n• **Announcements** - Stay updated with course news\n• **Study Tips** - Get personalized learning advice\n\nPlease navigate to a specific course page to get started, then try asking something like 'What assignments are due this week?' or 'Help me with discussions.'";
    }
  }

  async getStatus() {
    return {
      initialized: this.isInitialized,
      initializing: this.isInitializing,
      available: true
    };
  }
}

const canvasAPI = new CanvasAPI();
const localAI = new LocalAI();

// Handle OAuth2 flow for Canvas
async function authenticateWithCanvas(canvasURL) {
  try {
    // For now, we'll use a manual token approach
    // In production, implement proper OAuth2 flow
    const baseURL = canvasURL.replace(/\/$/, '');
    await canvasAPI.setCanvasBaseURL(baseURL);
    return { success: true, message: 'Canvas URL configured. Please set your access token.' };
  } catch (error) {
    console.error('Canvas authentication error:', error);
    return { success: false, error: error.message };
  }
}

// Message handler for communication with content script and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  (async () => {
    try {
      switch (request.action) {
        case 'authenticate_canvas':
          const authResult = await authenticateWithCanvas(request.canvasURL);
          sendResponse(authResult);
          break;

        case 'set_canvas_token':
          await canvasAPI.setAccessToken(request.token);
          sendResponse({ success: true });
          break;

        case 'get_ai_status':
          const aiStatus = await localAI.getStatus();
          sendResponse({ success: true, data: aiStatus });
          break;

        case 'initialize_ai':
          try {
            await localAI.initialize();
            sendResponse({ success: true });
          } catch (error) {
            sendResponse({ success: false, error: error.message });
          }
          break;

        case 'get_auth_status':
          const token = await canvasAPI.getAccessToken();
          const baseURL = await canvasAPI.getCanvasBaseURL();
          const aiStatus2 = await localAI.getStatus();
          sendResponse({
            authenticated: !!(token && baseURL),
            aiConfigured: aiStatus2.initialized,
            aiInitializing: aiStatus2.initializing,
            baseURL
          });
          break;

        case 'get_courses':
          const courses = await canvasAPI.getCourses();
          sendResponse({ success: true, data: courses });
          break;

        case 'get_assignments':
          const assignments = await canvasAPI.getAssignments(request.courseId);
          sendResponse({ success: true, data: assignments });
          break;

        case 'get_discussion_topics':
          const topics = await canvasAPI.getDiscussionTopics(request.courseId);
          sendResponse({ success: true, data: topics });
          break;

        case 'get_discussion_entries':
          const entries = await canvasAPI.getDiscussionEntries(request.courseId, request.topicId);
          sendResponse({ success: true, data: entries });
          break;

        case 'get_announcements':
          const announcements = await canvasAPI.getAnnouncements(request.courseId);
          sendResponse({ success: true, data: announcements });
          break;

        case 'get_quizzes':
          const quizzes = await canvasAPI.getQuizzes(request.courseId);
          sendResponse({ success: true, data: quizzes });
          break;

        case 'ai_completion':
          const completion = await localAI.makeCompletion(request.messages);
          sendResponse({ success: true, data: completion });
          break;

        case 'process_ai_query':
          await processAIQuery(request.query, request.context, sendResponse);
          break;

        default:
          sendResponse({ success: false, error: 'Unknown action' });
      }
    } catch (error) {
      console.error('Background script error:', error);
      sendResponse({ success: false, error: error.message });
    }
  })();

  return true; // Keep message channel open for async response
});

// Process AI queries with Canvas context
async function processAIQuery(query, context, sendResponse) {
  try {
    const courseId = context.courseId;
    let systemPrompt = "You are Cursor for Canvas, an AI assistant integrated with Canvas LMS. ";
    let contextData = "";

    console.log('Processing AI query:', query);
    console.log('Context received:', context);
    console.log('Course ID:', courseId);

    // Check if we have a valid course context
    if (!courseId) {
      const response = await localAI.makeCompletion([
        { role: 'system', content: systemPrompt + "The user is not currently viewing a specific course page." },
        { role: 'user', content: query }
      ]);
      sendResponse({ success: true, data: response });
      return;
    }

    // Handle specific query types when we have course context
    if (query.toLowerCase().includes('assignment')) {
      try {
        const assignments = await canvasAPI.getAssignments(courseId);
        contextData = `Current assignments: ${JSON.stringify(assignments, null, 2)}`;
        systemPrompt += "Help the user with assignment-related questions using the Canvas assignments data provided.";
      } catch (error) {
        console.error('Failed to fetch assignments:', error);
        contextData = "Could not fetch assignments data.";
        systemPrompt += "Help the user with assignment-related questions. Note that assignment data could not be fetched.";
      }
    } else if (query.toLowerCase().includes('discussion')) {
      try {
        const topics = await canvasAPI.getDiscussionTopics(courseId);
        contextData = `Discussion topics: ${JSON.stringify(topics, null, 2)}`;
        systemPrompt += "Help the user with discussion-related questions using the Canvas discussion data provided.";
      } catch (error) {
        console.error('Failed to fetch discussions:', error);
        contextData = "Could not fetch discussion data.";
        systemPrompt += "Help the user with discussion-related questions. Note that discussion data could not be fetched.";
      }
    } else if (query.toLowerCase().includes('announcement')) {
      try {
        const announcements = await canvasAPI.getAnnouncements(courseId);
        contextData = `Announcements: ${JSON.stringify(announcements, null, 2)}`;
        systemPrompt += "Help the user with announcement-related questions using the Canvas announcements data provided.";
      } catch (error) {
        console.error('Failed to fetch announcements:', error);
        contextData = "Could not fetch announcements data.";
        systemPrompt += "Help the user with announcement-related questions. Note that announcements data could not be fetched.";
      }
    } else if (query.toLowerCase().includes('quiz')) {
      try {
        const quizzes = await canvasAPI.getQuizzes(courseId);
        contextData = `Quizzes: ${JSON.stringify(quizzes, null, 2)}`;
        systemPrompt += "Help the user with quiz-related questions using the Canvas quiz data provided.";
      } catch (error) {
        console.error('Failed to fetch quizzes:', error);
        contextData = "Could not fetch quiz data.";
        systemPrompt += "Help the user with quiz-related questions. Note that quiz data could not be fetched.";
      }
    } else {
      systemPrompt += `Help the user with their Canvas-related questions. You have access to course ID ${courseId}.`;
    }

    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'system', content: `Context data: ${contextData}` },
      { role: 'user', content: query }
    ];

    const response = await localAI.makeCompletion(messages);
    sendResponse({ success: true, data: response });
  } catch (error) {
    console.error('AI query processing error:', error);
    sendResponse({ success: false, error: error.message });
  }
}

// Extension installation and startup
chrome.runtime.onInstalled.addListener(async (details) => {
  console.log('Cursor for Canvas extension installed');

  // Auto-initialize AI model on first install for better UX
  if (details.reason === 'install') {
    console.log('First time installation - starting AI model initialization');
    try {
      await localAI.initialize();
      console.log('AI model auto-initialized successfully');
    } catch (error) {
      console.log('AI model auto-initialization failed, user will need to initialize manually:', error.message);
    }
  }
});

// Auto-initialize on extension startup if not already initialized
chrome.runtime.onStartup.addListener(async () => {
  console.log('Extension starting up');
  const status = await localAI.getStatus();
  if (!status.initialized && !status.initializing) {
    console.log('Starting background AI model initialization');
    try {
      await localAI.initialize();
      console.log('Background AI model initialization completed');
    } catch (error) {
      console.log('Background AI model initialization failed:', error.message);
    }
  }
});