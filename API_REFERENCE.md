# API Reference - Live Monitoring & Reports

## Authentication

### Teacher Token
```json
{
  "token": "eyJhbGc...",
  "user": {
    "_id": "user_id",
    "email": "teacher@example.com",
    "name": "Teacher Name",
    "role": "teacher"
  }
}
```

### Guest Token (Student)
```json
{
  "guestToken": "eyJhbGc...",
  "sessionId": "session_id",
  "testId": "test_id",
  "type": "guest"
}
```

## Endpoints

### 1. Get Live Sessions
**Endpoint**: `GET /api/tests/:testId/sessions`

**Headers**:
```
Authorization: Bearer <teacher_token>
Content-Type: application/json
```

**Response** (200 OK):
```json
[
  {
    "_id": "mongo_id",
    "sessionId": "unique_session_id",
    "testId": "test_id",
    "studentName": "John Doe",
    "studentPRN": "CS-001",
    "status": "IN_PROGRESS",
    "isActive": true,
    "joinedAt": "2025-01-09T10:30:00Z",
    "startedAt": "2025-01-09T10:31:00Z",
    "endedAt": null,
    "violationCount": 3,
    "highSeverityViolations": 1,
    "riskScore": 42,
    "violationsByType": {
      "COPY": 2,
      "PASTE": 1
    }
  },
  {
    "_id": "mongo_id_2",
    "sessionId": "session_2",
    "testId": "test_id",
    "studentName": "Jane Smith",
    "studentPRN": "CS-002",
    "status": "JOINED",
    "isActive": true,
    "joinedAt": "2025-01-09T10:35:00Z",
    "startedAt": null,
    "endedAt": null,
    "violationCount": 0,
    "highSeverityViolations": 0,
    "riskScore": 0,
    "violationsByType": {}
  }
]
```

**Error Responses**:
- 401: Unauthorized (invalid token)
- 403: Forbidden (not test owner)
- 404: Test not found

---

### 2. Analyze Test & Generate Report
**Endpoint**: `POST /api/reports/test/:testId/analyze`

**Headers**:
```
Authorization: Bearer <teacher_token>
Content-Type: application/json
```

**Request Body** (empty):
```json
{}
```

**Response** (200 OK):
```json
{
  "message": "Report generated successfully",
  "report": {
    "testId": "mongo_id",
    "generatedAt": "2025-01-09T10:45:00Z",
    "reportData": {
      "testTitle": "Physics Midterm Exam",
      "testId": "PHYS-001",
      "totalStudents": 45,
      "activeSessions": 35,
      "completedSessions": 10,
      "totalViolations": 127,
      "highRiskStudents": [
        {
          "name": "John Doe",
          "prn": "CS-001",
          "riskScore": 85,
          "violations": 8
        },
        {
          "name": "Jane Smith",
          "prn": "CS-002",
          "riskScore": 72,
          "violations": 5
        }
      ],
      "violationsSummary": {
        "COPY": 45,
        "PASTE": 38,
        "RIGHT_CLICK": 44
      },
      "sessions": [
        {
          "name": "John Doe",
          "prn": "CS-001",
          "status": "COMPLETED",
          "joinedAt": "2025-01-09T10:00:00Z",
          "startedAt": "2025-01-09T10:02:00Z",
          "endedAt": "2025-01-09T10:42:00Z",
          "violationCount": 8,
          "riskScore": 85,
          "violations": [
            {
              "type": "COPY",
              "severity": "HIGH",
              "timestamp": "2025-01-09T10:15:30Z"
            },
            {
              "type": "PASTE",
              "severity": "HIGH",
              "timestamp": "2025-01-09T10:18:45Z"
            }
          ]
        }
      ]
    },
    "aiAnalysis": "## Exam Integrity Report\n\n### Overall Assessment\nThis exam showed moderate integrity concerns with 127 total violations across 45 students. While most students maintained academic honesty, 2 students exhibited suspicious behavior patterns requiring further investigation.\n\n### Key Findings\n\n**High-Risk Students:**\n- John Doe (CS-001): Risk Score 85/100 - 8 violations including 2 high-severity copy/paste attempts within 3 minutes\n- Jane Smith (CS-002): Risk Score 72/100 - 5 violations with pattern of repeated paste attempts\n\n**Violation Analysis:**\n- Copy attempts: 45 (35.4%) - Highest violation type\n- Paste attempts: 38 (29.9%) - Second most common\n- Right-click attempts: 44 (34.6%) - Context menu probing\n\n### Suspicious Patterns\n1. **Coordinated Violations**: John Doe and Jane Smith both triggered violations at similar times (10:15-10:20), suggesting possible collaboration\n2. **Repeated Paste Attempts**: Jane Smith attempted paste 3 times within 5 minutes, suggesting external resource access\n3. **Copy Followed by Paste**: Pattern in 2 students showing immediate copy-paste pairs\n\n### Risk Assessment\n\n**Critical (Score 80-100):**\n- John Doe: Multiple high-severity violations with suspicious timing\n- Recommendation: Further review, possible flagging for plagiarism check\n\n**Medium (Score 40-79):**\n- Jane Smith and 3 others: Concerning patterns but not definitive\n- Recommendation: Interview students about violations\n\n**Low (Score 0-39):**\n- 40 students: No significant concerns\n- Recommendation: Standard grading procedure\n\n### Recommendations\n\n1. **Immediate Actions:**\n   - Request explanations from John Doe and Jane Smith\n   - Review their actual answer submissions for plagiarism\n   - Check if answers match with other high-risk students\n\n2. **Process Improvements:**\n   - Increase monitoring for future exams\n   - Brief students on academic integrity expectations\n   - Consider proctored exam format for sensitive subjects\n\n3. **Policy Recommendations:**\n   - Establish clear violation thresholds for flag investigation\n   - Create plagiarism detection workflow\n   - Document decisions for consistency\n\n### Summary\nWhile this exam had a reasonable integrity rate (91% of students passed without issues), the identified high-risk students warrant further investigation before finalizing grades. The specific copy-paste patterns are concerning and suggest possible external resource access.",
    "summary": {
      "testTitle": "Physics Midterm Exam",
      "totalStudents": 45,
      "totalViolations": 127,
      "highRiskCount": 2
    }
  }
}
```

**Error Responses**:
- 400: Bad request (missing testId)
- 401: Unauthorized (invalid token)
- 403: Forbidden (not test owner)
- 404: Test not found
- 500: Gemini API error

---

### 3. Log Violation
**Endpoint**: `POST /api/logs`

**Headers**:
```
Authorization: Bearer <guest_token>
Content-Type: application/json
```

**Request Body**:
```json
{
  "testId": "test_id",
  "sessionId": "session_id",
  "eventType": "COPY",
  "severity": "HIGH",
  "description": "User attempted to copy text while tab was in focus"
}
```

**Response** (201 Created):
```json
{
  "message": "Log created successfully",
  "log": {
    "_id": "mongo_id",
    "testId": "test_id",
    "sessionId": "session_id",
    "studentId": null,
    "eventType": "COPY",
    "severity": "HIGH",
    "description": "User attempted to copy text while tab was in focus",
    "timestamp": "2025-01-09T10:35:45Z",
    "riskScore": 15,
    "metadata": {
      "guestSession": true,
      "studentName": "John Doe",
      "studentPRN": "CS-001"
    }
  }
}
```

---

## Response Status Codes

| Code | Meaning | Example |
|------|---------|---------|
| 200 | OK - Success | Sessions fetched, Report generated |
| 201 | Created - Resource created | Violation logged |
| 400 | Bad Request | Missing required field |
| 401 | Unauthorized | Invalid/missing token |
| 403 | Forbidden | Not authorized for resource |
| 404 | Not Found | Test/Session not found |
| 500 | Server Error | Database/Gemini API error |

## Session Status Values

```
JOINED       - Student entered exam, not yet started
IN_PROGRESS  - Student currently taking exam
COMPLETED    - Student finished exam normally
ABANDONED    - Student left exam prematurely
```

## Violation Types

```
COPY         - Ctrl+C / Cmd+C attempt
PASTE        - Ctrl+V / Cmd+V attempt
CUT          - Ctrl+X / Cmd+X attempt
RIGHT_CLICK  - Right-click context menu attempt
TAB_SWITCH   - Browser tab switch
WINDOW_BLUR  - Focus lost from exam tab
```

## Severity Levels

```
LOW    - Minor violation, low concern
MEDIUM - Notable violation, moderate concern
HIGH   - Serious violation, high concern
```

## Risk Score Calculation

**Formula**:
```
baseScore = violationCount × 5
severityBonus = (high_violations × 3) + (medium_violations × 1.5)
timeDecay = max(0, 10 - minutesElapsed/10)
riskScore = min(100, baseScore + severityBonus + timeDecay)
```

**Examples**:
- 0 violations = 0 risk
- 1 high violation = 8+ risk
- 3 violations (1 high, 2 medium) = 24+ risk
- 10 violations (5 high, 5 medium) = 70+ risk (HIGH)

## Example cURL Commands

### Fetch Sessions
```bash
curl -s http://localhost:5000/api/tests/TEST-001/sessions \
  -H "Authorization: Bearer eyJhbGc..." \
  | jq '.'
```

### Generate Report
```bash
curl -s -X POST http://localhost:5000/api/reports/test/TEST-001/analyze \
  -H "Authorization: Bearer eyJhbGc..." \
  -H "Content-Type: application/json" \
  | jq '.report.aiAnalysis'
```

### Log Violation
```bash
curl -s -X POST http://localhost:5000/api/logs \
  -H "Authorization: Bearer guest_token" \
  -H "Content-Type: application/json" \
  -d '{
    "testId": "TEST-001",
    "sessionId": "sess-123",
    "eventType": "COPY",
    "severity": "HIGH",
    "description": "Copy attempt detected"
  }' | jq '.'
```

## Rate Limiting

- **Sessions Fetch**: No limit (backend fetch any time)
- **Report Generation**: 1 per test (recreate by calling again)
- **Violation Logging**: 100 per minute per session
- **Gemini API**: 100 requests per minute (shared across all tests)

## Caching

- **Sessions**: Cached for 5 seconds on dashboard
- **Reports**: No caching (generated fresh each time)
- **Violations**: Immediate processing, no cache

---

**API Version**: 1.0  
**Last Updated**: January 9, 2025  
**Base URL**: http://localhost:5000/api
