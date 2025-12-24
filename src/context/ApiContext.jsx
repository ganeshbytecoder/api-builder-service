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

  const [dbData, setDbData] = useState(() => {
    const saved = localStorage.getItem('api-builder-db');
    return saved ? JSON.parse(saved) : {};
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

  useEffect(() => {
    localStorage.setItem('api-builder-db', JSON.stringify(dbData));
  }, [dbData]);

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

  const createCollection = (name) => {
    if (dbData[name]) return;
    setDbData(prev => ({ ...prev, [name]: [] }));
    addLog('info', `Created Collection: ${name}`);
  };

  const deleteCollection = (name) => {
    const { [name]: _, ...rest } = dbData;
    setDbData(rest);
    addLog('info', `Deleted Collection: ${name}`);
  };

  const executeApi = async (id, context = {}) => {
    const api = apis.find(a => a.id === id);
    if (!api) return { error: 'API not found' };

    try {
        // 1. Initialize DB Interface
        let localDb = JSON.parse(JSON.stringify(dbData));
        let dbDirty = false;

        const dbInterface = {
            insert: (collection, doc) => {
                if (!localDb[collection]) localDb[collection] = [];
                const newDoc = { _id: uuidv4(), ...doc, createdAt: new Date().toISOString() };
                localDb[collection].push(newDoc);
                dbDirty = true;
                return newDoc;
            },
            find: (collection, query = {}) => {
                if (!localDb[collection]) return [];
                return localDb[collection].filter(item => {
                    return Object.keys(query).every(key => item[key] === query[key]);
                });
            },
            findOne: (collection, query = {}) => {
                if (!localDb[collection]) return null;
                return localDb[collection].find(item => {
                    return Object.keys(query).every(key => item[key] === query[key]);
                });
            },
            update: (collection, query, update) => {
                 if (!localDb[collection]) return 0;
                 let count = 0;
                 localDb[collection] = localDb[collection].map(item => {
                    if (Object.keys(query).every(key => item[key] === query[key])) {
                        count++;
                        return { ...item, ...update, updatedAt: new Date().toISOString() };
                    }
                    return item;
                 });
                 if (count > 0) dbDirty = true;
                 return count;
            },
            remove: (collection, query) => {
                if (!localDb[collection]) return 0;
                const initialLen = localDb[collection].length;
                localDb[collection] = localDb[collection].filter(item => {
                    return !Object.keys(query).every(key => item[key] === query[key]);
                });
                if (localDb[collection].length !== initialLen) dbDirty = true;
                return initialLen - localDb[collection].length;
            }
        };

        // 2. Load Models
        const modelsMap = {};
        models.forEach(m => {
            try {
                // Models factories might want access to db? unlikely but possible.
                // For now, let's keep models pure or just passed in context if needed.
                const factory = new Function(m.code);
                modelsMap[m.name] = factory();
            } catch (err) {
                console.error(`Failed to compile model ${m.name}`, err);
                addLog('error', `Model Load Failed: ${m.name}`, { error: err.message }, id);
            }
        });

        // 3. Load Utils (Inject DB and Models)
        const utilsMap = {};
        utils.forEach(u => {
            try {
                // Inject db and models into Util factory scope
                // Util code: "return (args) => { db.find(...) }"
                const factory = new Function('db', 'models', u.code);
                utilsMap[u.name] = factory(dbInterface, modelsMap);
            } catch (err) {
                console.error(`Failed to compile util ${u.name}`, err);
                addLog('error', `Util Load Failed: ${u.name}`, { error: err.message }, id);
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

        // 4. Exec API
        const func = new Function('context', `
            const { utils, models, db } = context;
            try {
                ${api.serviceCode}
            } catch (e) {
                return { error: e.message, stack: e.stack };
            }
        `);
        
        const result = await Promise.resolve(func({ ...context, utils: utilsMap, models: modelsMap, db: dbInterface }));
        
        if (dbDirty) {
            setDbData(localDb);
        }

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
        // Setup minimal DB interface for Util testing
        // Note: Real persistence happens here
        let localDb = JSON.parse(JSON.stringify(dbData));
        let dbDirty = false;

        const dbInterface = {
            insert: (collection, doc) => {
                if (!localDb[collection]) localDb[collection] = [];
                const newDoc = { _id: uuidv4(), ...doc, createdAt: new Date().toISOString() };
                localDb[collection].push(newDoc);
                dbDirty = true;
                return newDoc;
            },
            find: (collection, query = {}) => {
                if (!localDb[collection]) return [];
                return localDb[collection].filter(item => {
                    return Object.keys(query).every(key => item[key] === query[key]);
                });
            },
            findOne: (collection, query = {}) => {
                if (!localDb[collection]) return null;
                return localDb[collection].find(item => {
                    return Object.keys(query).every(key => item[key] === query[key]);
                });
            },
            update: (collection, query, update) => {
                 if (!localDb[collection]) return 0;
                 let count = 0;
                 localDb[collection] = localDb[collection].map(item => {
                    if (Object.keys(query).every(key => item[key] === query[key])) {
                        count++;
                        return { ...item, ...update, updatedAt: new Date().toISOString() };
                    }
                    return item;
                 });
                 if (count > 0) dbDirty = true;
                 return count;
            },
            remove: (collection, query) => {
                if (!localDb[collection]) return 0;
                const initialLen = localDb[collection].length;
                localDb[collection] = localDb[collection].filter(item => {
                    return !Object.keys(query).every(key => item[key] === query[key]);
                });
                if (localDb[collection].length !== initialLen) dbDirty = true;
                return initialLen - localDb[collection].length;
            }
        };

        // Prepare Models for Util context if needed
        const modelsMap = {};
        models.forEach(m => {
             try {
                const factory = new Function(m.code);
                modelsMap[m.name] = factory();
            } catch (err) {
                console.error(err);
            }
        });

        // Inject db and models
        const factory = new Function('db', 'models', util.code);
        const fn = factory(dbInterface, modelsMap);
        
        if (typeof fn !== 'function') {
             throw new Error("Utility code must return a function.");
        }

        const result = await Promise.resolve(fn(...args));
        
        if (dbDirty) {
            setDbData(localDb);
        }

        addLog('success', `Executed Util: ${util.name}`, { args, result }, id);
        return result;

    } catch (e) {
        const errorRes = { error: e.message };
        addLog('error', `Util Execution Failed: ${util.name}`, errorRes, id);
        return errorRes;
    }
  };

  const exportData = () => {
    const data = { apis, utils, models, dbData };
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
        } else if (data.apis || data.utils || data.models || data.dbData) {
            if (data.apis) setApis(data.apis);
            if (data.utils) setUtils(data.utils);
            if (data.models) setModels(data.models);
            if (data.dbData) setDbData(data.dbData);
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
        deleteModel,
        dbData,
        createCollection,
        deleteCollection
    }}>
        {children}
    </ApiContext.Provider>
  );
};
