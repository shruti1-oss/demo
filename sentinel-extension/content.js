// Content script for monitoring exam activity and detecting violations

let sessionId = null;
let isMonitoring = false;
let apiToken = null;

// Listen for messages from background script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'start-proctoring') {
    startProctoring(request.data);
    sendResponse({ success: true });
  } else if (request.action === 'stop-proctoring') {
    stopProctoring();
    sendResponse({ success: true });
  }
});

function startProctoring(data) {
  sessionId = data.sessionId;
  apiToken = data.apiToken;
  isMonitoring = true;

  // Disable right-click
  if (!data.settings.allowRightClick) {
    document.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      reportViolation('RIGHT_CLICK', 'MEDIUM');
    });
  }

  // Disable copy/paste if not allowed
  if (!data.settings.allowCopyPaste) {
    document.addEventListener('copy', (e) => {
      e.preventDefault();
      reportViolation('COPY', 'HIGH');
    });

    document.addEventListener('paste', (e) => {
      e.preventDefault();
      reportViolation('PASTE', 'HIGH');
    });

    document.addEventListener('cut', (e) => {
      e.preventDefault();
      reportViolation('CUT', 'HIGH');
    });
  }

  // Detect fullscreen exit
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && isMonitoring) {
      reportViolation('FULLSCREEN_EXIT', 'MEDIUM');
    }
  });

  // Monitor page visibility
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      reportViolation('WINDOW_BLUR', 'MEDIUM');
    }
  });

  console.log('Proctoring started for session:', sessionId);
}

function stopProctoring() {
  isMonitoring = false;
  sessionId = null;
  console.log('Proctoring stopped');
}

async function reportViolation(eventType, severity, details = {}) {
  if (!isMonitoring || !sessionId) return;
chrome.runtime.sendMessage({
  action: 'violation-detected',
  payload: {
    eventType,
    severity,
    timestamp: new Date().toISOString(),
  }
});
  try {
    const response = await fetch('http://localhost:5000/api/logs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiToken}`,
      },
      body: JSON.stringify({
        sessionId,
        eventType,
        severity,
        details,
        metadata: {
          url: window.location.href,
          tabTitle: document.title,
          timestamp: new Date().toISOString(),
        },
      }),
    });

    if (!response.ok) {
      console.error('Failed to report violation');
    }
  } catch (error) {
    console.error('Error reporting violation:', error);
  }
}