import React, { useEffect, useRef, memo } from 'react';

interface TradingViewWidgetProps {
  symbol: string;
}

const TradingViewWidget: React.FC<TradingViewWidgetProps> = ({ symbol }) => {
  const container = useRef<HTMLDivElement>(null);
  const scriptId = 'tradingview-widget-script';

  useEffect(() => {
    const createWidget = () => {
        if (container.current && 'TradingView' in window && (window as any).TradingView.widget) {
            // Clear any previous widget
            container.current.innerHTML = '';
            
            new (window as any).TradingView.widget({
              autosize: true,
              symbol: `NSE:${symbol}`,
              interval: "D",
              timezone: "Asia/Kolkata",
              theme: "dark",
              style: "1",
              locale: "in",
              enable_publishing: false,
              hide_side_toolbar: true,
              allow_symbol_change: true,
              container_id: container.current.id,
            });
        }
    }

    if (!document.getElementById(scriptId)) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://s3.tradingview.com/tv.js';
      script.async = true;
      script.onload = createWidget;
      document.head.appendChild(script);
    } else {
        createWidget();
    }

    // Clean up the container when the component unmounts
    return () => {
      if (container.current) {
        container.current.innerHTML = '';
      }
    };
  }, [symbol]);

  return (
    <div className="tradingview-widget-container h-full w-full" ref={container} id={`tradingview-widget-container-${symbol}`}>
      {/* The widget will be injected here */}
    </div>
  );
};

// Memoize the component to prevent re-renders when props haven't changed
export default memo(TradingViewWidget);
