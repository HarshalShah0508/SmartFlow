const env = import.meta.env;

export const WEBHOOK_URL =
  env.VITE_WEBHOOK_URL || 'http://localhost:5678/webhook/smartflow-enquiry';
export const BUSINESS_NAME = env.VITE_BUSINESS_NAME || 'SmartFlow';
export const SERVICE_CATEGORIES = (
  env.VITE_SERVICE_CATEGORIES ||
  'Website Development,Digital Marketing,Consulting,Other'
)
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
export const REQUEST_TIMEOUT_MS = 20000;
