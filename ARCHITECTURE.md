# SentinelAI - Production Architecture

## System Overview

SentinelAI is an AI-powered online exam proctoring platform using the MERN stack (MongoDB, Express, React, Node.js) with real-time WebSocket communication.

```
┌─────────────────────────────────────────────────────────────────┐
│                     SENTINELAI ARCHITECTURE                     │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  FRONTEND LAYER                 REAL-TIME LAYER                │
│  ┌──────────────────┐          ┌──────────────────┐            │
│  │  React + Vite    │◄────────►│  Socket.IO       │            │
│  │  - Dashboard     │          │  - Violations    │            │
│  │  - TestsList     │          │  - Risk Scores   │            │
│  │  - StudentCard   │          │  - Live Events   │            │
│  └──────────────────┘          └──────────────────┘            │
│                                         ▲                       │
│  BROWSER EXTENSION                      │                       │
│  ┌──────────────────┐                   │                       │
│  │  Sidepanel       │                   │                       │
│  │  Content Script  │───REST API────────┘                       │
│  │  - Monitoring    │  + WebSocket                              │
│  │  - Violations    │                                            │
│  │  - Face Detect   │                                            │
│  └──────────────────┘                                            │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                     BACKEND LAYER (NODE.JS)                     │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  API LAYER                     WEBSOCKET LAYER                 │
│  ┌──────────────────┐          ┌──────────────────┐            │
│  │ Express Routes   │          │ Socket.IO Server │            │
│  │ - Auth (JWT)     │          │ - Namespaces     │            │
│  │ - Exams CRUD     │          │ - Rooms          │            │
│  │ - Sessions CRUD  │          │ - Real-time Sync │            │
│  │ - Violations Log │          └──────────────────┘            │
│  └──────────────────┘                                            │
│         ▼                                                        │
│  BUSINESS LOGIC LAYER                                            │
│  ├─ Risk Scoring Engine                                         │
│  ├─ Violation Analyzer                                          │
│  ├─ Event Dispatcher                                            │
│  └─ Audit Logger                                                │
│         ▼                                                        │
│  MIDDLEWARE                                                      │
│  ├─ Auth Middleware                                             │
│  ├─ Rate Limiting                                               │
│  ├─ Error Handling                                              │
│  ├─ Logging                                                     │
│  └─ CORS                                                         │
│         ▼                                                        │
└─────────────────────────────────────────────────────────────────┘
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                     DATA LAYER (MONGODB)                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Collections:                                                   │
│  ├─ users (teachers, students)                                 │
│  ├─ exams (test metadata)                                       │
│  ├─ sessions (student exam attempts)                            │
│  ├─ violations (cheating events)                                │
│  ├─ audit_logs (immutable records)                              │
│  └─ device_tokens (for notifications)                           │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Core Features

### 1. Teacher Flow
- **Login**: JWT-based authentication
- **Create Exam**: Generate unique test ID, set duration, rules
- **Live Dashboard**: Real-time monitoring of all students
- **Violation Alerts**: Instant notifications of cheating behavior
- **Risk Scoring**: Dynamic risk levels per student
- **Audit Trail**: Complete timeline of all violations

### 2. Student Flow
- **Login**: JWT-based authentication
- **Enter Test ID**: Join exam session
- **Browser Extension**: Automatic monitoring starts
- **Face Detection**: MediaPipe runs client-side
- **Violation Reporting**: Only violations sent to backend (bandwidth efficient)
- **Activity Log**: Complete record of all actions

### 3. Proctoring Detection
- Copy/paste blocking (Content Script intercepts)
- Tab switch detection (focus loss events)
- Window focus loss detection (visibility API)
- Right-click blocking (context menu disabled)
- Camera-based face detection (MediaPipe Face Landmarker)
- Multiple face detection (alert if >1 face detected)
- No face detection (alert if face leaves frame)
- Gaze direction detection (head pose estimation)

## Data Models

### User
```
{
  _id: ObjectId
  email: String (unique, indexed)
  password: String (bcrypt hashed)
  role: Enum ['teacher', 'student']
  name: String
  createdAt: Date
  updatedAt: Date
  lastLogin: Date
}
```

### Exam
```
{
  _id: ObjectId
  examId: String (unique, indexed) [6-char alphanumeric]
  teacherId: ObjectId (ref: User)
  title: String
  description: String
  duration: Number (minutes)
  rules: {
    copyPasteAllowed: Boolean
    tabSwitchAllowed: Boolean
    rightClickAllowed: Boolean
    requireFaceDetection: Boolean
  }
  status: Enum ['CREATED', 'LIVE', 'ENDED']
  startTime: Date
  endTime: Date
  createdAt: Date
  updatedAt: Date
}
```

### Session
```
{
  _id: ObjectId
  sessionId: String (unique, indexed)
  examId: ObjectId (ref: Exam)
  studentId: ObjectId (ref: User)
  joinedAt: Date
  startedAt: Date
  endedAt: Date
  status: Enum ['WAITING', 'ACTIVE', 'TERMINATED', 'SUBMITTED']
  riskScore: Number (0-100, updated real-time)
  totalViolations: Number
  riskLevel: Enum ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
  metadata: {
    browserInfo: String
    ipAddress: String
    deviceInfo: String
    userAgent: String
  }
  createdAt: Date
  updatedAt: Date
}
```

### Violation
```
{
  _id: ObjectId
  sessionId: ObjectId (ref: Session)
  examId: ObjectId (ref: Exam)
  type: Enum [
    'COPY_PASTE',
    'TAB_SWITCH',
    'WINDOW_BLUR',
    'NO_FACE',
    'MULTIPLE_FACES',
    'FACE_DETECTION_ERROR',
    'GAZE_AWAY',
    'RIGHT_CLICK',
    'NETWORK_ANOMALY',
    'KEYBOARD_PATTERN_ANOMALY'
  ]
  severity: Enum ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
  timestamp: Date
  metadata: {
    description: String
    facesDetected: Number
    gazeConfidence: Number
    detectionModel: String
  }
  resolved: Boolean (default: false)
  resolvedBy: ObjectId (ref: User, teacher)
  resolution: String (note from teacher)
  createdAt: Date
  updatedAt: Date
}
```

### AuditLog
```
{
  _id: ObjectId
  sessionId: ObjectId (ref: Session)
  examId: ObjectId (ref: Exam)
  userId: ObjectId (ref: User)
  action: String (EXAM_CREATED, SESSION_STARTED, VIOLATION_LOGGED, etc.)
  resource: String (exam_id, session_id)
  changes: Object (before/after values for tracking)
  ipAddress: String
  userAgent: String
  timestamp: Date (immutable, set at creation)
  createdAt: Date (same as timestamp)
}
```

## API Design

### Authentication
- **POST /api/auth/register** - Register new user
- **POST /api/auth/login** - Login and get JWT
- **POST /api/auth/refresh** - Refresh token
- **POST /api/auth/logout** - Logout

### Exam Management
- **POST /api/exams** - Create exam (teacher only)
- **GET /api/exams/:examId** - Get exam details
- **GET /api/exams** - List exams (teacher: own exams, student: joined exams)
- **PUT /api/exams/:examId** - Update exam (teacher, if status=CREATED)
- **DELETE /api/exams/:examId** - Delete exam (teacher, if status=CREATED)
- **POST /api/exams/:examId/start** - Start exam (teacher only)
- **POST /api/exams/:examId/end** - End exam (teacher only)

### Session Management
- **POST /api/sessions/join** - Join exam with test ID
- **GET /api/sessions/:sessionId** - Get session details
- **GET /api/exams/:examId/sessions** - Get all sessions in exam (teacher only)
- **POST /api/sessions/:sessionId/approve** - Approve student to start (teacher only)
- **POST /api/sessions/:sessionId/terminate** - Terminate session (teacher only)
- **PUT /api/sessions/:sessionId/risk-score** - Update risk score (internal)

### Violation Logging
- **POST /api/violations** - Log violation (extension → backend)
- **GET /api/violations/:sessionId** - Get session violations (teacher only)
- **GET /api/violations** - List violations by exam (teacher only)
- **PUT /api/violations/:violationId/resolve** - Resolve violation with note (teacher only)

### Dashboard
- **GET /api/dashboard/overview** - Get exam overview
- **GET /api/dashboard/students** - Get students in exam with live data
- **GET /api/dashboard/timeline** - Get violation timeline

## WebSocket Events

### Student → Server
```
'session:update-risk-score' - { sessionId, riskScore, totalViolations }
'session:log-violation' - { sessionId, type, severity, metadata }
'session:heartbeat' - { sessionId, timestamp }
'session:end' - { sessionId }
```

### Server → Teacher
```
'student:joined' - { sessionId, studentName, joinedAt }
'student:approved' - { sessionId }
'violation:detected' - { sessionId, type, severity, riskScore }
'risk-score:updated' - { sessionId, riskScore, riskLevel }
'session:terminated' - { sessionId, reason }
'dashboard:update' - { students: [...], violations: [...] }
```

### Server → Student
```
'session:approved' - { can proceed with exam }
'session:terminated' - { reason }
'exam:ended' - { endTime }
'heartbeat:ack' - { serverTime }
```

## Security Measures

1. **JWT Authentication**
   - HS256 signing
   - Expiration: 15 min access token, 7 day refresh token
   - Secure HTTP-only cookies for refresh tokens

2. **Authorization**
   - Role-based access control (RBAC)
   - Resource ownership validation
   - Exam-specific session isolation

3. **Data Protection**
   - bcrypt password hashing (rounds: 12)
   - HTTPS/WSS only in production
   - Rate limiting: 100 req/min per IP, 50 req/min per user

4. **Audit Logging**
   - Immutable audit logs for all actions
   - IP and user agent tracking
   - Violation resolution tracking

5. **Extension Security**
   - Signed manifest
   - Validate exam ID format
   - Rate limit violation submissions
   - Verify student is in active session

6. **Database**
   - MongoDB user with minimal permissions
   - Connection pooling
   - Encrypted credentials in .env
   - Regular backups

## Scaling Strategy

### Phase 1 (MVP - 100 concurrent users)
- Single Node.js process
- Single MongoDB instance
- In-memory violation queue
- Socket.IO default adapter

### Phase 2 (1,000+ concurrent users)
- Node.js cluster mode
- MongoDB replication set
- Redis for session management
- Socket.IO Redis adapter for cross-server communication
- Separate WebSocket server from API server

### Phase 3 (10,000+ concurrent users)
- Kubernetes orchestration
- MongoDB sharding by examId
- Redis cluster
- Load balancer (NGINX)
- CDN for static assets
- Separate microservices for violation processing

## Performance Targets

| Metric | Target | Approach |
|--------|--------|----------|
| API Response | <100ms | Indexed queries, caching |
| WebSocket Latency | <50ms | Direct events, minimal processing |
| Violation Detection | Real-time | Client-side + batch server processing |
| Dashboard Refresh | <500ms | Debounced updates |
| Concurrent Users | 10,000+ | Horizontal scaling |

## Development Roadmap

1. **Week 1**: Backend API + Database
2. **Week 2**: WebSocket implementation
3. **Week 3**: Frontend dashboard
4. **Week 4**: Browser extension integration
5. **Week 5**: Security audit + testing
6. **Week 6**: Deployment + documentation
