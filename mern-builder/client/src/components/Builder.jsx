import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

const API_BASE = 'http://localhost:5001/api';

function Builder() {
  const { pageId } = useParams();
  const navigate = useNavigate();
  const [pageInfo, setPageInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Fetch current page details to populate builder
    const fetchPageDetails = async () => {
      try {
        const response = await axios.get(`${API_BASE}/page/get-page-data?id=${pageId}`);
        setPageInfo(response.data);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching page data:', err);
        alert('Failed to connect to builder backend');
        navigate('/');
      }
    };
    fetchPageDetails();
  }, [pageId, navigate]);

  useEffect(() => {
    if (loading || !pageInfo) return;

    // 2. Intercept global Fetch and XMLHttpRequest calls to re-route them
    const originalFetch = window.fetch;
    window.fetch = function (input, init) {
      let url = typeof input === 'string' ? input : input.url;
      if (url.includes('admin-ajax.php') || url.includes('/wp-json/')) {
        url = url.replace(/.*\/admin-ajax\.php/, 'http://localhost:5001/api/admin-ajax.php');
        url = url.replace(/.*\/wp-json\//, 'http://localhost:5001/api/');
        if (typeof input === 'string') {
          input = url;
        } else {
          input = new Request(url, input);
        }
      }
      return originalFetch(input, init);
    };

    const originalOpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (method, url, ...args) {
      if (url.includes('admin-ajax.php') || url.includes('/wp-json/')) {
        url = url.replace(/.*\/admin-ajax\.php/, 'http://localhost:5001/api/admin-ajax.php');
        url = url.replace(/.*\/wp-json\//, 'http://localhost:5001/api/');
      }
      return originalOpen.call(this, method, url, ...args);
    };

    // Set up global variables expected by kirki-editor.min.js
    window.wp_kirki = {
      ajaxUrl: 'http://localhost:5001/api/admin-ajax.php',
      restUrl: 'http://localhost:5001/api/',
      nonce: '1234567890',
      siteUrl: window.location.origin,
      adminUrl: `${window.location.origin}/`,
      postId: pageId,
      corePluginUrl: 'http://localhost:5001',
      postPreviewUrl: `${window.location.origin}/preview/${pageId}`,
      editor_preview_token: '12345',
      uploadBaseUrl: 'http://localhost:5001/uploads',
      postTitle: pageInfo.postTitle || 'Design Workspace',
      postType: 'page',
      kirkiWPDashboard: `${window.location.origin}/`,
      postWpEditUrl: `${window.location.origin}/editor/${pageId}`,
      version: '6.0.10',
      default_menu_id: 0,
      current_user_id: 1,
      current_user_avatar_url: '',
      current_user_name: 'Kirki Admin',
      staging_version: false,
      staging_nonce: '',
      current_screen: 'editor',
      assetsUrlBase: '/kirki-assets/',
      // We pass the local client iframe URL
      iframe_url: `${window.location.origin}/iframe/${pageId}`
    };

    // WordPress scripts assets localization
    window.wp_assets = {
      scripts: [],
      styles: []
    };

    // Mock WordPress l10n translations
    window.wp = window.wp || {};
    window.wp.i18n = window.wp.i18n || {
      __: (text) => text,
      sprintf: (text) => text,
      setLocaleData: () => {}
    };

    // 3. Dynamically insert stylesheets
    const styles = [
      { id: 'kirki-kirki-css', href: '/kirki-assets/kirki.min.css' },
      { id: 'kirki-editor-css', href: '/kirki-assets/kirki-editor.min.css' }
    ];
    styles.forEach(style => {
      if (!document.getElementById(style.id)) {
        const link = document.createElement('link');
        link.id = style.id;
        link.rel = 'stylesheet';
        link.href = style.href;
        document.head.appendChild(link);
      }
    });

    // 4. Set up iframe loading controls as defined in editor.php
    window.loading = (percentage) => {
      const overlay = document.querySelector('.kirki-loading-overlay');
      if (overlay) overlay.style.width = percentage + '%';
    };
    
    window.removeLoading = () => {
      setTimeout(() => {
        const loader = document.getElementById('kirki-loadingDiv');
        if (loader) loader.remove();
      }, 1000);
    };

    const loadingInterval = setInterval(() => {
      const overlay = document.querySelector('.kirki-loading-overlay');
      if (!overlay) {
        clearInterval(loadingInterval);
        return;
      }
      let currentWidth = parseInt(overlay.style.width || '2');
      let randomVal = Math.floor(Math.random() * 5) + 1;
      if (currentWidth < 90) {
        window.loading(currentWidth + randomVal);
      } else {
        clearInterval(loadingInterval);
      }
    }, 100);

    // 5. Dynamically load editor scripts (kirki.min.js and kirki-editor.min.js)
    if (window.kirki_scripts_loaded) return;
    window.kirki_scripts_loaded = true;

    const scriptUrl1 = '/kirki-assets/kirki.min.js';
    const scriptUrl2 = '/kirki-assets/kirki-editor.min.js';

    const script1 = document.createElement('script');
    script1.src = scriptUrl1;
    script1.async = false;
    document.body.appendChild(script1);

    const script2 = document.createElement('script');
    script2.src = scriptUrl2;
    script2.async = false;
    document.body.appendChild(script2);

    // Cleanup on unmount
    return () => {
      clearInterval(loadingInterval);
      styles.forEach(style => {
        const el = document.getElementById(style.id);
        if (el) el.remove();
      });
      // We do not remove the script tags or delete globals as the hard reload will handle it cleanly
      window.fetch = originalFetch;
      XMLHttpRequest.prototype.open = originalOpen;
    };
  }, [loading, pageInfo, pageId]);

  if (loading) {
    return (
      <div className="loading-spinner">
        <div className="spinner"></div>
        <p>Loading editor workspace...</p>
      </div>
    );
  }

  return (
    <div className="kirki-tool" style={{ width: '100vw', height: '100vh', overflow: 'hidden' }}>
      {/* Visual Builder Workspace DOM - matches editor.php precisely */}
      <div id="kirki-root"></div>
      <div id="kirki-editor-wrapper">
        <div id="kirki-top-bar"></div>
        <div id="kirki-left-bar"></div>
        <div id="kirki-content-bar">
          <div id="kirki-responsive-devices"></div>
          <div id="kirki-front-overlay"></div>
        </div>
        <div id="kirki-right-bar"></div>
        <div id="kirki-footer-bar"></div>
        <div id="kirki-floating-elems">
          <div id="kirki-alert-dialog-anchor-ele"></div>
        </div>
      </div>

      {/* Editor loading overlay */}
      <div id="kirki-loadingDiv" style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        display: 'flex', justifyContent: 'center', overflow: 'hidden', zIndex: 9,
        background: '#1d1d1d'
      }}>
        <div className="kirki-loading-left-side" style={{ background: '#181818', flex: '0 0 304px' }}>
          <div style={{ borderRight: '1px solid #282828', height: '100%', width: '48px' }}></div>
        </div>
        <div style={{ flex: 1, display: 'flex', background: '#121212', justifyContent: 'center', alignItems: 'center' }}>
          <div className="kirki-loading-wrapper" style={{
            width: '256px', height: '62px', display: 'flex',
            justifyContent: 'center', flexDirection: 'column', alignItems: 'center',
            gap: '24px', overflow: 'hidden', marginTop: '-5px'
          }}>
            <img src="/kirki-assets/images/kirki-loading.svg" alt="Kirki Loading" style={{ height: '32px' }} />
            <div className="kirki-loading" style={{
              height: '8px', borderRadius: '10px', width: '100%',
              background: '#282828', position: 'relative'
            }}>
              <div className="kirki-loading-overlay" style={{
                width: '2%', position: 'absolute', left: 0, top: 0, bottom: 0,
                background: '#167BFF', transition: 'width 3s ease', borderRadius: '10px'
              }}></div>
            </div>
          </div>
        </div>
        <div className="kirki-loading-right-side" style={{ background: '#181818', flex: '0 0 256px' }}></div>
      </div>
    </div>
  );
}

export default Builder;
