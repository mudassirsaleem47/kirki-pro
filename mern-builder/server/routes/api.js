import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { Page, Project, Symbol, Form } from '../models/db.js';

const router = express.Router();

// Setup Multer for Media Uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = './public/uploads';
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

// Helper to seed default project and page if database is empty
async function getOrCreateDefaultProjectAndPage() {
  let project = await Project.findOne();
  if (!project) {
    project = await Project.create({
      name: 'Default Project',
      description: 'Your first Kirki standalone project',
      globalStyles: {},
      customFonts: []
    });
    console.log(`Created default project: ${project._id}`);
  }

  let page = await Page.findOne({ projectId: project._id });
  if (!page) {
    page = await Page.create({
      projectId: project._id,
      title: 'Home Page',
      slug: 'home',
      blocks: [],
      styles: {}
    });
    console.log(`Created default page: ${page._id}`);
  }

  return { projectId: project._id, pageId: page._id };
}

// ----------------------------------------------------
// Handlers mapping WordPress Page Builder Endpoints
// ----------------------------------------------------

// 1. Get Common Data (License settings, API status, etc.)
async function handleGetCommonData(req, res) {
  const settings = {
    license_key: {
      key: 'B5E0B5F8DD8689E6ACA49DD6E6E1A930',
      valid: true
    },
    post_max_size: '50M',
    php_zip_ext_enabled: true,
    is_show_wp_theme_header_footer: false,
    unsplash_api_key: '',
    unsplash_status: false,
    pexels_api_key: '',
    pexels_status: false,
    chatGPT_api_key: '',
    chatGPT_status: false,
    smooth_scroll: true
  };
  res.json(settings);
}

// Helper to extract active projectId from request context
async function getProjectIdFromRequest(req) {
  let projectId = req.query.projectId || req.body.projectId;
  if (projectId) return projectId;

  let pageId = req.query.pageId || req.body.pageId || req.query.post_id || req.body.post_id || req.query.id || req.body.id;
  
  if (!pageId && req.headers.referer) {
    const match = req.headers.referer.match(/\/(editor|iframe|preview)\/([a-zA-Z0-9_-]+)/);
    if (match) {
      pageId = match[2];
    }
  }

  if (pageId) {
    const page = await Page.findById(pageId);
    if (page) {
      return page.projectId;
    }
  }

  // Fallback to first available project
  const firstProject = await Project.findOne();
  return firstProject ? firstProject._id : null;
}

// 2. Get Page Data (Blocks & Styles)
async function handleGetPageData(req, res) {
  const pageId = req.query.id || req.body.id;
  
  try {
    let targetPage;
    if (!pageId || pageId === 'default' || pageId === 'undefined') {
      const defaults = await getOrCreateDefaultProjectAndPage();
      targetPage = await Page.findById(defaults.pageId);
    } else {
      targetPage = await Page.findById(pageId);
    }

    if (!targetPage) {
      return res.status(404).json({ error: 'Page not found' });
    }

    // Merge project-wide global styles with page-specific styles
    const project = await Project.findById(targetPage.projectId);
    const globalStyles = (project && project.globalStyles) ? project.globalStyles : {};
    const localStyles = targetPage.styles || {};
    const mergedStyles = { ...globalStyles, ...localStyles };

    res.json({
      blocks: (targetPage.blocks && Object.keys(targetPage.blocks).length > 0) ? targetPage.blocks : null,
      styles: mergedStyles,
      preview_url: `/preview/${targetPage._id}`,
      is_kirki_editor_mode: true,
      content_length: 0
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

// 3. Save Page Data (Splitting global styles out to Project level)
async function handleSavePageData(req, res) {
  let rawData = req.body.data;
  const pageId = req.body.id;

  try {
    if (!pageId) {
      return res.status(400).json({ error: 'Missing page ID' });
    }

    if (typeof rawData === 'string') {
      rawData = JSON.parse(rawData);
    }

    const blocks = rawData.blocks || [];
    const incomingStyles = rawData.styles || rawData.styleBlocks || {};

    const currentPage = await Page.findById(pageId);
    if (!currentPage) {
      return res.status(404).json({ error: 'Page not found' });
    }

    const projectId = currentPage.projectId;

    // Separate local styles and global styles (isDefault or isGlobal)
    const project = await Project.findById(projectId);
    const globalStyles = (project && project.globalStyles) ? project.globalStyles : {};
    const localStyles = {};

    for (const key in incomingStyles) {
      const sb = incomingStyles[key];
      if (sb && (sb.isDefault || sb.isGlobal)) {
        globalStyles[key] = sb;
      } else {
        localStyles[key] = sb;
      }
    }

    if (project) {
      await Project.findByIdAndUpdate(projectId, { globalStyles });
    }

    await Page.findByIdAndUpdate(pageId, {
      blocks,
      styles: localStyles
    }, { new: true });

    res.json({
      status: 'Page data saved.',
      staging_version: '1.0.0'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

// Helper Controllers for Global Variables, custom fonts, viewport list, and page data updates
async function handleSaveUserSavedData(req, res) {
  try {
    const projectId = await getProjectIdFromRequest(req);
    if (!projectId) return res.status(400).json({ error: 'Missing project context' });

    let rawData = req.body.data;
    if (typeof rawData === 'string') {
      rawData = JSON.parse(rawData);
    }

    await Project.findByIdAndUpdate(projectId, { userSavedData: rawData });
    res.json({ status: 'User saved data saved' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function handleGetUserSavedData(req, res) {
  try {
    const projectId = await getProjectIdFromRequest(req);
    if (!projectId) return res.status(400).json({ error: 'Missing project context' });

    const project = await Project.findById(projectId);
    const savedData = (project && project.userSavedData) ? project.userSavedData : {};
    
    if (!savedData.variableData) {
      savedData.variableData = {
        data: [
          { title: 'Colors', key: 'color', modes: [{ title: 'Default', key: 'default' }], variables: [] },
          { title: 'Numbers', key: 'size', modes: [{ title: 'Default', key: 'default' }], variables: [] },
          { title: 'Text Styles', key: 'text-style', modes: [{ title: 'Default', key: 'default' }], variables: [] },
          { title: 'Font Family', key: 'font-family', modes: [{ title: 'Default', key: 'default' }], variables: [] }
        ]
      };
    }
    
    res.json(savedData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function handleSaveUserController(req, res) {
  try {
    const projectId = await getProjectIdFromRequest(req);
    if (!projectId) return res.status(400).json({ error: 'Missing project context' });

    let rawData = req.body.data;
    if (typeof rawData === 'string') {
      rawData = JSON.parse(rawData);
    }

    await Project.findByIdAndUpdate(projectId, { userController: rawData });
    res.json({ status: 'User controller data saved' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function handleGetUserController(req, res) {
  try {
    const projectId = await getProjectIdFromRequest(req);
    if (!projectId) return res.status(400).json({ error: 'Missing project context' });

    const project = await Project.findById(projectId);
    res.json((project && project.userController) ? project.userController : {});
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function handleSaveUserCustomFonts(req, res) {
  try {
    const projectId = await getProjectIdFromRequest(req);
    if (!projectId) return res.status(400).json({ error: 'Missing project context' });

    let rawData = req.body.data;
    if (typeof rawData === 'string') {
      rawData = JSON.parse(rawData);
    }

    await Project.findByIdAndUpdate(projectId, { customFonts: rawData });
    res.json({ status: 'User custom fonts data saved' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function handleGetUserCustomFonts(req, res) {
  try {
    const projectId = await getProjectIdFromRequest(req);
    if (!projectId) return res.status(400).json({ error: 'Missing project context' });

    const project = await Project.findById(projectId);
    res.json((project && project.customFonts) ? project.customFonts : {});
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function handleUpdatePageData(req, res) {
  let options = req.body.options || req.body;
  try {
    if (typeof options === 'string') {
      options = JSON.parse(options);
    }
    const pageId = options.ID || options.id || req.body.id;
    if (!pageId) {
      return res.status(400).json({ error: 'Missing page ID for update' });
    }

    const currentPage = await Page.findById(pageId);
    if (!currentPage) {
      return res.status(404).json({ error: 'Page not found' });
    }

    const projectId = currentPage.projectId;
    const updateData = {};
    
    if (options.post_title) {
      updateData.title = options.post_title;
    }
    if (options.post_name) {
      updateData.slug = options.post_name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    }
    if (options.blocks) {
      updateData.blocks = options.blocks;
    }
    const incomingStyles = options.styleBlocks || options.styles;
    if (incomingStyles) {
      const project = await Project.findById(projectId);
      const globalStyles = (project && project.globalStyles) ? project.globalStyles : {};
      const localStyles = {};

      for (const key in incomingStyles) {
        const sb = incomingStyles[key];
        if (sb && (sb.isDefault || sb.isGlobal)) {
          globalStyles[key] = sb;
        } else {
          localStyles[key] = sb;
        }
      }

      if (project) {
        await Project.findByIdAndUpdate(projectId, { globalStyles });
      }
      updateData.styles = localStyles;
    }

    const updatedPage = await Page.findByIdAndUpdate(pageId, updateData, { new: true });
    
    res.json({
      id: updatedPage._id,
      title: updatedPage.title,
      slug: updatedPage.slug,
      status: 'publish',
      post_type: 'page',
      preview_url: `/preview/${updatedPage._id}`,
      editor_url: `/editor/${updatedPage._id}`
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

// 4. Get Pages List
async function handleGetPagesList(req, res) {
  const endpoint = req.query.endpoint || req.body.endpoint;
  let projectId = req.query.projectId || req.body.projectId;
  try {
    // If projectId is not sent but request is from the editor, resolve it from the Referer URL
    if (!projectId && req.headers.referer) {
      const match = req.headers.referer.match(/\/(editor|iframe|preview)\/([a-zA-Z0-9_-]+)/);
      if (match) {
        const pageId = match[2];
        const currentPage = await Page.findById(pageId);
        if (currentPage) {
          projectId = currentPage.projectId;
        }
      }
    }

    const query = projectId ? { projectId } : {};
    const pages = await Page.find(query);
    
    // Format response like WordPress Page controller output
    const formattedPages = pages.map(p => ({
      id: p._id,
      title: p.title,
      slug: p.slug,
      status: 'publish',
      post_type: 'page',
      preview_url: `/preview/${p._id}`,
      editor_url: `/editor/${p._id}`,
      isFrontPage: p.slug === 'home'
    }));

    if (endpoint === 'get-pages-for-pages-panel') {
      res.json({
        success: true,
        data: {
          pages: formattedPages,
          total: formattedPages.length
        }
      });
    } else {
      res.json(formattedPages);
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

// 5. Add New Page
async function handleAddNewPage(req, res) {
  let options = req.body.options || req.body;
  const projectId = req.body.projectId || req.query.projectId;
  try {
    if (typeof options === 'string') {
      options = JSON.parse(options);
    }

    let targetProjectId = projectId;
    if (!targetProjectId && req.headers.referer) {
      const match = req.headers.referer.match(/\/(editor|iframe|preview)\/([a-zA-Z0-9_-]+)/);
      if (match) {
        const pageId = match[2];
        const currentPage = await Page.findById(pageId);
        if (currentPage) {
          targetProjectId = currentPage.projectId;
        }
      }
    }

    if (!targetProjectId) {
      const defaults = await getOrCreateDefaultProjectAndPage();
      targetProjectId = defaults.projectId;
    }

    const newPage = await Page.create({
      projectId: targetProjectId,
      title: options.post_title || 'Untitled Page',
      slug: (options.post_title || 'untitled').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      blocks: [],
      styles: {}
    });

    res.json({
      id: newPage._id,
      title: newPage.title,
      slug: newPage.slug,
      status: 'draft',
      post_type: 'page',
      preview_url: `/preview/${newPage._id}`,
      editor_url: `/editor/${newPage._id}`
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

// 6. Delete Page
async function handleDeletePage(req, res) {
  const pageId = req.body.id;
  try {
    await Page.findByIdAndDelete(pageId);
    res.json({ status: 'Page deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

// 7. Get Symbols List
async function handleGetSymbolsList(req, res) {
  try {
    const symbols = await Symbol.find();
    const formatted = symbols.map(s => ({
      id: s._id,
      symbolData: {
        root: s.blocks ? s.blocks.root : null,
        data: s.blocks,
        styleBlocks: s.styles,
        category: s.type
      },
      type: s.type
    }));
    res.json(formatted);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

// 8. Save User Symbol
async function handleSaveSymbol(req, res) {
  let rawData = req.body.data;
  try {
    if (typeof rawData === 'string') {
      rawData = JSON.parse(rawData);
    }

    const { projectId } = await getOrCreateDefaultProjectAndPage();

    // Create symbol
    const newSymbol = await Symbol.create({
      projectId,
      name: rawData.name || 'Custom Symbol',
      type: rawData.category || 'section',
      blocks: rawData,
      styles: rawData.styleBlocks || {}
    });

    res.json({
      id: newSymbol._id,
      symbolData: rawData,
      type: newSymbol.type,
      html: '' // Frontend preview HTML, can be generated dynamically
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

// 9. Update Symbol
async function handleUpdateSymbol(req, res) {
  const symbolId = req.body.symbol_id;
  let rawData = req.body.data;

  try {
    if (typeof rawData === 'string') {
      rawData = JSON.parse(rawData);
    }

    const updated = await Symbol.findByIdAndUpdate(symbolId, {
      name: rawData.name,
      type: rawData.category || 'section',
      blocks: rawData,
      styles: rawData.styleBlocks || {}
    }, { new: true });

    res.json({
      id: updated._id,
      symbolData: rawData,
      type: updated.type
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

// 10. Delete Symbol
async function handleDeleteSymbol(req, res) {
  const symbolId = req.body.symbol_id;
  try {
    await Symbol.findByIdAndDelete(symbolId);
    res.json(true);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

// 11. Media Upload Handler
async function handleUploadMedia(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const port = process.env.PORT || 5001;
    const fileUrl = `${req.protocol}://${req.hostname}:${port}/uploads/${req.file.filename}`;

    res.json({
      status: 'success',
      data: {
        id: req.file.filename,
        url: fileUrl,
        title: req.file.originalname,
        filename: req.file.filename
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

// ----------------------------------------------------
// Catch-All WordPress admin-ajax.php / REST Router
// ----------------------------------------------------
async function handleWpAjax(req, res) {
  const action = req.query.action || req.body.action;
  const endpoint = req.query.endpoint || req.body.endpoint;

  console.log(`[WP AJAX Intercept] Action: ${action}, Endpoint: ${endpoint}`);

  switch (endpoint) {
    case 'get-common-data':
      return handleGetCommonData(req, res);
    case 'get-page-data':
      return handleGetPageData(req, res);
    case 'save-page-data':
      return handleSavePageData(req, res);
    case 'get-pages-list':
    case 'get-pages-for-pages-panel':
      return handleGetPagesList(req, res);
    case 'add-new-page':
      return handleAddNewPage(req, res);
    case 'delete-page':
      return handleDeletePage(req, res);
    case 'get-symbol-list':
      return handleGetSymbolsList(req, res);
    case 'save-user-saved-symbol-data':
      return handleSaveSymbol(req, res);
    case 'update-user-saved-symbol-data':
      return handleUpdateSymbol(req, res);
    case 'delete-user-saved-symbol-data':
      return handleDeleteSymbol(req, res);
    case 'upload-media':
      // Express router upload middleware handles this, but if routed here:
      return res.status(400).json({ error: 'Use dedicated /api/media/upload route' });
    case 'get-user-controller':
      return handleGetUserController(req, res);
    case 'save-user-controller':
      return handleSaveUserController(req, res);
    case 'get-user-saved-data':
      return handleGetUserSavedData(req, res);
    case 'save-user-saved-data':
      return handleSaveUserSavedData(req, res);
    case 'get-user-custom-fonts-data':
      return handleGetUserCustomFonts(req, res);
    case 'save-user-custom-fonts-data':
      return handleSaveUserCustomFonts(req, res);
    case 'update-page-data':
      return handleUpdatePageData(req, res);
    case 'get-wp-menus':
    case 'get-wp-post-types':
    case 'get-categories':
    case 'get-wp-comment-types':
    case 'get-authors':
    case 'get-roles':
    case 'get-users':
    case 'get-all-terms-by-post-type':
    case 'get_dynamic_content_fields':
    case 'get_visibility_condition_fields':
    case 'get-all-staged-versions':
      return res.json([]);
    case 'editor-access-level':
      return res.json('full');
    case 'get-page-settings-data': {
      const pageId = req.query.post_id || req.body.post_id || req.query.id || req.body.id || req.query.pageId || req.body.pageId;
      try {
        let targetPage;
        if (!pageId || pageId === 'default' || pageId === 'undefined') {
          targetPage = await Page.findOne();
        } else {
          targetPage = await Page.findById(pageId);
        }
        return res.json({
          page_name: targetPage ? targetPage.title : 'Home',
          page_url: targetPage ? targetPage.slug : 'home',
          og_image: '',
          page_desc: '',
          post_status: 'publish',
          seo_settings: targetPage ? targetPage.seoSettings || {} : {},
          custom_code: targetPage ? targetPage.customCode || { header: '', footer: '', css: '', js: '' } : { header: '', footer: '', css: '', js: '' },
          featured_image: '',
          seo_post_data: { post_id: targetPage ? targetPage._id : pageId, post_title: targetPage ? targetPage.title : 'Home', featured_image: { url: '' } }
        });
      } catch (err) {
        return res.status(500).json({ error: err.message });
      }
    }
    case 'save-page-settings-data': {
      const pageId = req.query.post_id || req.body.post_id || req.query.id || req.body.id || req.query.pageId || req.body.pageId;
      let settings = req.body.settings || req.body;
      if (typeof settings === 'string') {
        settings = JSON.parse(settings);
      }
      try {
        let seoSettings = settings.seo_settings || {};
        if (typeof seoSettings === 'string') {
          seoSettings = JSON.parse(seoSettings);
        }
        let customCode = settings.custom_code || {};
        if (typeof customCode === 'string') {
          customCode = JSON.parse(customCode);
        }

        const updatedPage = await Page.findByIdAndUpdate(pageId, {
          title: settings.page_name || undefined,
          slug: settings.page_url || undefined,
          seoSettings: seoSettings,
          customCode: customCode
        }, { new: true });

        const origin = `${req.protocol}://${req.get('host')}`;
        return res.json({
          page_name: updatedPage.title,
          page_url: updatedPage.slug,
          page_desc: '',
          post_status: 'publish',
          post_url: `/preview/${updatedPage._id}`,
          page_full_url: `${origin}/preview/${updatedPage._id}`,
          home_url: `${origin}/`,
          origin: origin,
          site_url: `${origin}/`
        });
      } catch (err) {
        return res.status(500).json({ error: err.message });
      }
    }
    case 'get-custom-code': {
      const pageId = req.query.post_id || req.body.post_id || req.query.id || req.body.id || req.query.pageId || req.body.pageId;
      try {
        let targetPage;
        if (!pageId || pageId === 'default' || pageId === 'undefined') {
          targetPage = await Page.findOne();
        } else {
          targetPage = await Page.findById(pageId);
        }
        return res.json(targetPage ? targetPage.customCode || { header: '', footer: '', css: '', js: '' } : { header: '', footer: '', css: '', js: '' });
      } catch (err) {
        return res.status(500).json({ error: err.message });
      }
    }
    case 'save-custom-code-data': {
      const pageId = req.query.post_id || req.body.post_id || req.query.id || req.body.id || req.query.pageId || req.body.pageId;
      let customCode = req.body.custom_code || req.body;
      if (typeof customCode === 'string') {
        customCode = JSON.parse(customCode);
      }
      try {
        await Page.findByIdAndUpdate(pageId, {
          customCode: customCode
        });
        return res.json(true);
      } catch (err) {
        return res.status(500).json({ error: err.message });
      }
    }
    case 'get-walkthrough-shown-state':
      return res.json(true);
    case 'get-installed-app-list':
      return res.json([]);
    default:
      // Return empty successes for general stub requests
      return res.json({ success: true, message: `Stub handled for ${endpoint}` });
  }
}

// 12. Get Projects List
async function handleGetProjectsList(req, res) {
  try {
    const projects = await Project.find();
    res.json(projects);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

// 13. Add New Project
async function handleAddNewProject(req, res) {
  const { name, description } = req.body;
  try {
    const newProject = await Project.create({
      name: name || 'Untitled Website',
      description: description || 'A standalone visual builder website',
      globalStyles: {},
      customFonts: []
    });

    // Seed a default Home Page for the new project
    await Page.create({
      projectId: newProject._id,
      title: 'Home Page',
      slug: 'home',
      blocks: [],
      styles: {}
    });

    res.json(newProject);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

// 14. Delete Project
async function handleDeleteProject(req, res) {
  const id = req.body.id || req.query.id;
  try {
    // Delete the project
    await Project.findByIdAndDelete(id);

    // Delete all pages belonging to this project
    const pages = await Page.find({ projectId: id });
    for (let page of pages) {
      await Page.findByIdAndDelete(page._id);
    }

    res.json({ success: true, status: 'Project and all pages deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

// 15. Update Project (e.g. Rename)
async function handleUpdateProject(req, res) {
  const id = req.body.id || req.query.id;
  const { name, description, globalStyles, customFonts } = req.body;
  try {
    const updated = await Project.findByIdAndUpdate(id, {
      name,
      description,
      globalStyles,
      customFonts
    });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

// ----------------------------------------------------
// Routes Mapping Table
// ----------------------------------------------------

// Clean REST Endpoints
router.get('/common/get-common-data', handleGetCommonData);
router.get('/page/get-page-data', handleGetPageData);
router.post('/page/save-page-data', handleSavePageData);
router.get('/page/get-pages-list', handleGetPagesList);
router.post('/page/add-new-page', handleAddNewPage);
router.post('/page/delete-page', handleDeletePage);
router.get('/symbol/get-symbol-list', handleGetSymbolsList);
router.post('/symbol/save-user-saved-symbol-data', handleSaveSymbol);
router.post('/symbol/update-user-saved-symbol-data', handleUpdateSymbol);
router.post('/symbol/delete-user-saved-symbol-data', handleDeleteSymbol);
router.post('/media/upload-media', upload.single('file'), handleUploadMedia);

// Project CRUD REST Endpoints
router.get('/project/get-projects-list', handleGetProjectsList);
router.post('/project/add-new-project', handleAddNewProject);
router.post('/project/delete-project', handleDeleteProject);
router.post('/project/update-project', handleUpdateProject);

// WordPress REST Comments Endpoints & Catch-All
router.get('/kirki/v1/kirki-comments/all', (req, res) => {
  res.json({
    total: 0,
    per_page: 20,
    current_page: 1,
    data: []
  });
});
router.get('/kirki/v1/kirki-comments/all-users', (req, res) => {
  res.json([]);
});
router.all('/kirki/v1/*', (req, res) => {
  console.log(`[WP REST Intercept Catch-All] Method: ${req.method}, URL: ${req.url}`);
  res.json({ success: true, message: 'Stub handled', data: [] });
});

// WordPress Emulation Endpoints
router.get('/admin-ajax.php', handleWpAjax);
router.post('/admin-ajax.php', upload.single('file'), handleWpAjax);

// Get Seeding endpoint to easily obtain Default Project / Page ID
router.get('/setup-info', async (req, res) => {
  try {
    const info = await getOrCreateDefaultProjectAndPage();
    res.json(info);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
