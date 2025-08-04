/**
 * Checks if the Indian stock market (NSE/BSE) is currently open.
 * Market hours: 9:15 AM to 3:30 PM IST (GMT+5:30), Monday to Friday.
 * @returns 'OPEN' or 'CLOSED'.
 */
export const getMarketStatus = (): 'OPEN' | 'CLOSED' => {
  try {
    const now = new Date();
    
    // Get current date and time parts in IST (Asia/Kolkata timezone)
    const options: Intl.DateTimeFormatOptions = {
        timeZone: 'Asia/Kolkata',
        weekday: 'short', // Mon, Tue, etc.
        hour: 'numeric',
        minute: 'numeric',
        hour12: false, // 24-hour format
    };
    const formatter = new Intl.DateTimeFormat('en-US', options);
    const parts = formatter.formatToParts(now);

    const dayPart = parts.find(p => p.type === 'weekday');
    const hourPart = parts.find(p => p.type === 'hour');
    const minutePart = parts.find(p => p.type === 'minute');

    if (!dayPart || !hourPart || !minutePart) {
      console.error("Could not determine current time in IST.");
      return 'CLOSED'; // Default to closed on error
    }

    const day = dayPart.value;
    const hour = parseInt(hourPart.value, 10);
    const minute = parseInt(minutePart.value, 10);

    // Check if it's a weekday (Monday to Friday)
    if (day === 'Sat' || day === 'Sun') {
      return 'CLOSED';
    }

    // Check market hours
    // Market opens at 9:15 AM
    const marketOpen = hour > 9 || (hour === 9 && minute >= 15);
    // Market closes at 3:30 PM (15:30)
    const marketClosed = hour > 15 || (hour === 15 && minute >= 30);

    if (marketOpen && !marketClosed) {
      return 'OPEN';
    } else {
      return 'CLOSED';
    }
  } catch (e) {
      console.error("Error checking market status:", e);
      // In case of any error (e.g., Intl API not supported), default to closed
      return 'CLOSED';
  }
};
