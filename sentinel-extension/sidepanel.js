// Side panel script for student exam interface
// 🔔 NEW: listen for live violations

// 🔒 ADD: Exam violation listeners (side panel only)
function attachViolationListeners() {
  // Right click
  document.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    reportLocalViolation('RIGHT_CLICK', 'MEDIUM');
  });

  // Copy
  document.addEventListener('copy', (e) => {
    e.preventDefault();
    reportLocalViolation('COPY', 'HIGH');
  });

  // Paste
  document.addEventListener('paste', (e) => {
    e.preventDefault();
    reportLocalViolation('PASTE', 'HIGH');
  });

  // Cut
  document.addEventListener('cut', (e) => {
    e.preventDefault();
    reportLocalViolation('CUT', 'HIGH');
  });

  // Tab switch / minimize
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      reportLocalViolation('WINDOW_BLUR', 'MEDIUM');
    }
  });
}

chrome.runtime.onMessage.addListener((request) => {
  if (request.action === 'violation-update') {
    showViolation(request.payload);
  }
});

let guestToken = null;
let sessionId = null;
let testData = null;
let cameraStream = null;
let studentName = null;
let studentPRN = null;

const API_URL = 'http://localhost:5000/api';

async function validateTestId() {
  const testId = document.getElementById('test-id').value.trim().toUpperCase();
  const name = document.getElementById('student-name').value.trim();
  const prn = document.getElementById('student-prn').value.trim();

  // Validate inputs
  if (!testId) {
    showError('Please enter a Test ID');
    return;
  }

  if (!name) {
    showError('Please enter your full name');
    return;
  }

  if (!prn) {
    showError('Please enter your PRN');
    return;
  }

  try {
    // Call student-join endpoint to get guest token and session
    const response = await fetch(`${API_URL}/auth/student-join`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        testId,
        name,
        prn,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      showError(data.message || 'Failed to join test');
      return;
    }

    // Store session info
    guestToken = data.guestToken;
    sessionId = data.sessionId;
    studentName = name;
    studentPRN = prn;

    // Store in chrome storage for later use
    chrome.storage.local.set({
      guestToken,
      sessionId,
      studentName,
      studentPRN,
    });

    // Display exam info
    displayExamInfo();

    // Initialize camera if required (can be set in settings)
    await initializeCamera();

    document.getElementById('exam-controls').style.display = 'block';
  } catch (error) {
    console.error('Validation error:', error);
    showError('Failed to validate test. Check your connection.');
  }
}

async function initializeCamera() {
  const cameraSection = document.getElementById('camera-section');
  const cameraVideo = document.getElementById('camera-video');

  cameraSection.style.display = 'block';

  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { width: 1280, height: 720 },
    });

    cameraVideo.srcObject = cameraStream;
    cameraVideo.play();

    document.getElementById('camera-permission').style.display = 'none';
  } catch (error) {
    console.error('Camera error:', error);
    document.getElementById('camera-permission').style.display = 'block';
    showWarning('Camera access is required. Please enable camera permissions.');
  }
}

function displayExamInfo() {
  document.getElementById('test-title').textContent = studentName;
  document.getElementById('test-duration').textContent = sessionId.substring(0, 8);
  document.getElementById('test-status').textContent = 'Ready to Start';
  document.getElementById('exam-info').style.display = 'block';
  document.getElementById('btn-validate').style.display = 'none';
}

async function startExam() {
  if (!sessionId || !guestToken) {
    showError('Session not initialized');
    return;
  }
  // 🔒 ADD THIS
  
  
  try {
    const response = await fetch(`${API_URL}/tests/session/${sessionId}/start`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${guestToken}`,
        'Content-Type': 'application/json',
      },
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      showError(data.message || 'Failed to start exam');
      return;
    }
    
    // Show exam started message
    showWarning('Exam started. Stay focused and avoid suspicious activities.');
    
    // Enable fullscreen
    document.documentElement.requestFullscreen();
    attachViolationListeners();
    
    document.getElementById('btn-start').style.display = 'none';
    document.getElementById('btn-end').style.display = 'block';

    // Start monitoring
    chrome.runtime.sendMessage({
  action: 'start-proctoring',
  data: {
    sessionId,
    apiToken: guestToken,   // 👈 FIX
    settings: {
      allowRightClick: false,
      allowCopyPaste: false
    }
  }
});
  } catch (error) {
    console.error('Start exam error:', error);
    showError('Failed to start exam');
  }
}

async function endExam() {
  if (!sessionId || !guestToken) return;

  try {
    const response = await fetch(`${API_URL}/tests/session/${sessionId}/end`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${guestToken}`,
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();

    if (!response.ok) {
      showError(data.message || 'Failed to end exam');
      return;
    }

    // Exit fullscreen
    if (document.fullscreenElement) {
      document.exitFullscreen();
    }

    // Stop camera
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
    }

    showWarning('Exam ended. Thank you!');

    document.getElementById('btn-end').style.display = 'none';
    document.getElementById('btn-start').style.display = 'block';
    // Notify background to stop proctoring across tabs
    chrome.runtime.sendMessage({ action: 'stop-proctoring', sessionId });
  } catch (error) {
    console.error('End exam error:', error);
    showError('Failed to end exam');
  }
}

function startMonitoring() {
  // Monitor visibility
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      reportViolation('WINDOW_BLUR', 'MEDIUM');
    }
  });

  // Monitor for suspicious activities
  document.addEventListener('contextmenu', (e) => {
    if (!testData.settings.allowRightClick) {
      e.preventDefault();
      reportViolation('RIGHT_CLICK', 'MEDIUM');
    }
  });

  document.addEventListener('copy', (e) => {
    if (!testData.settings.allowCopyPaste) {
      e.preventDefault();
      reportViolation('COPY', 'HIGH');
    }
  });
}

async function reportViolation(eventType, severity) {
  try {
    await fetch(`${API_URL}/logs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${guestToken}`,
      },
      body: JSON.stringify({
        sessionId,
        eventType,
        severity,
        details: {},
        metadata: {
          url: window.location.href,
          tabTitle: document.title,
        },
      }),
    });
  } catch (error) {
    console.error('Error reporting violation:', error);
  }
}

function showError(message) {
  const errorDiv = document.getElementById('error-message');
  errorDiv.textContent = message;
  errorDiv.style.display = 'block';

  document.getElementById('warning-message').style.display = 'none';

  setTimeout(() => {
    errorDiv.style.display = 'none';
  }, 5000);
}

function showWarning(message) {
  const warningDiv = document.getElementById('warning-message');
  warningDiv.textContent = message;
  warningDiv.style.display = 'block';

  document.getElementById('error-message').style.display = 'none';
}

// Initialize event listeners when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  const btnValidate = document.getElementById('btn-validate');
  const btnStart = document.getElementById('btn-start');
  const btnEnd = document.getElementById('btn-end');

  if (btnValidate) {
    btnValidate.addEventListener('click', validateTestId);
  }

  if (btnStart) {
    btnStart.addEventListener('click', startExam);
  }

  if (btnEnd) {
    btnEnd.addEventListener('click', endExam);
  }
});
function showViolation({ eventType, severity, timestamp }) {
  const section = document.getElementById('violation-section');
  const list = document.getElementById('violation-list');

  section.style.display = 'block';

  const li = document.createElement('li');
  li.style.padding = '8px';
  li.style.marginBottom = '6px';
  li.style.borderRadius = '6px';
  li.style.fontSize = '13px';
  li.style.background =
    severity === 'HIGH' ? '#ffe6e6' :
    severity === 'MEDIUM' ? '#fff4cc' :
    '#e6f7ff';

  li.innerHTML = `
    <strong>${eventType.replace(/_/g, ' ')}</strong>
    <div style="font-size:11px; color:#555;">
      ${severity} • ${new Date(timestamp).toLocaleTimeString()}
    </div>
  `;

  list.prepend(li);
}
function reportLocalViolation(eventType, severity) {
  // 1️⃣ Show in UI
  showViolation({
    eventType,
    severity,
    timestamp: new Date().toISOString(),
  });

  // 2️⃣ Send to backend (reuse existing API)
  reportViolation(eventType, severity);
}
