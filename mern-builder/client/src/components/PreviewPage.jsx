import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

const API_BASE = 'http://localhost:5001/api';

function PreviewPage() {
  const { pageId } = useParams();
  const navigate = useNavigate();
  const [pageInfo, setPageInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPageDetails = async () => {
      try {
        const response = await axios.get(`${API_BASE}/page/get-page-data?id=${pageId}`);
        setPageInfo(response.data);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching page data:', err);
        alert('Failed to connect to preview backend');
        navigate('/');
      }
    };
    fetchPageDetails();
  }, [pageId, navigate]);

  useEffect(() => {
    if (loading || !pageInfo) return;

    // Set up global variables to render in preview/read-only mode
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
      postTitle: pageInfo.postTitle || 'Preview Workspace',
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
      current_screen: 'preview', // Force preview mode
      assetsUrlBase: '/kirki-assets/',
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

    // Load styles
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

    // Add CSS override to hide all editor controls and show only the design canvas
    const styleOverride = document.createElement('style');
    styleOverride.id = 'kirki-preview-override';
    styleOverride.innerHTML = `
      #kirki-top-bar, 
      #kirki-left-bar, 
      #kirki-right-bar, 
      #kirki-footer-bar,
      .kirki-island-toolbar,
      .kirki-canvas-ruler {
        display: none !important;
      }
      #kirki-content-bar {
        left: 0 !important;
        right: 0 !important;
        top: 0 !important;
        bottom: 0 !important;
        width: 100% !important;
        height: 100% !important;
        background: transparent !important;
      }
      .kirki-editor-canvas-iframe-wrapper {
        border: none !important;
        box-shadow: none !important;
      }
    `;
    document.head.appendChild(styleOverride);

    // Setup loader
    window.loading = () => {};
    window.removeLoading = () => {
      const loader = document.getElementById('kirki-loadingDiv');
      if (loader) loader.remove();
    };

    // Load scripts
    const script1 = document.createElement('script');
    script1.src = '/kirki-assets/kirki.min.js';
    script1.async = false;
    document.body.appendChild(script1);

    const script2 = document.createElement('script');
    script2.src = '/kirki-assets/kirki-editor.min.js';
    script2.async = false;
    document.body.appendChild(script2);

    return () => {
      styles.forEach(style => {
        const el = document.getElementById(style.id);
        if (el) el.remove();
      });
      styleOverride.remove();
      script1.remove();
      script2.remove();
      delete window.wp_kirki;
      delete window.wp_assets;
    };
  }, [loading, pageInfo, pageId]);

  if (loading) {
    return (
      <div className="loading-spinner">
        <div className="spinner"></div>
        <p>Loading live preview...</p>
      </div>
    );
  }

  return (
    <div className="kirki-tool preview-mode" style={{ width: '100vw', height: '100vh', overflow: 'auto' }}>
      <div id="kirki-root"></div>
      <div id="kirki-editor-wrapper">
        <div id="kirki-content-bar"></div>
      </div>
      <div id="kirki-loadingDiv" style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 9,
        background: '#ffffff'
      }}>
        <div className="spinner"></div>
      </div>
    </div>
  );
}

export default PreviewPage;
