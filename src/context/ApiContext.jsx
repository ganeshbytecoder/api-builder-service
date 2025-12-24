import { createContext, useContext, useEffect, useState } from 'react';
import { v4 as uuidv4 } from 'uuid';

const ApiContext = createContext();

export const useApi = () => useContext(ApiContext);

export const ApiProvider = ({ children }) => {
  // Initialize state from localStorage or defaults
  const [apis, setApis] = useState(() => {
    const saved = localStorage.getItem('api-builder-data');
    return saved ? JSON.parse(saved) : [];
  });

  const [logs, setLogs] = useState(() => {
    const saved = localStorage.getItem('api-builder-logs');
    return saved ? JSON.parse(saved) : [];
  });

  // Persist Data
  useEffect(() => {
    localStorage.setItem('api-builder-data', JSON.stringify(apis));
  }, [apis]);

  useEffect(() => {
    localStorage.setItem('api-builder-logs', JSON.stringify(logs));
  }, [logs]);

  const addLog = (type, message, details = null, apiId = null) => {
    const newLog = {
        id: uuidv4(),
        timestamp: new Date().toISOString(),
        type, // 'success', 'error', 'info'
        message,
        details,
        apiId
    };
    setLogs(prev => [newLog, ...prev].slice(0, 100)); // Keep last 100 logs
  };

  const saveApi = (apiData) => {
    if (apiData.id) {
        setApis(prev => prev.map(api => api.id === apiData.id ? { ...api, ...apiData, updatedAt: new Date().toISOString() } : api));
        addLog('info', `Updated API: ${apiData.name}`, null, apiData.id);
    } else {
        const newApi = {
            id: uuidv4(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            stats: { calls: 0, lastCalled: null },
            ...apiData
        };
        setApis(prev => [...prev, newApi]);
        addLog('success', `Created API: ${apiData.name}`, null, newApi.id);
    }
  };

  const deleteApi = (id) => {
    const api = apis.find(a => a.id === id);
    setApis(prev => prev.filter(a => a.id !== id));
    addLog('info', `Deleted API: ${api ? api.name : id}`);
  };

  const executeApi = async (id, context = {}) => {
    const api = apis.find(a => a.id === id);
    if (!api) return { error: 'API not found' };

    try {
        // Increment stats
        setApis(prev => prev.map(a => a.id === id ? {
            ...a,
            stats: { 
                calls: (a.stats?.calls || 0) + 1, 
                lastCalled: new Date().toISOString() 
            }
        } : a));

        // Create a safe-ish function environment
        // In a real app, this would be a sandbox or backend service
        const func = new Function('context', `
            try {
                ${api.serviceCode}
            } catch (e) {
                return { error: e.message, stack: e.stack };
            }
        `);
        
        const result = await Promise.resolve(func(context));
        
        if (result && result.error) {
             addLog('error', `Execution failed: ${api.name}`, result, id);
             return { status: 500, ...result };
        }

        addLog('success', `Executed: ${api.name}`, { result }, id);
        return result;

    } catch (e) {
        const errorRes = { error: e.message, status: 500 };
        addLog('error', `System Error: ${api.name}`, errorRes, id);
        return errorRes;
    }
  };

  const exportData = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(apis));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href",     dataStr);
    downloadAnchorNode.setAttribute("download", "api_builder_backup.json");
    document.body.appendChild(downloadAnchorNode); // required for firefox
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
    addLog('info', 'Exported API Data');
  };

  const importData = (jsonString) => {
    try {
        const data = JSON.parse(jsonString);
        if (Array.isArray(data)) {
            setApis(data);
            addLog('success', 'Imported API Data successfully');
            alert('Import successful!');
        } else {
            throw new Error('Invalid format');
        }
    } catch (e) {
        addLog('error', 'Import failed', { error: e.message });
        alert('Import failed: ' + e.message);
    }
  };

  return (
    <ApiContext.Provider value={{
        apis,
        logs,
        saveApi,
        deleteApi,
        executeApi,
        exportData,
        importData
    }}>
        {children}
    </ApiContext.Provider>
  );
};
