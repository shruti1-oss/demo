# SentinelAI Proctor - AI-Powered Online Exam Proctoring System

A complete, production-ready online proctoring system built with the MERN stack (MongoDB, Express.js, React, Node.js), featuring real-time monitoring, Chrome extension integration, and AI-generated reports using Gemini API.

## 🎯 System Overview

### Core Components
1. **Backend** - Node.js/Express with MongoDB
2. **Teacher Dashboard** - React-based monitoring interface
3. **Student Chrome Extension** - Real-time activity monitoring
4. **WebSocket Server** - Socket.IO for live updates
5. **AI Report Generator** - Gemini API integration

## 🚀 Quick Start

### Prerequisites
- Node.js (v16+)
- MongoDB (local or cloud)
- Chrome Browser
- Gemini API Key

### Installation

#### 1. Backend Setup
```bash
cd sentinel-backend

# Install dependencies
npm install

# Create .env file
cat > .env << EOF
MONGODB_URI=mongodb://localhost:27017/sentinelai-proctor
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-2024
JWT_EXPIRE=7d
GEMINI_API_KEY=your-gemini-api-key-here
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
EOF

# Start development server
npm run dev
```

#### 2. Dashboard Setup
```bash
cd sentinel-dashboard

# Install dependencies
npm install

# Create .env.local
cat > .env.local << EOF
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
EOF

# Start development server
npm run dev
```

#### 3. Chrome Extension Setup
```bash
# Open Chrome and go to: chrome://extensions/
# Enable "Developer mode" (top-right toggle)
# Click "Load unpacked"
# Navigate to: sentinel-extension/
# The extension will load and be ready to use
```

## 📋 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout (requires auth)
- `GET /api/auth/me` - Get current user (requires auth)

### Tests
- `POST /api/tests` - Create test (teacher)
- `GET /api/tests` - Get all tests (teacher)
- `GET /api/tests/:id` - Get single test
- `POST /api/tests/:id/start` - Start test (teacher)
- `POST /api/tests/:id/end` - End test (teacher)
- `POST /api/tests/:testId/join` - Join test (student)
- `GET /api/tests/:id/stats` - Get test stats (teacher)

### Sessions
- `POST /api/tests/session/:sessionId/start` - Start exam session (student)
- `POST /api/tests/session/:sessionId/end` - End exam session (student)

### Logs
- `POST /api/logs` - Submit activity log (student, from extension)
- `GET /api/logs/session/:sessionId` - Get session logs (teacher)
- `GET /api/logs/test/:testId` - Get test logs (teacher)

### Reports
- `POST /api/reports/generate` - Generate AI report (teacher)
- `GET /api/reports/session/:sessionId` - Get session report
- `GET /api/reports/test/:testId` - Get test reports (teacher)
- `GET /api/reports/stats/:testId` - Get report statistics (teacher)

## 🔌 WebSocket Events

### Student to Teacher (Messages sent to backend)
```javascript
socket.emit('join-exam', { sessionId, studentId })
socket.emit('log-event', { eventType, severity, details, metadata })
socket.emit('heartbeat', {})
socket.emit('request-session-data', { sessionId })
```

### Teacher to Students (Messages received from backend)
```javascript
socket.on('activity-update', (activity) => {})
socket.on('student-connected', (data) => {})
socket.on('student-disconnected', (data) => {})
socket.on('session-data', (session) => {})
```

## 🛡️ Security Features

### Authentication
- JWT-based authentication
- Role-based access control (Teacher/Student)
- Secure password hashing with bcryptjs
- Token expiration (7 days)

### Data Protection
- MongoDB index creation for query optimization
- Rate limiting on API endpoints
- CORS configuration
- Input validation on all routes
- Audit logging for sensitive operations

### Proctoring Features
- Real-time activity monitoring
- Tab switch detection
- Window blur detection
- Copy/paste blocking
- Right-click prevention
- Fullscreen enforcement
- Face detection monitoring (via extension)

## 📊 MongoDB Models

### User
```javascript
{
  email: String (unique),
  password: String (hashed),
  role: String (enum: ['teacher', 'student']),
  name: String,
  lastLogin: Date,
  isActive: Boolean,
  timestamps: true
}
```

### Test
```javascript
{
  testId: String (unique),
  teacherId: ObjectId,
  title: String,
  status: String (enum: ['CREATED', 'ACTIVE', 'ENDED']),
  duration: Number,
  settings: {
    allowTabSwitch: Boolean,
    allowCopyPaste: Boolean,
    requireCamera: Boolean,
    requireFaceDetection: Boolean
  },
  timestamps: true
}
```

### Session
```javascript
{
  testId: ObjectId,
  studentId: ObjectId,
  sessionId: String (unique),
  status: String (enum: ['JOINED', 'IN_PROGRESS', 'COMPLETED', 'ABANDONED']),
  riskScore: Number,
  violationCount: Number,
  timestamps: true
}
```

### Log
```javascript
{
  testId: ObjectId,
  sessionId: ObjectId,
  studentId: ObjectId,
  eventType: String,
  severity: String (enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  details: Mixed,
  metadata: {
    url: String,
    tabTitle: String,
    faceCount: Number,
    confidence: Number
  },
  timestamp: Date
}
```

### Report
```javascript
{
  testId: ObjectId,
  sessionId: ObjectId,
  studentId: ObjectId,
  riskScore: Number,
  riskLevel: String (enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  summary: String,
  suspiciousBehaviors: [{
    behavior: String,
    count: Number,
    severity: String,
    description: String
  }],
  aiAnalysis: {
    rawAnalysis: String,
    patterns: [String],
    recommendations: [String]
  },
  statistics: {
    totalViolations: Number,
    tabSwitches: Number,
    windowBlurs: Number,
    faceDetectionIssues: Number,
    copyPasteAttempts: Number
  }
}
```

## 🤖 AI Report Generation

The system uses Gemini API to analyze exam logs and generate intelligence reports.

### Report Includes:
- **Risk Score** (0-100): Calculated based on violation patterns
- **Risk Level**: LOW, MEDIUM, HIGH, or CRITICAL
- **Suspicious Behaviors**: Categorized list with frequency
- **Patterns Detected**: ML-identified behavioral patterns
- **Recommendations**: Action items for teachers

### Example AI Analysis
```
Risk Score: 78 (HIGH)
- Frequent tab switching (12 times)
- Multiple instances of face not visible (5 times)
- Copy/paste attempted 3 times

Recommendation: Review exam session, interview student, consider invalidating results
```

## 🔍 Activity Monitoring

### Events Tracked
- `TAB_SWITCH` - Student switched to another browser tab
- `WINDOW_BLUR` - Browser window lost focus
- `COPY` - Copy operation attempted
- `PASTE` - Paste operation attempted
- `PRINT_SCREEN` - Print screen attempted
- `RIGHT_CLICK` - Right-click context menu
- `NO_FACE` - Face not detected by camera
- `MULTIPLE_FACES` - More than one face detected
- `FACE_NOT_VISIBLE` - Student looking away from screen
- `TEST_START` - Exam session started
- `TEST_END` - Exam session ended

## 📱 Student Chrome Extension

### Features
- Test validation and joining
- Real-time activity monitoring
- Fullscreen exam mode
- Camera integration
- Automatic violation reporting
- Session lifecycle management

### User Flow
1. Enter Test ID
2. System validates test is ACTIVE
3. Join exam session
4. Enable camera (if required)
5. Start exam (enters fullscreen)
6. Activity monitoring begins
7. End exam or timeout

## 👨‍🏫 Teacher Dashboard

### Features
- Create and manage tests
- Live student monitoring
- Real-time activity feed
- Student statistics
- Generate AI-powered reports
- Download exam transcripts
- View detailed activity logs
- Track risk scores

### Dashboard Views
- **Tests List** - All created tests with status
- **Live Dashboard** - Real-time monitoring of active exams
- **Reports** - AI-generated proctoring reports
- **Analytics** - Statistical analysis per test/student

## 🚢 Deployment

### Heroku/Railway Backend
```bash
# Push to Heroku
git push heroku main

# Set environment variables
heroku config:set MONGODB_URI=your_mongodb_atlas_uri
heroku config:set JWT_SECRET=your_secret
heroku config:set GEMINI_API_KEY=your_key
```

### Vercel Dashboard
```bash
npm run build
vercel deploy
```

### Docker Deployment
```dockerfile
# Backend Dockerfile
FROM node:18
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 5000
CMD ["npm", "start"]
```

```bash
# Build and run
docker build -t sentinelai-backend .
docker run -p 5000:5000 -e MONGODB_URI=... sentinelai-backend
```

## 📈 Performance Optimization

- MongoDB indexes on frequently queried fields
- Socket.IO namespacing for efficient broadcasting
- Pagination for log retrieval
- TTL (Time-To-Live) indexes for automatic cleanup
- Response compression with gzip
- Client-side caching strategies

## 🔐 Environment Variables

### Backend (.env)
```
MONGODB_URI=mongodb://user:pass@host:port/db
JWT_SECRET=long-random-string
JWT_EXPIRE=7d
GEMINI_API_KEY=sk-...
PORT=5000
NODE_ENV=production
CORS_ORIGIN=https://yourdomain.com
LOG_RETENTION_DAYS=30
```

### Dashboard (.env.local)
```
VITE_API_URL=https://api.yourdomain.com/api
VITE_SOCKET_URL=https://api.yourdomain.com
```

## 🧪 Testing

### Backend Tests
```bash
npm run test
npm run test:watch
```

### API Testing with cURL
```bash
# Register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"teacher@test.com","password":"password123","role":"teacher","name":"John Doe"}'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"teacher@test.com","password":"password123"}'
```

## 📝 License

MIT License

## 🤝 Support

For issues and questions, please open an issue on the repository.

---

**Built with ❤️ for secure online proctoring**
