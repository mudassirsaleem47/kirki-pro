import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { FileCode, Globe, Folder, Archive, Search, MoreVertical, Plus, Trash2, Edit2, Check, FolderSymlink, AlertCircle } from 'lucide-react';
import { Sidebar } from './Sidebar';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator
} from '../ui/dropdown-menu.jsx';

const API_BASE = 'http://localhost:5001/api';

export default function Dashboard() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Search & Navigation filtering
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTab, setSelectedTab] = useState('all');
  const [activeDropdownProject, setActiveDropdownProject] = useState(null);

  // Folder and metadata bindings (using LocalStorage to avoid database migration overhead)
  const [folders, setFolders] = useState(() => {
    const saved = localStorage.getItem('kirki_folders');
    return saved ? JSON.parse(saved) : ['Personal', 'Client Works', 'Landing Pages'];
  });
  const [projectFolders, setProjectFolders] = useState(() => {
    const saved = localStorage.getItem('kirki_project_folders');
    return saved ? JSON.parse(saved) : {};
  });
  const [archivedProjectIds, setArchivedProjectIds] = useState(() => {
    const saved = localStorage.getItem('kirki_archived_project_ids');
    return saved ? JSON.parse(saved) : [];
  });

  // Action Modals State
  const [projectToDelete, setProjectToDelete] = useState(null);
  const [alertMessage, setAlertMessage] = useState(null);
  const [resolvingProjectId, setResolvingProjectId] = useState(null);
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [newProjectFolder, setNewProjectFolder] = useState('');

  const [isRenameProjectOpen, setIsRenameProjectOpen] = useState(false);
  const [projectToRename, setProjectToRename] = useState(null);
  const [renameProjectValue, setRenameProjectValue] = useState('');
  const [renameProjectDesc, setRenameProjectDesc] = useState('');

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE}/project/get-projects-list`);
      setProjects(response.data || []);
      setError(null);
    } catch (err) {
      console.error('Failed to load projects:', err);
      setError('Could not connect to backend server. Make sure the Node.js server is running on port 5001.');
    } finally {
      setLoading(false);
    }
  };

  // Folder controls passed to Sidebar
  const handleCreateFolder = (name) => {
    if (folders.includes(name)) return setAlertMessage('Folder name already exists!');
    const updated = [...folders, name];
    setFolders(updated);
    localStorage.setItem('kirki_folders', JSON.stringify(updated));
  };

  const handleDeleteFolder = (name) => {
    const updatedFolders = folders.filter(f => f !== name);
    setFolders(updatedFolders);
    localStorage.setItem('kirki_folders', JSON.stringify(updatedFolders));

    // Clear matches
    const updatedMapping = { ...projectFolders };
    Object.keys(updatedMapping).forEach(id => {
      if (updatedMapping[id] === name) delete updatedMapping[id];
    });
    setProjectFolders(updatedMapping);
    localStorage.setItem('kirki_project_folders', JSON.stringify(updatedMapping));

    if (selectedTab === `folder-${name}`) setSelectedTab('all');
  };

  const handleRenameFolder = (oldName, newName) => {
    if (folders.includes(newName)) return setAlertMessage('Folder already exists!');
    const updatedFolders = folders.map(f => f === oldName ? newName : f);
    setFolders(updatedFolders);
    localStorage.setItem('kirki_folders', JSON.stringify(updatedFolders));

    const updatedMapping = { ...projectFolders };
    Object.keys(updatedMapping).forEach(id => {
      if (updatedMapping[id] === oldName) updatedMapping[id] = newName;
    });
    setProjectFolders(updatedMapping);
    localStorage.setItem('kirki_project_folders', JSON.stringify(updatedMapping));

    if (selectedTab === `folder-${oldName}`) setSelectedTab(`folder-${newName}`);
  };

  const handleOpenCreateProject = (folderName = '') => {
    let folder = folderName;
    if (!folder && selectedTab.startsWith('folder-')) {
      folder = selectedTab.replace('folder-', '');
    }
    setNewProjectFolder(folder);
    setIsCreateProjectOpen(true);
  };

  // Project handlers
  const submitCreateProject = async () => {
    if (!newProjectName.trim()) return;
    try {
      const response = await axios.post(`${API_BASE}/project/add-new-project`, {
        name: newProjectName,
        description: newProjectDesc
      });
      const newProj = response.data;
      
      if (newProjectFolder) {
        const updated = { ...projectFolders, [newProj._id]: newProjectFolder };
        setProjectFolders(updated);
        localStorage.setItem('kirki_project_folders', JSON.stringify(updated));
      }

      setNewProjectName('');
      setNewProjectDesc('');
      setIsCreateProjectOpen(false);
      fetchProjects();
    } catch (err) {
      console.error('Failed to create project:', err);
      setAlertMessage('Failed to create project');
    }
  };

  const submitRenameProject = async () => {
    if (!projectToRename || !renameProjectValue.trim()) return;
    try {
      await axios.post(`${API_BASE}/project/update-project`, {
        id: projectToRename._id,
        name: renameProjectValue,
        description: renameProjectDesc
      });
      setProjectToRename(null);
      setIsRenameProjectOpen(false);
      fetchProjects();
    } catch (err) {
      console.error('Failed to rename project:', err);
      setAlertMessage('Failed to rename project');
    }
  };

  const confirmDeleteProject = async () => {
    if (!projectToDelete) return;
    const id = projectToDelete._id;
    try {
      await axios.post(`${API_BASE}/project/delete-project`, { id });
      
      // Clean mapping
      const updatedMapping = { ...projectFolders };
      delete updatedMapping[id];
      setProjectFolders(updatedMapping);
      localStorage.setItem('kirki_project_folders', JSON.stringify(updatedMapping));

      const updatedArchived = archivedProjectIds.filter(item => item !== id);
      setArchivedProjectIds(updatedArchived);
      localStorage.setItem('kirki_archived_project_ids', JSON.stringify(updatedArchived));

      setProjectToDelete(null);
      fetchProjects();
    } catch (err) {
      console.error('Failed to delete project:', err);
      setAlertMessage('Failed to delete project');
    }
  };

  const handleManageSite = async (projectId) => {
    setResolvingProjectId(projectId);
    try {
      const response = await axios.get(`${API_BASE}/page/get-pages-list?projectId=${projectId}`);
      const pages = response.data || [];
      const homePage = pages.find(p => p.slug === 'home' || p.isFrontPage) || pages[0];
      if (homePage) {
        window.location.href = `/editor/${homePage.id}`;
      } else {
        navigate(`/project/${projectId}`);
      }
    } catch (err) {
      console.error('Failed to resolve project home page:', err);
      navigate(`/project/${projectId}`);
    } finally {
      setResolvingProjectId(null);
    }
  };

  const handleToggleArchive = (id) => {
    let updated;
    if (archivedProjectIds.includes(id)) {
      updated = archivedProjectIds.filter(item => item !== id);
    } else {
      updated = [...archivedProjectIds, id];
    }
    setArchivedProjectIds(updated);
    localStorage.setItem('kirki_archived_project_ids', JSON.stringify(updated));
  };

  const handleMoveToFolder = (id, folderName) => {
    const updated = { ...projectFolders };
    if (folderName) {
      updated[id] = folderName;
    } else {
      delete updated[id];
    }
    setProjectFolders(updated);
    localStorage.setItem('kirki_project_folders', JSON.stringify(updated));
    setActiveDropdownProject(null);
  };

  // Filter logic
  const filteredProjects = projects.filter(proj => {
    if (searchQuery.trim() !== '') {
      const queryMatch = proj.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         (proj.description && proj.description.toLowerCase().includes(searchQuery.toLowerCase()));
      if (!queryMatch) return false;
    }

    const isArchived = archivedProjectIds.includes(proj._id);
    if (selectedTab === 'archive') {
      return isArchived;
    } else {
      if (isArchived) return false;
      if (selectedTab.startsWith('folder-')) {
        const folderName = selectedTab.replace('folder-', '');
        return projectFolders[proj._id] === folderName;
      }
      return true;
    }
  });

  return (
    <div className="flex h-screen w-full text-text-primary bg-main overflow-hidden">
      {/* Sidebar Component */}
      <Sidebar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedTab={selectedTab}
        setSelectedTab={setSelectedTab}
        folders={folders}
        handleCreateFolder={handleCreateFolder}
        handleDeleteFolder={handleDeleteFolder}
        handleRenameFolder={handleRenameFolder}
        handleOpenCreateProject={handleOpenCreateProject}
      />

      {/* Main Panel */}
      <div className="flex-1 flex flex-col overflow-hidden p-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8 shrink-0">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">
              {selectedTab === 'all' && 'All Websites'}
              {selectedTab === 'archive' && 'Archived Websites'}
              {selectedTab.startsWith('folder-') && selectedTab.replace('folder-', '')}
            </h1>
            <p className="text-xs text-text-secondary mt-1">Manage and build offline website projects.</p>
          </div>
          <button
            onClick={() => handleOpenCreateProject()}
            className="px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-md"
          >
            <Plus className="w-4 h-4" />
            New Website
          </button>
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

        {/* Project Grid */}
        <div className="flex-1 overflow-y-auto no-scrollbar">
          {loading ? (
            <div className="w-full h-64 flex flex-col items-center justify-center gap-2">
              <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-text-secondary">Loading website projects...</p>
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="h-96 border-2 border-dashed border-border/60 rounded-2xl flex flex-col items-center justify-center gap-4 text-center p-8 bg-surface/30">
              <Globe className="w-12 h-12 text-text-secondary/40" />
              <div>
                <h3 className="font-bold text-sm text-text-primary">No Websites Found</h3>
                <p className="text-xs text-text-secondary mt-1">
                  {searchQuery ? 'Adjust your search parameters' : 'Get started by creating your first website project.'}
                </p>
              </div>
              {!searchQuery && (
                <button
                  onClick={() => handleOpenCreateProject()}
                  className="px-4 py-2 bg-surface border border-border/80 text-text-primary rounded-xl text-xs hover:bg-surface-hover cursor-pointer"
                >
                  Create Project
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 pb-12">
              {filteredProjects.map((proj) => {
                const isMenuOpen = activeDropdownProject === proj._id;
                const isArchived = archivedProjectIds.includes(proj._id);
                return (
                  <div 
                    key={proj._id} 
                    className="bg-surface border border-border/80 rounded-2xl hover:border-primary/50 transition-all flex flex-col h-64 group relative shadow-xs"
                  >
                    {/* Visual Card Frame */}
                    <div className="h-32 bg-main border-b border-border/40 flex items-center justify-center relative select-none rounded-t-2xl overflow-hidden">
                      
                      {/* Folder Tag */}
                      {projectFolders[proj._id] && (
                        <span className="absolute top-3 left-3 px-2 py-0.5 rounded-md bg-surface border border-border text-[9px] font-bold text-text-secondary flex items-center gap-1">
                          <Folder className="w-2.5 h-2.5" />
                          {projectFolders[proj._id]}
                        </span>
                      )}

                      <div className="absolute top-3 right-3 z-10" onClick={(e) => e.stopPropagation()}>
                        <DropdownMenu open={isMenuOpen} onOpenChange={(open) => setActiveDropdownProject(open ? proj._id : null)}>
                          <DropdownMenuTrigger asChild>
                            <button
                              type="button"
                              className="w-7 h-7 rounded-lg hover:bg-surface-hover flex items-center justify-center text-text-secondary cursor-pointer"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="min-w-[160px]">
                            <DropdownMenuItem onClick={() => {
                              setProjectToRename(proj);
                              setRenameProjectValue(proj.name);
                              setRenameProjectDesc(proj.description || '');
                              setIsRenameProjectOpen(true);
                            }}>
                              <Edit2 className="w-3.5 h-3.5 mr-1" />
                              Edit Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleToggleArchive(proj._id)}>
                              <Archive className="w-3.5 h-3.5 mr-1" />
                              {isArchived ? 'Unarchive' : 'Archive'}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => handleMoveToFolder(proj._id, '')}>
                              <span className="flex items-center justify-between w-full">
                                <span>None (General)</span>
                                {!projectFolders[proj._id] && <Check className="w-3.5 h-3.5 text-primary ml-auto" />}
                              </span>
                            </DropdownMenuItem>
                            {folders.map(f => (
                              <DropdownMenuItem key={f} onClick={() => handleMoveToFolder(proj._id, f)}>
                                <span className="flex items-center justify-between w-full">
                                  <span className="truncate">{f}</span>
                                  {projectFolders[proj._id] === f && <Check className="w-3.5 h-3.5 text-primary ml-auto" />}
                                </span>
                              </DropdownMenuItem>
                            ))}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="danger" onClick={() => setProjectToDelete(proj)}>
                              <Trash2 className="w-3.5 h-3.5 mr-1" />
                              Delete Website
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>

                    {/* Info */}
                    <div className="p-4 flex flex-col justify-between flex-1">
                      <div>
                        <h3 className="font-bold text-xs text-text-primary truncate">{proj.name}</h3>
                        <p className="text-[10px] text-text-secondary mt-1 line-clamp-2 h-7">{proj.description}</p>
                      </div>

                      <div className="flex justify-between items-center mt-2 pt-2 border-t border-border/20">
                        <span className="text-[9px] text-text-secondary/60">
                          Created {new Date(proj.createdAt).toLocaleDateString()}
                        </span>
                        <button 
                          onClick={() => handleManageSite(proj._id)}
                          disabled={resolvingProjectId !== null}
                          className="px-2.5 py-1 text-[10px] bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-white rounded-lg cursor-pointer disabled:cursor-not-allowed transition-colors font-semibold"
                        >
                          {resolvingProjectId === proj._id ? 'Loading...' : 'Manage Site'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modal: Create Website Project */}
      {isCreateProjectOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-surface border border-border rounded-2xl w-full max-w-md overflow-hidden shadow-premium">
            <div className="p-4 border-b border-border flex justify-between items-center bg-main/45">
              <h3 className="font-bold text-sm text-text-primary">Create Website Project</h3>
              <button 
                className="text-text-secondary hover:text-text-primary text-lg cursor-pointer"
                onClick={() => setIsCreateProjectOpen(false)}
              >
                &times;
              </button>
            </div>
            <div className="p-4 flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-text-secondary uppercase">Website Name</label>
                <input
                  type="text"
                  placeholder="e.g. My Online Store"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  autoFocus
                  className="w-full px-3 py-2 bg-main border border-border rounded-lg text-xs text-text-primary focus:outline-none focus:border-primary"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-text-secondary uppercase">Description</label>
                <textarea
                  placeholder="e.g. Landing page for my startup business..."
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 bg-main border border-border rounded-lg text-xs text-text-primary focus:outline-none focus:border-primary resize-none"
                />
              </div>
            </div>
            <div className="p-4 border-t border-border flex justify-end gap-2 bg-main/20">
              <button 
                onClick={() => setIsCreateProjectOpen(false)}
                className="px-3 py-1.5 text-xs text-text-secondary hover:text-text-primary cursor-pointer"
              >
                Cancel
              </button>
              <button 
                onClick={submitCreateProject}
                className="px-4 py-1.5 text-xs bg-primary hover:bg-primary-hover text-white rounded-lg cursor-pointer font-semibold"
              >
                Create Website
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Edit Project Details */}
      {isRenameProjectOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-surface border border-border rounded-2xl w-full max-w-md overflow-hidden shadow-premium">
            <div className="p-4 border-b border-border flex justify-between items-center bg-main/45">
              <h3 className="font-bold text-sm text-text-primary">Edit Website Details</h3>
              <button 
                className="text-text-secondary hover:text-text-primary text-lg cursor-pointer"
                onClick={() => setIsRenameProjectOpen(false)}
              >
                &times;
              </button>
            </div>
            <div className="p-4 flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-text-secondary uppercase">Website Name</label>
                <input
                  type="text"
                  value={renameProjectValue}
                  onChange={(e) => setRenameProjectValue(e.target.value)}
                  autoFocus
                  className="w-full px-3 py-2 bg-main border border-border rounded-lg text-xs text-text-primary focus:outline-none focus:border-primary"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-text-secondary uppercase">Description</label>
                <textarea
                  value={renameProjectDesc}
                  onChange={(e) => setRenameProjectDesc(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 bg-main border border-border rounded-lg text-xs text-text-primary focus:outline-none focus:border-primary resize-none"
                />
              </div>
            </div>
            <div className="p-4 border-t border-border flex justify-end gap-2 bg-main/20">
              <button 
                onClick={() => setIsRenameProjectOpen(false)}
                className="px-3 py-1.5 text-xs text-text-secondary hover:text-text-primary cursor-pointer"
              >
                Cancel
              </button>
              <button 
                onClick={submitRenameProject}
                className="px-4 py-1.5 text-xs bg-primary hover:bg-primary-hover text-white rounded-lg cursor-pointer font-semibold"
              >
                Save Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Confirm Delete Website */}
      {projectToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-[#1c1c1e] border border-zinc-800/80 rounded-2xl w-full max-w-sm shadow-2xl p-5 relative select-none">
            {/* Header */}
            <div className="flex justify-between items-center pb-3 border-b border-zinc-800/80">
              <h3 className="font-bold text-sm text-[#f87171]">Website Delete</h3>
              <button 
                className="text-zinc-400 hover:text-zinc-200 text-lg cursor-pointer transition-colors"
                onClick={() => setProjectToDelete(null)}
              >
                &times;
              </button>
            </div>
            
            {/* Body */}
            <div className="py-6">
              <p className="text-xs text-zinc-300">Are you sure you want to delete this website?</p>
            </div>
            
            {/* Footer Buttons */}
            <div className="flex gap-3">
              <button 
                onClick={() => setProjectToDelete(null)}
                className="flex-1 py-2 bg-[#2d2d30] hover:bg-[#38383c] text-xs font-semibold text-zinc-300 rounded-lg cursor-pointer transition-colors text-center"
              >
                Cancel
              </button>
              <button 
                onClick={confirmDeleteProject}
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
                onClick={() => setAlertMessage(null)}
              >
                &times;
              </button>
            </div>
            <div className="p-4">
              <p className="text-xs text-text-primary font-medium">{alertMessage}</p>
            </div>
            <div className="p-4 border-t border-border flex justify-end bg-main/10">
              <button 
                onClick={() => setAlertMessage(null)}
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
