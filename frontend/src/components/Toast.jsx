/**
 * Toast Notification System
 */

import { useState, useEffect, createContext, useContext, useCallback } from 'react';
import { CheckCircle, AlertTriangle, Info, X, Wifi, WifiOff, Bell } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);

    const addToast = useCallback((message, type = 'info', duration = 5000) => {
        const id = Date.now();
        setToasts(prev => [...prev, { id, message, type, duration }]);

        if (duration > 0) {
            setTimeout(() => {
                removeToast(id);
            }, duration);
        }
    }, []);

    const removeToast = useCallback((id) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    }, []);

    return (
        <ToastContext.Provider value={{ addToast, removeToast }}>
            {children}
            <ToastContainer toasts={toasts} removeToast={removeToast} />
        </ToastContext.Provider>
    );
}

export function useToast() {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error('useToast must be used within ToastProvider');
    }
    return context;
}

function ToastContainer({ toasts, removeToast }) {
    return (
        <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm">
            {toasts.map((toast) => (
                <Toast key={toast.id} {...toast} onClose={() => removeToast(toast.id)} />
            ))}
        </div>
    );
}

function Toast({ id, message, type, onClose }) {
    const [isExiting, setIsExiting] = useState(false);

    const handleClose = () => {
        setIsExiting(true);
        setTimeout(onClose, 200);
    };

    const icons = {
        success: CheckCircle,
        error: AlertTriangle,
        warning: Bell,
        info: Info,
        new: Wifi,
        offline: WifiOff
    };

    const colors = {
        success: 'bg-green-500/20 border-green-500/30 text-green-400',
        error: 'bg-red-500/20 border-red-500/30 text-red-400',
        warning: 'bg-yellow-500/20 border-yellow-500/30 text-yellow-400',
        info: 'bg-blue-500/20 border-blue-500/30 text-blue-400',
        new: 'bg-cyan-500/20 border-cyan-500/30 text-cyan-400',
        offline: 'bg-red-500/20 border-red-500/30 text-red-400'
    };

    const Icon = icons[type] || Info;
    const colorClass = colors[type] || colors.info;

    return (
        <div
            className={`flex items-start gap-3 p-4 rounded-xl border backdrop-blur-lg shadow-2xl transition-all duration-200 ${colorClass} ${isExiting ? 'opacity-0 translate-x-4' : 'opacity-100 translate-x-0'
                } animate-[slideIn_0.3s_ease-out]`}
        >
            <Icon size={18} className="flex-shrink-0 mt-0.5" />
            <p className="flex-1 text-sm text-white/90">{message}</p>
            <button
                onClick={handleClose}
                className="flex-shrink-0 p-1 rounded-lg hover:bg-white/10 transition-colors"
            >
                <X size={14} className="text-white/50" />
            </button>
        </div>
    );
}

// Add CSS animation
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from {
      opacity: 0;
      transform: translateX(100%);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }
`;
document.head.appendChild(style);
