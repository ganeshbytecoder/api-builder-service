import { createContext, useContext, useEffect, useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { executePython, initPython } from '../utils/pythonEngine';
import { executeSql } from '../utils/sqlEngine';

const ApiContext = createContext();

export const useApi = () => useContext(ApiContext);

export const ApiProvider = ({ children }) => {
  // Initialize state from localStorage or defaults
  const [apis, setApis] = useState(() => {
    const saved = localStorage.getItem('api-builder-data');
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

  const [databases, setDatabases] = useState(() => {
    const saved = localStorage.getItem('api-builder-databases');
    return saved ? JSON.parse(saved) : [];
  });

  const [envVars, setEnvVars] = useState(() => {
    const saved = localStorage.getItem('api-builder-env');
    return saved ? JSON.parse(saved) : {};
  });

  // Persist Data
  useEffect(() => {
    localStorage.setItem('api-builder-data', JSON.stringify(apis));
  }, [apis]);

  useEffect(() => {
    localStorage.setItem('api-builder-utils', JSON.stringify(utils));
  }, [utils]);

  useEffect(() => {
    localStorage.setItem('api-builder-models', JSON.stringify(models));
  }, [models]);

  useEffect(() => {
    localStorage.setItem('api-builder-db', JSON.stringify(dbData));
  }, [dbData]);

  useEffect(() => {
    localStorage.setItem('api-builder-databases', JSON.stringify(databases));
  }, [databases]);

  useEffect(() => {
    localStorage.setItem('api-builder-env', JSON.stringify(envVars));
  }, [envVars]);

  // Init Python Logic
  useEffect(() => {
    initPython();
  }, []);

  const addLog = (type, message, details = null, sourceId = null) => {
    const newLog = {
        id: uuidv4(),
        timestamp: new Date().toISOString(),
        level: type, // 'success', 'error', 'info'
        message,
        details,
        sourceId
    };
    
    setDbData(prev => {
        const logs = prev.sys_logs || [];
        // Keep logs capped at 1000 for performance if needed, but for now let's just append
        // Actually, prepend is better for default viewing "latest first" if we just dump array
        // But SQL queries usually sort by timestamp.
        // Let's prepend to match previous behavior for simple array access.
        const updatedLogs = [newLog, ...logs].slice(0, 200); 
        return { ...prev, sys_logs: updatedLogs };
    });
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

  const saveDatabase = (dbData) => {
    if (dbData.id) {
        setDatabases(prev => prev.map(d => d.id === dbData.id ? { ...d, ...dbData, updatedAt: new Date().toISOString() } : d));
        addLog('info', `Updated DB Service: ${dbData.name}`);
    } else {
        const newDb = {
            id: uuidv4(),
            type: 'mock', // default type
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            ...dbData
        };
        setDatabases(prev => [...prev, newDb]);
        addLog('success', `Created Database: ${dbData.name}`);
    }
  };

  const deleteDatabase = (id) => {
    const db = databases.find(d => d.id === id);
    setDatabases(prev => prev.filter(d => d.id !== id));
    addLog('info', `Deleted Database: ${db ? db.name : id}`);
  };

  const saveEnvVar = (key, value) => {
    setEnvVars(prev => ({ ...prev, [key]: value }));
    addLog('info', `Set Env Var: ${key}`);
  };

  const deleteEnvVar = (key) => {
    const { [key]: _, ...rest } = envVars;
    setEnvVars(rest);
    addLog('info', `Deleted Env Var: ${key}`);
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
                // Models currently JS only, but can be passed to Python as Dicts
                const factory = new Function(m.code);
                modelsMap[m.name] = factory();
            } catch (err) {
                console.error(`Failed to compile model ${m.name}`, err);
                addLog('error', `Model Load Failed: ${m.name}`, { error: err.message }, id);
            }
        });

        // 3. Load DB Connections (ORM)
        const dbsMap = {};
        databases.forEach(d => {
            try {
                const factory = new Function(d.code);
                const ClassDef = factory();
                
                let driver = null;
                if (d.type === 'mock') {
                    driver = dbInterface;
                } else {
                    console.warn(`Driver for type ${d.type} not implemented`);
                }

                dbsMap[d.name] = new ClassDef(driver);
            } catch (err) {
                console.error(`Failed to compile db ${d.name}`, err);
                addLog('error', `DB Load Failed: ${d.name}`, { error: err.message }, id);
            }
        });

        // 4. Load Utils
        const utilsMap = {};
        utils.forEach(u => {
             try {
                // Utils JS only for now, pass as callable to Python?
                // Python calling JS functions is supported by Pyodide
                const factory = new Function('db', 'models', 'dbs', u.code);
                utilsMap[u.name] = factory(dbInterface, modelsMap, dbsMap);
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

        // 5. Exec API
        let result;
        const executionContext = { 
            ...context, 
            utils: utilsMap, 
            models: modelsMap, 
            db: dbInterface, 
            dbs: dbsMap,
            // Add Headers and Params to context
            headers: api.headers || {}, // Passed from UI or Postman-like interface
            params: api.params || {},
            body: api.body ? JSON.parse(api.body) : {}, // Default body
            env: envVars // Pass environment variables
        };

        // Allow overriding params/headers/body from run context
        if (context.headers) executionContext.headers = context.headers;
        if (context.params) executionContext.params = context.params;
        if (context.body) executionContext.body = typeof context.body === 'string' ? JSON.parse(context.body) : context.body;

        if (api.language === 'python') {
            result = await executePython(api.serviceCode, executionContext);
        } else {
            // Legacy JS
            const func = new Function('context', `
                const { utils, models, db, dbs, headers, params, body } = context;
                try {
                    ${api.serviceCode}
                } catch (e) {
                    return { error: e.message, stack: e.stack };
                }
            `);
            result = await Promise.resolve(func(executionContext));
        }
        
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

  const executeDbServiceMethod = async (dbId, method, args = []) => {
    const dbService = databases.find(d => d.id === dbId);
    if (!dbService) return { error: 'DB Service not found' };

    try {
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

        const factory = new Function(dbService.code);
        const ClassDef = factory();
        
        // Determine driver based on type
        let driver = null;
        if (dbService.type === 'mock') {
             driver = dbInterface;
        }

        const instance = new ClassDef(driver);

        if (typeof instance[method] !== 'function') {
            throw new Error(`Method ${method} not found on ${dbService.name}`);
        }

        const result = await Promise.resolve(instance[method](...args));

        if (dbDirty) {
            setDbData(localDb);
        }

        addLog('success', `Executed DB Method: ${dbService.name}.${method}`, { args, result }, dbId);
        return result;

    } catch (e) {
         const errorRes = { error: e.message };
        addLog('error', `DB Method Execution Failed: ${dbService.name}.${method}`, errorRes, dbId);
        return errorRes;
    }
  };

  const executeWebSocketEvent = async (apiId, eventType, payload = null) => {
    const api = apis.find(a => a.id === apiId);
    if (!api) return { error: 'API not found' };

    try {
        // 1. Initialize Context (DB, Models, Utils) - Reused Logic
        // In a real app, strict duplications would be refactored into a helper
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

        const modelsMap = {};
        models.forEach(m => {
            try { modelsMap[m.name] = new Function(m.code)(); } catch(e){}
        });

        // 2. Prepare Socket Mock
        const socketMessages = [];
        const socketMock = {
            id: uuidv4(),
            send: (msg) => socketMessages.push(msg),
            join: (room) => console.log(`Joined room: ${room}`),
            leave: (room) => console.log(`Left room: ${room}`)
        };

        // 3. Compile User Code: "return (event, socket, context) => { ... }"
        const factory = new Function(api.serviceCode || api.code);
        const handler = factory(); // Should return the handler function

        if (typeof handler !== 'function') {
            throw new Error("WebSocket Logic must return a function: (event, socket, context) => { ... }");
        }

        // 4. Execute Handler
        const event = { type: eventType, payload, timestamp: new Date() };
        const context = { db: dbInterface, models: modelsMap };
        
        await Promise.resolve(handler(event, socketMock, context));

        if (dbDirty) {
            setDbData(localDb);
        }

        addLog('info', `WebSocket Event: ${eventType}`, { payload, messages: socketMessages }, apiId);

        // Return messages sent by the server during this event
        return { messages: socketMessages };

    } catch (e) {
        addLog('error', `WebSocket Event Failed: ${eventType}`, { error: e.message }, apiId);
        return { error: e.message };
    }
  };

  const runSql = (query) => {
      // Execute against current dbData state
      // Note: This modifies dbData in place if INSERT/UPDATE, so we need to set state
      // We'll operate on a clone
      const localDb = JSON.parse(JSON.stringify(dbData));
      const result = executeSql(query, localDb);
      
      // If result is array (SELECT), no state change
      // If result has 'message' (INSERT/UPDATE/DELETE), state changed (maybe)
      // Check if localDb is different? Or just set it if not SELECT
      
      const q = query.trim().toLowerCase();
      if (q.startsWith('insert') || q.startsWith('update') || q.startsWith('delete')) {
          setDbData(localDb);
          addLog('success', 'SQL Executed', { query });
      } else {
          addLog('info', 'SQL Query', { query });
      }
      
      return result;
  };

  const exportData = () => {
    const data = { apis, utils, models, dbData, databases };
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
        } else if (data.apis || data.utils || data.models || data.dbData || data.databases) {
            if (data.apis) setApis(data.apis);
            if (data.utils) setUtils(data.utils);
            if (data.models) setModels(data.models);
            if (data.dbData) setDbData(data.dbData);
            if (data.databases) setDatabases(data.databases);
            if (data.envVars) setEnvVars(data.envVars);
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
        // logs removed, access via runSql on sys_logs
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
        deleteCollection,
        databases,
        saveDatabase,
        deleteDatabase,
        executeDbServiceMethod,
        executeWebSocketEvent,
        runSql,
        envVars,
        saveEnvVar,
        deleteEnvVar
    }}>
        {children}
    </ApiContext.Provider>
  );
};
