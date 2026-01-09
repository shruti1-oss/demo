// Generate random alphanumeric exam ID
export const generateExamId = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// Generate unique session ID
export const generateSessionId = () => {
  return `SESSION-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

// Calculate risk level based on risk score
export const calculateRiskLevel = (riskScore) => {
  if (riskScore < 25) return 'LOW';
  if (riskScore < 50) return 'MEDIUM';
  if (riskScore < 75) return 'HIGH';
  return 'CRITICAL';
};

// Calculate risk score based on violation type
export const getViolationSeverity = (violationType) => {
  const severityMap = {
    COPY_PASTE: 'HIGH',
    TAB_SWITCH: 'MEDIUM',
    WINDOW_BLUR: 'MEDIUM',
    NO_FACE: 'CRITICAL',
    MULTIPLE_FACES: 'CRITICAL',
    FACE_DETECTION_ERROR: 'LOW',
    GAZE_AWAY: 'MEDIUM',
    RIGHT_CLICK: 'LOW',
    NETWORK_ANOMALY: 'MEDIUM',
    KEYBOARD_PATTERN_ANOMALY: 'LOW',
    CONSOLE_OPENED: 'HIGH',
    SCREEN_SHARING_DETECTED: 'CRITICAL',
    SUSPICIOUS_ACTIVITY: 'HIGH',
  };
  return severityMap[violationType] || 'LOW';
};

// Calculate risk score impact
export const getRiskScoreImpact = (violationType) => {
  const impactMap = {
    COPY_PASTE: 15,
    TAB_SWITCH: 10,
    WINDOW_BLUR: 8,
    NO_FACE: 20,
    MULTIPLE_FACES: 20,
    FACE_DETECTION_ERROR: 2,
    GAZE_AWAY: 5,
    RIGHT_CLICK: 3,
    NETWORK_ANOMALY: 5,
    KEYBOARD_PATTERN_ANOMALY: 4,
    CONSOLE_OPENED: 15,
    SCREEN_SHARING_DETECTED: 25,
    SUSPICIOUS_ACTIVITY: 12,
  };
  return impactMap[violationType] || 1;
};

// Validate exam ID format
export const isValidExamId = (examId) => {
  return /^[A-Z0-9]{6}$/.test(examId);
};

// Format response
export const successResponse = (data, message = 'Success') => {
  return {
    success: true,
    message,
    data,
  };
};

export const errorResponse = (message = 'Error', statusCode = 500) => {
  return {
    success: false,
    message,
    statusCode,
  };
};
