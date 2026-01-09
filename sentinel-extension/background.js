// Background service worker for Sentinel AI Proctor extension

let activeSessions = new Map();
let cameraStream = null;

// Enable side panel on icon click
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error(error));

console.log('SentinelAI Proctor Background Service Running');

// Message handler
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  switch (request.action) {
    case 'violation-detected':
  chrome.runtime.sendMessage({
    action: 'violation-update',
    payload: request.payload,
  });
  sendResponse({ success: true });
  break;

    case 'start-session':
      startSession(request.data, sender.tabId, sendResponse);
      break;
    case 'end-session':
      endSession(request.sessionId, sendResponse);
      break;
    case 'log-event':
      logEvent(request.eventData, sendResponse);
      break;
    default:
      sendResponse({ error: 'Unknown action' });
  }
  return true;
});

async function startSession(data, tabId, callback) {
  const { sessionId, studentId, testId, apiToken } = data;

  activeSessions.set(sessionId, {
    sessionId,
    studentId,
    testId,
    apiToken,
    tabId,
    startTime: Date.now(),
    violations: [],
  });

  // Initialize activity monitoring
  monitorActivity(sessionId, tabId);

  callback({ success: true, message: 'Session started' });
}

async function endSession(sessionId, callback) {
  const session = activeSessions.get(sessionId);
  if (!session) {
    callback({ error: 'Session not found' });
    return;
  }

  // Stop monitoring
  stopMonitoring(sessionId);

  activeSessions.delete(sessionId);
  callback({ success: true, message: 'Session ended' });
}

function monitorActivity(sessionId, tabId) {
  // Monitor tab visibility
  chrome.tabs.onActivated.addListener((activeInfo) => {
    if (activeInfo.tabId !== tabId) {
      const session = activeSessions.get(sessionId);
      if (session) {
        logActivityEvent(sessionId, 'TAB_SWITCH', 'HIGH', { newTabId: activeInfo.tabId }, session.apiToken);
      }
    }
  });

  // Monitor tab URL changes
  chrome.tabs.onUpdated.addListener((updatedTabId, changeInfo) => {
    if (updatedTabId === tabId && changeInfo.url) {
      const session = activeSessions.get(sessionId);
      if (session) {
        logActivityEvent(sessionId, 'URL_CHANGE', 'MEDIUM', { newUrl: changeInfo.url }, session.apiToken);
      }
    }
  });
}

async function logActivityEvent(sessionId, eventType, severity, details, apiToken) {
  const eventData = {
    sessionId,
    eventType,
    severity,
    details,
    timestamp: new Date().toISOString(),
  };

  // Send to API endpoint
  try {
    await fetch('http://localhost:5000/api/logs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiToken}`,
      },
      body: JSON.stringify(eventData),
    });
  } catch (error) {
    console.error('Failed to log event:', error);
  }
}

function logEvent(eventData, callback) {
  const session = activeSessions.get(eventData.sessionId);
  if (session) {
    logActivityEvent(eventData.sessionId, eventData.eventType, eventData.severity, eventData.details, session.apiToken);
  }
  callback({ success: true });
}

function stopMonitoring(sessionId) {
  console.log(`Monitoring stopped for session ${sessionId}`);
}