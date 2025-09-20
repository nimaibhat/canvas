# Cursor for Canvas

An AI assistant Chrome extension that fully integrates with Canvas LMS, providing natural language interactions with your Canvas courses, assignments, discussions, and more.

## Features

- 🤖 **AI-Powered Assistant**: Chat with an AI that understands your Canvas courses
- 📝 **Assignment Management**: Get summaries of upcoming assignments and due dates
- 💬 **Discussion Insights**: Summarize discussion posts and generate replies
- 📢 **Announcement Tracking**: Stay updated with course announcements
- 🎯 **Grade Overview**: Quick access to your grades and performance
- 📊 **Quiz Management**: Track upcoming quizzes and deadlines
- 🔧 **Seamless Integration**: Sidebar that works on all Canvas pages

## Installation

### Prerequisites

1. **Canvas LMS Access**: You need access to a Canvas instance (e.g., yourschool.instructure.com)
2. **Canvas API Token**: Personal access token from your Canvas account
3. **OpenAI API Key**: For AI functionality (get from platform.openai.com)

### Setup Steps

1. **Download the Extension**
   ```bash
   git clone https://github.com/yourusername/cursor-for-canvas.git
   cd cursor-for-canvas
   ```

2. **Load as Unpacked Extension**
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top right)
   - Click "Load unpacked" and select the extension directory
   - The extension should now appear in your extensions list

3. **Configure Canvas LMS**
   - Click the Cursor for Canvas extension icon in Chrome toolbar
   - Enter your Canvas URL (e.g., `https://yourschool.instructure.com`)
   - Generate and enter your Canvas API access token:
     - Go to Canvas → Account → Settings
     - Scroll to "Approved Integrations"
     - Click "+ New Access Token"
     - Give it a purpose (e.g., "Cursor for Canvas")
     - Copy the generated token and paste it in the extension

4. **Configure OpenAI API**
   - In the extension popup, enter your OpenAI API key
   - Get your API key from [platform.openai.com](https://platform.openai.com)

5. **Start Using**
   - Navigate to any Canvas page
   - Click the "🤖 AI Assistant" button or use the extension popup
   - Start chatting with your AI assistant!

## Usage

### Quick Actions

The sidebar provides quick action buttons for common tasks:

- **📝 Assignments**: Get upcoming assignments and deadlines
- **💬 Discussions**: Summarize recent discussion activity
- **📢 Announcements**: View latest course announcements
- **📊 Quizzes**: Check upcoming quizzes and tests
- **🎯 Grades**: Overview of your current grades

### Example Queries

Try asking the AI assistant:

- "What assignments are due this week?"
- "Summarize the recent discussion posts in my Philosophy class"
- "What are the latest announcements?"
- "Help me draft a reply to this discussion post"
- "Show me my quiz schedule for next week"
- "What's my current grade in Biology?"

### Features

- **Context-Aware**: The AI knows which course page you're viewing
- **Resizable Sidebar**: Drag the left edge to resize the assistant panel
- **Minimizable**: Click the minimize button to reduce sidebar to icon
- **Responsive**: Works on different screen sizes

## Development

### Project Structure

```
cursor-for-canvas/
├── manifest.json          # Extension manifest (Manifest V3)
├── background.js          # Service worker with Canvas API integration
├── content.js            # Content script for sidebar injection
├── popup.html            # Extension popup interface
├── popup.js              # Popup functionality
├── sidebar.html          # AI assistant chat interface
├── sidebar.js            # Sidebar functionality and AI integration
├── sidebar.css           # Additional sidebar styles
├── icons/                # Extension icons
│   ├── icon16.png
│   ├── icon32.png
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

### Key Components

#### Background Service Worker (`background.js`)
- Handles Canvas API authentication and requests
- Manages OpenAI API integration
- Provides secure token storage
- Processes AI queries with Canvas context

#### Content Script (`content.js`)
- Injects the AI assistant sidebar into Canvas pages
- Detects course context and page types
- Handles sidebar positioning and resizing
- Communicates between Canvas pages and the assistant

#### AI Assistant Sidebar (`sidebar.html/js`)
- Chat-style interface for user interactions
- Quick action buttons for common tasks
- Real-time Canvas data integration
- OpenAI API integration for natural language processing

### Canvas API Integration

The extension integrates with Canvas LMS through the following endpoints:

- `/api/v1/courses` - Get user's courses
- `/api/v1/courses/:id/assignments` - Course assignments
- `/api/v1/courses/:id/discussion_topics` - Discussion topics
- `/api/v1/courses/:id/announcements` - Course announcements
- `/api/v1/courses/:id/quizzes` - Course quizzes
- `/api/v1/courses/:id/enrollments` - Grades and enrollment info

### AI Integration

The extension uses OpenAI's GPT models to:

1. **Process Natural Language Queries**: Convert user questions into Canvas API calls
2. **Summarize Content**: Analyze discussions, announcements, and assignments
3. **Generate Responses**: Help draft replies and responses
4. **Provide Insights**: Offer study suggestions and deadline reminders

## Security & Privacy

- **Secure Storage**: API tokens are stored using Chrome's secure storage API
- **Local Processing**: All data processing happens locally in the extension
- **No Data Collection**: The extension doesn't collect or transmit personal data
- **API Key Safety**: OpenAI API keys are stored securely and only used for requests

## Troubleshooting

### Common Issues

1. **Extension not loading**
   - Make sure you've enabled Developer mode in Chrome extensions
   - Check the console for any JavaScript errors
   - Reload the extension and refresh Canvas pages

2. **Canvas API not working**
   - Verify your Canvas URL is correct (include https://)
   - Ensure your access token is valid and has proper permissions
   - Check if your Canvas instance allows API access

3. **AI not responding**
   - Verify your OpenAI API key is correct
   - Check your OpenAI account has available credits
   - Look for error messages in the extension popup

4. **Sidebar not appearing**
   - Make sure you're on a Canvas page (*.instructure.com)
   - Try clicking the "🤖 AI Assistant" button
   - Check if the extension is properly configured

### Debug Mode

To enable debug logging:

1. Open Chrome DevTools (F12)
2. Go to the Console tab
3. Look for messages prefixed with "Cursor for Canvas"

## Permissions

The extension requires the following permissions:

- **storage**: Store Canvas and OpenAI API credentials securely
- **identity**: For future OAuth2 enhancement
- **scripting**: Inject the AI assistant into Canvas pages
- **activeTab**: Access the current Canvas page for context
- **host_permissions**: Access Canvas LMS domains (*.instructure.com)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly with a Canvas instance
5. Submit a pull request

### Development Setup

1. Clone the repository
2. Make changes to the source files
3. Load the extension in Chrome as unpacked
4. Test on a Canvas instance
5. Check browser console for errors

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Disclaimer

This extension is not officially affiliated with Canvas LMS or Instructure. It's an independent tool designed to enhance the Canvas experience through AI assistance.

## Support

For issues, questions, or feature requests:

1. Check the troubleshooting section above
2. Open an issue on GitHub
3. Provide details about your Canvas instance and browser version

---

**Note**: Before using this extension, make sure your institution allows browser extensions and API access to Canvas. Some institutions may have policies restricting third-party integrations.