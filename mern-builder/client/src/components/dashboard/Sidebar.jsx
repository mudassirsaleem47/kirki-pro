import React, { useState } from 'react';
import { Plus, Search, Folder, Archive, LayoutGrid, MoreVertical, FolderPlus, Edit, Trash, AlertCircle } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator
} from '../ui/dropdown-menu.jsx';

export const Sidebar = ({
  searchQuery,
  setSearchQuery,
  selectedTab,
  setSelectedTab,
  folders,
  handleCreateFolder,
  handleDeleteFolder,
  handleRenameFolder,
  handleOpenCreateProject
}) => {
  const [activeDropdownFolder, setActiveDropdownFolder] = useState(null);
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false);
  const [isRenameFolderOpen, setIsRenameFolderOpen] = useState(false);
  const [folderToDelete, setFolderToDelete] = useState(null);
  const [newFolderName, setNewFolderName] = useState('');
  const [folderToRename, setFolderToRename] = useState('');
  const [renameFolderValue, setRenameFolderValue] = useState('');

  const submitCreateFolder = () => {
    const name = newFolderName.trim();
    if (!name) return;
    handleCreateFolder(name);
    setNewFolderName('');
    setIsCreateFolderOpen(false);
  };

  const submitRenameFolder = () => {
    const name = renameFolderValue.trim();
    if (!name) return;
    handleRenameFolder(folderToRename, name);
    setIsRenameFolderOpen(false);
  };

  return (
    <div className="w-64 border-r border-border flex flex-col p-4 gap-6 select-none shrink-0 bg-surface text-text-primary h-full">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary/60" />
        <input
          type="text"
          placeholder="Search projects..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-9 pr-3 py-2 bg-main border border-border/60 rounded-xl text-xs text-text-primary placeholder-text-secondary/50 focus:outline-none focus:border-primary transition-colors"
        />
      </div>

      <div className="h-px bg-border/40" />

      {/* Projects Navigation */}
      <div className="flex flex-col gap-1.5 flex-1 overflow-y-auto no-scrollbar">
        <h2 className="text-[10px] font-bold text-text-secondary uppercase px-2.5 mb-1 tracking-wider">Websites</h2>
        
        <div
          onClick={() => setSelectedTab('all')}
          className={`flex items-center gap-3 w-full px-2.5 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
            selectedTab === 'all'
              ? 'bg-surface-hover text-text-primary'
              : 'text-text-secondary hover:bg-surface-hover/55 hover:text-text-primary'
          }`}
        >
          <LayoutGrid className="w-4 h-4 text-text-secondary/60" />
          All Websites
        </div>

        <div
          onClick={() => setSelectedTab('archive')}
          className={`flex items-center gap-3 w-full px-2.5 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
            selectedTab === 'archive'
              ? 'bg-surface-hover text-text-primary'
              : 'text-text-secondary hover:bg-surface-hover/55 hover:text-text-primary'
          }`}
        >
          <Archive className="w-4 h-4 text-text-secondary/60" />
          Archive
        </div>

        <div className="h-px bg-border/20 my-2" />

        <div className="flex items-center justify-between px-2.5 mb-1.5">
          <h2 className="text-[10px] font-bold text-text-secondary uppercase tracking-wider">Folders</h2>
          <button 
            onClick={() => setIsCreateFolderOpen(true)}
            className="text-text-secondary hover:text-primary transition-colors cursor-pointer"
            title="Create Folder"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Folders List */}
        {folders.map((folder) => {
          const isMenuOpen = activeDropdownFolder === folder;
          const isSelected = selectedTab === `folder-${folder}`;
          return (
            <div
              key={folder}
              onClick={() => setSelectedTab(`folder-${folder}`)}
              className={`flex items-center justify-between group w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all relative ${
                isSelected
                  ? 'bg-surface-hover text-text-primary'
                  : isMenuOpen
                    ? 'bg-surface-hover text-text-primary'
                    : 'text-text-secondary hover:bg-surface-hover/50 hover:text-text-primary'
              }`}
            >
              <div className="flex items-center gap-3 truncate max-w-[80%]">
                <Folder className="w-4 h-4 shrink-0 text-text-secondary/60 group-hover:text-primary transition-colors" />
                <span className="truncate">{folder}</span>
              </div>
              
              <div onClick={(e) => e.stopPropagation()}>
                <DropdownMenu open={isMenuOpen} onOpenChange={(open) => setActiveDropdownFolder(open ? folder : null)}>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className={`w-5 h-5 rounded-md flex items-center justify-center hover:bg-surface-hover/80 hover:text-text-primary text-text-secondary/60 transition-all cursor-pointer ${
                        isMenuOpen ? 'opacity-100 bg-surface-hover/80 text-text-primary' : 'opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      <MoreVertical className="w-3.5 h-3.5" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="min-w-[120px]">
                    <DropdownMenuItem onClick={() => handleOpenCreateProject(folder)}>
                      <Plus className="w-3.5 h-3.5 mr-1" />
                      New Project
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => {
                      setFolderToRename(folder);
                      setRenameFolderValue(folder);
                      setIsRenameProjectOpen ? setIsRenameProjectOpen(true) : setIsRenameFolderOpen(true);
                    }}>
                      <Edit className="w-3.5 h-3.5 mr-1" />
                      Rename
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="danger" onClick={() => {
                      setFolderToDelete(folder);
                    }}>
                      <Trash className="w-3.5 h-3.5 mr-1" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          );
        })}

        {/* Add Folder Button/Placeholder */}
        {folders.length === 0 && (
          <div className="text-[10px] text-text-secondary/50 px-2.5 italic">
            No folders created yet
          </div>
        )}
      </div>

      {/* Modal: Create Folder */}
      {isCreateFolderOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-surface border border-border rounded-xl w-full max-w-sm overflow-hidden shadow-premium">
            <div className="p-4 border-b border-border flex justify-between items-center">
              <h3 className="font-bold text-sm text-text-primary">Create Folder</h3>
              <button 
                className="text-text-secondary hover:text-text-primary text-lg cursor-pointer"
                onClick={() => setIsCreateFolderOpen(false)}
              >
                &times;
              </button>
            </div>
            <div className="p-4 flex flex-col gap-3">
              <p className="text-xs text-text-secondary">Enter folder name to organize your websites:</p>
              <input
                type="text"
                placeholder="e.g. Personal, E-commerce"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                autoFocus
                onKeyDown={(e) => e.key === 'Enter' && submitCreateFolder()}
                className="w-full px-3 py-2 bg-main border border-border/80 rounded-lg text-xs text-text-primary focus:outline-none focus:border-primary"
              />
            </div>
            <div className="p-4 border-t border-border flex justify-end gap-2">
              <button 
                onClick={() => setIsCreateFolderOpen(false)}
                className="px-3 py-1.5 text-xs text-text-secondary hover:text-text-primary cursor-pointer"
              >
                Cancel
              </button>
              <button 
                onClick={submitCreateFolder}
                className="px-4 py-1.5 text-xs bg-primary hover:bg-primary-hover text-white rounded-lg cursor-pointer"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Rename Folder */}
      {isRenameFolderOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-surface border border-border rounded-xl w-full max-w-sm overflow-hidden shadow-premium">
            <div className="p-4 border-b border-border flex justify-between items-center">
              <h3 className="font-bold text-sm text-text-primary">Rename Folder</h3>
              <button 
                className="text-text-secondary hover:text-text-primary text-lg cursor-pointer"
                onClick={() => setIsRenameFolderOpen(false)}
              >
                &times;
              </button>
            </div>
            <div className="p-4 flex flex-col gap-3">
              <p className="text-xs text-text-secondary">Enter a new name for the folder "{folderToRename}":</p>
              <input
                type="text"
                placeholder="Folder name"
                value={renameFolderValue}
                onChange={(e) => setRenameFolderValue(e.target.value)}
                autoFocus
                onKeyDown={(e) => e.key === 'Enter' && submitRenameFolder()}
                className="w-full px-3 py-2 bg-main border border-border/80 rounded-lg text-xs text-text-primary focus:outline-none focus:border-primary"
              />
            </div>
            <div className="p-4 border-t border-border flex justify-end gap-2">
              <button 
                onClick={() => setIsRenameFolderOpen(false)}
                className="px-3 py-1.5 text-xs text-text-secondary hover:text-text-primary cursor-pointer"
              >
                Cancel
              </button>
              <button 
                onClick={submitRenameFolder}
                className="px-4 py-1.5 text-xs bg-primary hover:bg-primary-hover text-white rounded-lg cursor-pointer"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Confirm Delete Folder */}
      {folderToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-[#1c1c1e] border border-zinc-800/80 rounded-2xl w-full max-w-sm shadow-2xl p-5 relative select-none">
            {/* Header */}
            <div className="flex justify-between items-center pb-3 border-b border-zinc-800/80">
              <h3 className="font-bold text-sm text-[#f87171]">Folder Delete</h3>
              <button 
                className="text-zinc-400 hover:text-zinc-200 text-lg cursor-pointer transition-colors"
                onClick={() => setFolderToDelete(null)}
              >
                &times;
              </button>
            </div>
            
            {/* Body */}
            <div className="py-6">
              <p className="text-xs text-zinc-300">Are you sure you want to delete this folder?</p>
            </div>
            
            {/* Footer Buttons */}
            <div className="flex gap-3">
              <button 
                onClick={() => setFolderToDelete(null)}
                className="flex-1 py-2 bg-[#2d2d30] hover:bg-[#38383c] text-xs font-semibold text-zinc-300 rounded-lg cursor-pointer transition-colors text-center"
              >
                Cancel
              </button>
              <button 
                onClick={() => {
                  handleDeleteFolder(folderToDelete);
                  setFolderToDelete(null);
                }}
                className="flex-1 py-2 bg-[#2d2d30] hover:bg-[#38383c] text-xs font-semibold text-[#f87171] rounded-lg cursor-pointer transition-colors text-center"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
