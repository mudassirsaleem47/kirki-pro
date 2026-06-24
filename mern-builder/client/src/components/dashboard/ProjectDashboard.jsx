import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Globe, ArrowLeft, Plus, Edit, Eye, Trash2, Layout, AlertCircle } from 'lucide-react';

const API_BASE = 'http://localhost:5001/api';

export default function ProjectDashboard() {
  const { projectId } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modal actions state
  const [pageToDelete, setPageToDelete] = useState(null);
  const [alertMessage, setAlertMessage] = useState(null);
  const [isCreatePageOpen, setIsCreatePageOpen] = useState(false);
  const [newPageTitle, setNewPageTitle] = useState('');

  useEffect(() => {
    fetchProjectAndPages();
  }, [projectId]);

  const fetchProjectAndPages = async () => {
    setLoading(true);
    try {
      // 1. Fetch current project details (we can filter from projects list or find specifically)
      const projResponse = await axios.get(`${API_BASE}/project/get-projects-list`);
      const currentProj = projResponse.data.find(p => p._id === projectId);
      
      if (!currentProj) {
        setAlertMessage('Website project not found');
        return;
      }
      setProject(currentProj);

      // 2. Fetch pages belonging to this project
      const pagesResponse = await axios.get(`${API_BASE}/page/get-pages-list?projectId=${projectId}`);
      setPages(pagesResponse.data || []);
      setError(null);
    } catch (err) {
      console.error('Failed to load project details:', err);
      setError('Could not connect to backend server. Make sure the Node.js server is running on port 5001.');
    } finally {
      setLoading(false);
    }
  };

  const handleCloseAlert = () => {
    setAlertMessage(null);
    if (!project) {
      navigate('/');
    }
  };

  const handleCreatePage = async () => {
    if (!newPageTitle.trim()) return;
    try {
      const response = await axios.post(`${API_BASE}/page/add-new-page`, {
        projectId,
        post_title: newPageTitle
      });
      
      setNewPageTitle('');
      setIsCreatePageOpen(false);
      fetchProjectAndPages();
    } catch (err) {
      console.error('Failed to create page:', err);
      setAlertMessage('Failed to create page');
    }
  };

  const confirmDeletePage = async () => {
    if (!pageToDelete) return;
    const id = pageToDelete.id;
    try {
      await axios.post(`${API_BASE}/page/delete-page`, { id });
      setPageToDelete(null);
      fetchProjectAndPages();
    } catch (err) {
      console.error('Failed to delete page:', err);
      setAlertMessage('Failed to delete page');
    }
  };

  return (
    <div className="min-h-screen bg-main text-text-primary flex flex-col p-8 md:p-12">
      {/* Top Breadcrumb Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-10 shrink-0">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/')}
            className="w-9 h-9 rounded-xl border border-border/80 hover:bg-surface-hover flex items-center justify-center text-text-secondary hover:text-text-primary transition-all cursor-pointer bg-surface/50 shadow-sm"
            title="Back to Projects"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-primary" />
              <span className="text-[10px] font-bold text-text-secondary uppercase tracking-wider">Website Workspace</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-text-primary mt-1">
              {project ? project.name : 'Loading Site...'}
            </h1>
          </div>
        </div>

        {project && (
          <button
            onClick={() => setIsCreatePageOpen(true)}
            className="px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-md"
          >
            <Plus className="w-4 h-4" />
            Add New Page
          </button>
        )}
      </div>

      {/* Error Alert */}
      {error && (
        <div className="bg-danger/10 border border-danger/30 rounded-xl p-4 flex items-start gap-3 mb-6 shrink-0">
          <AlertCircle className="w-5 h-5 text-danger shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-xs text-danger">Connection Error</h4>
            <p className="text-xs text-text-secondary mt-1">{error}</p>
          </div>
        </div>
      )}

      {/* Main Pages Dashboard Panel */}
      <div className="flex-1">
        {loading ? (
          <div className="w-full h-64 flex flex-col items-center justify-center gap-2">
            <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-xs text-text-secondary">Loading website pages...</p>
          </div>
        ) : pages.length === 0 ? (
          <div className="h-96 border-2 border-dashed border-border/60 rounded-2xl flex flex-col items-center justify-center gap-4 text-center p-8 bg-surface/30">
            <Layout className="w-12 h-12 text-text-secondary/40" />
            <div>
              <h3 className="font-bold text-sm text-text-primary">No Pages Created</h3>
              <p className="text-xs text-text-secondary mt-1">Create pages to build your website navigation layout.</p>
            </div>
            <button
              onClick={() => setIsCreatePageOpen(true)}
              className="px-4 py-2 bg-surface border border-border/80 text-text-primary rounded-xl text-xs hover:bg-surface-hover cursor-pointer"
            >
              Add Home Page
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {pages.map((page) => (
              <div 
                key={page.id} 
                className="bg-surface border border-border/80 rounded-2xl overflow-hidden hover:border-primary/50 transition-all flex flex-col h-60 relative shadow-xs group"
              >
                {/* Visual Preview Box */}
                <div className="h-32 bg-main border-b border-border/40 flex items-center justify-center relative select-none">
                  <div className="w-10 h-10 rounded-xl bg-surface border border-border flex items-center justify-center text-text-secondary group-hover:text-primary transition-all">
                    <Layout className="w-5 h-5" />
                  </div>
                  
                  {/* Homepage Badge */}
                  {page.isFrontPage && (
                    <span className="absolute top-3 left-3 px-2 py-0.5 rounded-md bg-success/10 border border-success/30 text-[9px] font-bold text-success flex items-center gap-1">
                      Home Page
                    </span>
                  )}

                  {/* Quick Delete */}
                  <button
                    onClick={() => setPageToDelete(page)}
                    className="absolute top-3 right-3 w-7 h-7 rounded-lg hover:bg-danger/10 hover:text-danger text-text-secondary flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    title="Delete Page"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Info and Navigation Actions */}
                <div className="p-4 flex flex-col justify-between flex-grow">
                  <div>
                    <h3 className="font-bold text-xs text-text-primary truncate">{page.title}</h3>
                    <p className="text-[10px] text-text-secondary mt-0.5 truncate">Slug: <span className="font-mono">/{page.slug}</span></p>
                  </div>

                  <div className="flex gap-2 mt-3">
                    <a
                      href={`/editor/${page.id}`}
                      className="flex-1 text-center py-1.5 text-[10px] font-semibold bg-primary hover:bg-primary-hover text-white rounded-lg cursor-pointer transition-colors flex items-center justify-center gap-1 shadow-xs"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      Edit Design
                    </a>
                    <a
                      href={`/preview/${page.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1.5 text-[10px] font-semibold bg-surface border border-border/80 text-text-secondary hover:text-text-primary hover:bg-surface-hover rounded-lg cursor-pointer transition-colors flex items-center justify-center"
                      title="Preview Live Page"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal: Create Page */}
      {isCreatePageOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-surface border border-border rounded-2xl w-full max-w-sm overflow-hidden shadow-premium">
            <div className="p-4 border-b border-border flex justify-between items-center bg-main/45">
              <h3 className="font-bold text-sm text-text-primary">Add Website Page</h3>
              <button 
                className="text-text-secondary hover:text-text-primary text-lg cursor-pointer"
                onClick={() => setIsCreatePageOpen(false)}
              >
                &times;
              </button>
            </div>
            <div className="p-4 flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-text-secondary uppercase">Page Title</label>
                <input
                  type="text"
                  placeholder="e.g. About Us, Contact"
                  value={newPageTitle}
                  onChange={(e) => setNewPageTitle(e.target.value)}
                  autoFocus
                  onKeyDown={(e) => e.key === 'Enter' && handleCreatePage()}
                  className="w-full px-3 py-2 bg-main border border-border rounded-lg text-xs text-text-primary focus:outline-none focus:border-primary"
                />
              </div>
            </div>
            <div className="p-4 border-t border-border flex justify-end gap-2 bg-main/20">
              <button 
                onClick={() => setIsCreatePageOpen(false)}
                className="px-3 py-1.5 text-xs text-text-secondary hover:text-text-primary cursor-pointer"
              >
                Cancel
              </button>
              <button 
                onClick={handleCreatePage}
                className="px-4 py-1.5 text-xs bg-primary hover:bg-primary-hover text-white rounded-lg cursor-pointer font-semibold"
              >
                Create Page
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Confirm Delete Page */}
      {pageToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-[#1c1c1e] border border-zinc-800/80 rounded-2xl w-full max-w-sm shadow-2xl p-5 relative select-none">
            {/* Header */}
            <div className="flex justify-between items-center pb-3 border-b border-zinc-800/80">
              <h3 className="font-bold text-sm text-[#f87171]">Page Delete</h3>
              <button 
                className="text-zinc-400 hover:text-zinc-200 text-lg cursor-pointer transition-colors"
                onClick={() => setPageToDelete(null)}
              >
                &times;
              </button>
            </div>
            
            {/* Body */}
            <div className="py-6">
              <p className="text-xs text-zinc-300">Are you sure you want to delete this page?</p>
            </div>
            
            {/* Footer Buttons */}
            <div className="flex gap-3">
              <button 
                onClick={() => setPageToDelete(null)}
                className="flex-1 py-2 bg-[#2d2d30] hover:bg-[#38383c] text-xs font-semibold text-zinc-300 rounded-lg cursor-pointer transition-colors text-center"
              >
                Cancel
              </button>
              <button 
                onClick={confirmDeletePage}
                className="flex-1 py-2 bg-[#2d2d30] hover:bg-[#38383c] text-xs font-semibold text-[#f87171] rounded-lg cursor-pointer transition-colors text-center"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Alert Modal */}
      {alertMessage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-surface border border-border rounded-2xl w-full max-w-sm overflow-hidden shadow-premium">
            <div className="p-4 border-b border-border flex justify-between items-center bg-danger/5">
              <h3 className="font-bold text-sm text-text-primary flex items-center gap-2">
                <AlertCircle className="w-4.5 h-4.5 text-danger" />
                Notification
              </h3>
              <button 
                className="text-text-secondary hover:text-text-primary text-lg cursor-pointer"
                onClick={handleCloseAlert}
              >
                &times;
              </button>
            </div>
            <div className="p-4">
              <p className="text-xs text-text-primary font-medium">{alertMessage}</p>
            </div>
            <div className="p-4 border-t border-border flex justify-end bg-main/10">
              <button 
                onClick={handleCloseAlert}
                className="px-4 py-1.5 text-xs bg-primary hover:bg-primary-hover text-white rounded-lg cursor-pointer font-semibold"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
