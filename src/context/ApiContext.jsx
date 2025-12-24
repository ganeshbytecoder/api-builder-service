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

  const [utils, setUtils] = useState(() => {
    const saved = localStorage.getItem('api-builder-utils');
    return saved ? JSON.parse(saved) : [];
  });

  const [models, setModels] = useState(() => {
    const saved = localStorage.getItem('api-builder-models');
    return saved ? JSON.parse(saved) : [];
  });

  // Persist Data
  useEffect(() => {
    localStorage.setItem('api-builder-data', JSON.stringify(apis));
  }, [apis]);

  useEffect(() => {
    localStorage.setItem('api-builder-logs', JSON.stringify(logs));
  }, [logs]);

  useEffect(() => {
    localStorage.setItem('api-builder-utils', JSON.stringify(utils));
  }, [utils]);

  useEffect(() => {
    localStorage.setItem('api-builder-models', JSON.stringify(models));
  }, [models]);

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

  const saveUtil = (utilData) => {
    if (utilData.id) {
        setUtils(prev => prev.map(u => u.id === utilData.id ? { ...u, ...utilData, updatedAt: new Date().toISOString() } : u));
        addLog('info', `Updated Util: ${utilData.name}`);
    } else {
        const newUtil = {
            id: uuidv4(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            ...utilData
        };
        setUtils(prev => [...prev, newUtil]);
        addLog('success', `Created Util: ${utilData.name}`);
    }
  };

  const deleteUtil = (id) => {
    const util = utils.find(u => u.id === id);
    setUtils(prev => prev.filter(u => u.id !== id));
    addLog('info', `Deleted Util: ${util ? util.name : id}`);
  };

  const saveModel = (modelData) => {
    if (modelData.id) {
        setModels(prev => prev.map(m => m.id === modelData.id ? { ...m, ...modelData, updatedAt: new Date().toISOString() } : m));
        addLog('info', `Updated Model: ${modelData.name}`);
    } else {
        const newModel = {
            id: uuidv4(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            ...modelData
        };
        setModels(prev => [...prev, newModel]);
        addLog('success', `Created Model: ${modelData.name}`);
    }
  };

  const deleteModel = (id) => {
    const model = models.find(m => m.id === id);
    setModels(prev => prev.filter(m => m.id !== id));
    addLog('info', `Deleted Model: ${model ? model.name : id}`);
  };

  const executeApi = async (id, context = {}) => {
    const api = apis.find(a => a.id === id);
    if (!api) return { error: 'API not found' };

    try {
        // Prepare context with utilities
        const utilsMap = {};
        utils.forEach(u => {
            try {
                // Utilities are expected to return the function itself or an object of functions
                // Example: "return (arg) => { ... }"
                const factory = new Function(u.code);
                utilsMap[u.name] = factory();
            } catch (err) {
                console.error(`Failed to compile util ${u.name}`, err);
                addLog('error', `Util Load Failed: ${u.name}`, { error: err.message }, id);
            }
        });

        const modelsMap = {};
        models.forEach(m => {
            try {
                // Models are expected to return a Class or Object
                // Example: "return class User { ... }"
                const factory = new Function(m.code);
                modelsMap[m.name] = factory();
            } catch (err) {
                console.error(`Failed to compile model ${m.name}`, err);
                addLog('error', `Model Load Failed: ${m.name}`, { error: err.message }, id);
            }
        });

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
        
        const result = await Promise.resolve(func({ ...context, utils: utilsMap, models: modelsMap }));
        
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

  const executeUtil = async (id, args = []) => {
    const util = utils.find(u => u.id === id);
    if (!util) return { error: 'Util not found' };

    try {
        const factory = new Function(util.code);
        const fn = factory();
        
        if (typeof fn !== 'function') {
             throw new Error("Utility code must return a function.");
        }

        const result = await Promise.resolve(fn(...args));
        addLog('success', `Executed Util: ${util.name}`, { args, result }, id);
        return result;

    } catch (e) {
        const errorRes = { error: e.message };
        addLog('error', `Util Execution Failed: ${util.name}`, errorRes, id);
        return errorRes;
    }
  };

  const exportData = () => {
    const data = { apis, utils, models };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data));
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
            // Legacy format check (just APIs)
            setApis(data);
            addLog('success', 'Imported API Data (Legacy)');
        } else if (data.apis || data.utils || data.models) {
            if (data.apis) setApis(data.apis);
            if (data.utils) setUtils(data.utils);
            if (data.models) setModels(data.models);
            addLog('success', 'Imported Data successfully');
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
        importData,
        utils,
        models,
        saveUtil,
        deleteUtil,
        executeUtil,
        saveModel,
        deleteModel
    }}>
        {children}
    </ApiContext.Provider>
  );
};
