import React, { useEffect } from 'react';

function IframeCanvas() {
  useEffect(() => {
    // Dynamically insert iframe CSS
    const styleId = 'kirki-iframe-css';
    if (!document.getElementById(styleId)) {
      const link = document.createElement('link');
      link.id = styleId;
      link.rel = 'stylesheet';
      link.href = '/kirki-assets/kirki-iframe.min.css';
      document.head.appendChild(link);
    }

    // Load customizer CSS variables stub if needed
    const styleVars = document.createElement('style');
    styleVars.innerHTML = `
      :root {
        --kirki-builder-bg: #ffffff;
      }
      body {
        margin: 0;
        padding: 0;
      }
    `;
    document.head.appendChild(styleVars);

    return () => {
      const link = document.getElementById(styleId);
      if (link) link.remove();
      styleVars.remove();
    };
  }, []);

  return (
    <div style={{ width: '100%', minHeight: '100vh', background: '#fff' }}>
      {/* Target for Visual Builder node mounting */}
      <div id="kirki-builder"></div>
    </div>
  );
}

export default IframeCanvas;
