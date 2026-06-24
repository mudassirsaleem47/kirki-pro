import React, { createContext, useContext, useState, useRef, useEffect, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight } from 'lucide-react';

const DropdownMenuContext = createContext(null);

// Root Provider to manage active dropdown visibility
export const DropdownMenu = ({ children, open, onOpenChange, ...props }) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = open !== undefined ? open : internalOpen;
  const setIsOpen = (val) => {
    if (onOpenChange) {
      onOpenChange(val);
    } else {
      setInternalOpen(val);
    }
  };
  const triggerRef = useRef(null);
  const contentRef = useRef(null);

  // Auto-close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        triggerRef.current && !triggerRef.current.contains(event.target) &&
        contentRef.current && !contentRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  return (
    <DropdownMenuContext.Provider value={{ isOpen, setIsOpen, triggerRef, contentRef }}>
      <div className="relative inline-block text-left" {...props}>
        {children}
      </div>
    </DropdownMenuContext.Provider>
  );
};

export const DropdownMenuTrigger = ({ children, asChild = false, className = '', disabled = false, ...props }) => {
  const { isOpen, setIsOpen, triggerRef } = useContext(DropdownMenuContext);

  const handleClick = (e) => {
    if (disabled) return;
    e.preventDefault();
    setIsOpen(!isOpen);
  };

  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children, {
      ref: triggerRef,
      onClick: (e) => {
        if (!disabled) {
          handleClick(e);
        }
        if (children.props.onClick) children.props.onClick(e);
      },
      ...props
    });
  }

  return (
    <div
      ref={triggerRef}
      onClick={disabled ? undefined : handleClick}
      className={`inline-flex cursor-pointer ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

// Dropdown Content container aligned perfectly with the trigger using React Portals
export const DropdownMenuContent = ({ children, align = 'end', className = '', ...props }) => {
  const { isOpen, contentRef, triggerRef } = useContext(DropdownMenuContext);
  const [openUpwards, setOpenUpwards] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const [coordsCalculated, setCoordsCalculated] = useState(false);

  // Reset calculations when dropdown closes
  useEffect(() => {
    if (!isOpen) {
      setCoordsCalculated(false);
    }
  }, [isOpen]);

  useLayoutEffect(() => {
    if (isOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const spaceBelow = viewportHeight - rect.bottom;

      // If space below the trigger is less than 220px (height of our menu list)
      // and there is more space above, open upwards!
      const dropdownHeight = 220;
      const willOpenUpwards = spaceBelow < dropdownHeight && rect.top > spaceBelow;
      setOpenUpwards(willOpenUpwards);

      // Dynamic size calculation (with default fallbacks)
      const width = contentRef.current ? contentRef.current.offsetWidth : 140;
      const height = contentRef.current ? contentRef.current.offsetHeight : 180;

      let left = align === 'start' ? rect.left : rect.right - width;
      let top = willOpenUpwards ? rect.top - height - 6 : rect.bottom + 6;

      // Handle viewport boundary overflow
      const viewportWidth = window.innerWidth;
      if (left + width > viewportWidth) {
        left = viewportWidth - width - 8;
      }
      if (left < 8) {
        left = 8;
      }

      setCoords({ top, left });
      setCoordsCalculated(true);
    }
  }, [isOpen, triggerRef, align]);

  if (!isOpen) return null;

  const positionClasses = openUpwards
    ? (align === 'start' ? 'origin-bottom-left' : 'origin-bottom-right')
    : (align === 'start' ? 'origin-top-left' : 'origin-top-right');

  return createPortal(
    <div
      ref={contentRef}
      data-dropdown-menu=""
      style={{
        position: 'fixed',
        top: `${coords.top}px`,
        left: `${coords.left}px`,
        visibility: coordsCalculated ? 'visible' : 'hidden'
      }}
      className={`z-[99999] w-max min-w-[150px] bg-zinc-650 border border-zinc-800/80 rounded-xl p-1 shadow-xl shadow-black/50 flex flex-col gap-0.5 select-none transition duration-100 ease-out transform ${positionClasses} ${isOpen && coordsCalculated
        ? 'opacity-100 scale-100 pointer-events-auto'
        : 'opacity-0 scale-95 pointer-events-none'
        } ${className}`}
      {...props}
    >
      {children}
    </div>,
    document.body
  );
};

// Interactive item inside the dropdown content list
export const DropdownMenuItem = ({
  children,
  onClick,
  variant = 'default',
  shortcut,
  className = '',
  disabled = false,
  ...props
}) => {
  const { setIsOpen } = useContext(DropdownMenuContext);

  const baseClasses = 'w-full text-left px-2.5 py-1.5 text-[12px] font-semibold rounded-lg outline-none flex items-center justify-between select-none';

  const variants = {
    default: disabled
      ? 'text-zinc-500/50 opacity-40'
      : 'text-zinc-300 hover:bg-zinc-800/80 hover:text-zinc-100 focus:bg-zinc-800/80 focus:text-zinc-100 cursor-pointer',
    danger: disabled
      ? 'text-red-400/40 opacity-40'
      : 'text-red-400 hover:bg-red-500/10 hover:text-red-400 focus:bg-red-500/10 focus:text-red-400 cursor-pointer',
  };

  const variantClass = variants[variant] || variants.default;

  const handleItemClick = (e) => {
    if (disabled) return;
    if (onClick) onClick(e);
    setIsOpen(false);
  };

  return (
    <button
      type="button"
      disabled={disabled}
      className={`group ${baseClasses} ${variantClass} ${className}`}
      onClick={handleItemClick}
      {...props}
    >
      <span className="flex items-center gap-2">{children}</span>
      {shortcut && (
        <span className="ml-auto text-[9px] tracking-wider text-zinc-500 group-hover:text-zinc-200 group-focus:text-zinc-200 font-medium pl-4">
          {shortcut}
        </span>
      )}
    </button>
  );
};

// Subtle divider to group options cleanly
export const DropdownMenuSeparator = ({ className = '', ...props }) => {
  return <div className={`my-0.5 border-t border-zinc-800/60 ${className}`} {...props} />;
};

// Optional Item group wrapper
export const DropdownMenuGroup = ({ children, ...props }) => {
  return <div className="flex flex-col gap-0.5" {...props}>{children}</div>;
};

// Sub-context provider to manage nested Submenu states
const DropdownMenuSubContext = createContext(null);

export const DropdownMenuSub = ({ children, ...props }) => {
  const [isSubOpen, setIsSubOpen] = useState(false);
  const subTriggerRef = useRef(null);
  const subContentRef = useRef(null);
  const timeoutRef = useRef(null);

  const handleMouseEnter = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
  };

  const handleMouseLeave = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(() => {
      setIsSubOpen(false);
    }, 120); // 120ms elegant user safety delay
  };

  // Clean up timeouts on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  // Auto-close submenu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        subTriggerRef.current && !subTriggerRef.current.contains(event.target) &&
        subContentRef.current && !subContentRef.current.contains(event.target)
      ) {
        setIsSubOpen(false);
      }
    };
    if (isSubOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isSubOpen]);

  return (
    <DropdownMenuSubContext.Provider value={{ isSubOpen, setIsSubOpen, subTriggerRef, subContentRef, timeoutRef }}>
      <div
        className="relative w-full"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        {...props}
      >
        {children}
      </div>
    </DropdownMenuSubContext.Provider>
  );
};

export const DropdownMenuSubTrigger = ({ children, className = '', disabled = false, ...props }) => {
  const { isSubOpen, setIsSubOpen, subTriggerRef, timeoutRef } = useContext(DropdownMenuSubContext);

  const handleMouseEnter = () => {
    if (disabled) return;
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setIsSubOpen(true);
  };

  const handleClick = (e) => {
    e.preventDefault();
    if (disabled) return;
    setIsSubOpen(!isSubOpen);
  };

  return (
    <button
      ref={subTriggerRef}
      type="button"
      disabled={disabled}
      onMouseEnter={handleMouseEnter}
      onClick={handleClick}
      className={`w-full text-left px-2.5 py-1.5 text-[12px] font-semibold rounded-lg outline-none flex items-center justify-between select-none cursor-pointer ${isSubOpen
        ? 'bg-zinc-800/80 text-zinc-100'
        : 'text-zinc-300 hover:bg-zinc-800/80 hover:text-zinc-100 focus:bg-zinc-800/80 focus:text-zinc-100'
        } ${disabled ? 'opacity-40 text-zinc-500/50' : ''} ${className}`}
      {...props}
    >
      <span className="flex items-center gap-2">{children}</span>
      <ChevronRight size={12} className="opacity-50 text-zinc-400 ml-auto" />
    </button>
  );
};

export const DropdownMenuSubContent = ({ children, className = '', ...props }) => {
  const { isSubOpen, subContentRef, subTriggerRef } = useContext(DropdownMenuSubContext);
  const [openLeft, setOpenLeft] = useState(false);
  const [openUpwards, setOpenUpwards] = useState(false);

  useLayoutEffect(() => {
    if (isSubOpen && subTriggerRef.current) {
      const rect = subTriggerRef.current.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      // Check space right
      const spaceRight = viewportWidth - rect.right;
      if (spaceRight < 150) {
        setOpenLeft(true);
      } else {
        setOpenLeft(false);
      }

      // Check space below
      const spaceBelow = viewportHeight - rect.top;
      if (spaceBelow < 180) {
        setOpenUpwards(true);
      } else {
        setOpenUpwards(false);
      }
    }
  }, [isSubOpen, subTriggerRef]);

  if (!isSubOpen) return null;

  const xPlacement = openLeft ? 'right-full mr-1' : 'left-full ml-1';
  const yPlacement = openUpwards ? 'bottom-0' : 'top-0';
  const positionClasses = openUpwards
    ? (openLeft ? 'origin-bottom-right' : 'origin-bottom-left')
    : (openLeft ? 'origin-top-right' : 'origin-top-left');

  // Bridge class to create a safe zone across the spacing gap
  const bridgeClass = openLeft
    ? 'absolute top-0 bottom-0 -right-2.5 w-2.5 bg-transparent z-[-1]'
    : 'absolute top-0 bottom-0 -left-2.5 w-2.5 bg-transparent z-[-1]';

  return (
    <div
      ref={subContentRef}
      className={`absolute z-50 w-max min-w-[150px] bg-zinc-650 border border-zinc-800/80 rounded-xl p-1 shadow-xl shadow-black/50 flex flex-col gap-0.5 select-none transition duration-100 ease-out transform ${xPlacement} ${yPlacement} ${positionClasses} ${isSubOpen ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'
        } ${className}`}
      {...props}
    >
      {/* Invisible bridging link so the mouse never registers exit while crossing the gap */}
      <div className={bridgeClass} />
      {children}
    </div>
  );
};
