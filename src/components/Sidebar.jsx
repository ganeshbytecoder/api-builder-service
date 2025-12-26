import { Activity, Download, Key, Plus, Search, Upload } from 'lucide-react';
import { useState } from 'react';
import { useApi } from '../context/ApiContext';
import CreateModal from './CreateModal';
import EnvVarsModal from './EnvVarsModal';

const Sidebar = ({ selection, onSelect }) => {
  const { apis, utils, models, dbData, databases, saveApi, saveUtil, saveModel, saveDatabase, createCollection, exportData, importData } = useApi();
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('apis'); // 'apis' | 'utils' | 'models' | 'db'

  const filteredApis = apis.filter(api => 
    api.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    api.path.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredUtils = (utils || []).filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredModels = (models || []).filter(m => 
    m.name.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  const filteredDatabases = (databases || []).filter(d =>
    d.name.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  const filteredCollections = Object.keys(dbData || {}).filter(name =>
    name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const [isModalOpen, setIsModalOpen] = useState(false);

  const [modalMode, setModalMode] = useState('api');
  const [isEnvModalOpen, setIsEnvModalOpen] = useState(false);

  const handleCreateNew = () => {
    if (activeTab === 'apis') {
        setModalMode('api');
        setIsModalOpen(true);
    } else if (activeTab === 'utils') {
        setModalMode('util');
        setIsModalOpen(true);
    } else if (activeTab === 'models') {
        saveModel({
            name: 'NewModel',
            code: "class NewModel {\n  constructor(data) {\n    this.id = data.id;\n  }\n}\nreturn NewModel;",
            description: 'Data model description...'
        });
    } else {
        saveDatabase({
            name: 'NewDatabase',
            type: 'mock',
            code: "class NewDatabase {\n  constructor(driver) {\n    this.db = driver;\n  }\n\n  // Example of ORM method\n  saveUser(user) {\n    // For Mock DB, driver is the internal dbInterface\n    return this.db.insert('users', user);\n  }\n}\nreturn NewDatabase;",
            description: 'My Database Logic'
        });
    }
  };

  const handleModalSelect = (type) => {
      setIsModalOpen(false);

      if (activeTab === 'utils') {
          let newUtil = {
              name: type === 'custom' ? 'newUtil' : `my${type.charAt(0).toUpperCase() + type.slice(1).replace('-', '')}`,
              description: `Utility for ${type}`,
              code: ''
          };

          if (type === 's3') {
              newUtil.code = `// S3 Mock Utility
return async (action, bucket, key, body) => {
    if (action === 'put') {
        // Simulate S3 Put
        db.insert('s3_buckets', { bucket, key, body });
        return { message: 'File uploaded', eTag: 'mock-etag' };
    } else if (action === 'get') {
        // Simulate S3 Get
        const file = db.findOne('s3_buckets', { bucket, key });
        return file ? file.body : { error: 'File not found' };
    }
    return { error: 'Invalid action' };
};`;
          } else if (type === 'kafka') {
              newUtil.code = `// Kafka Publisher Mock
return async (topic, message) => {
    console.log(\`[Kafka] Publishing to \${topic}: \`, message);
    db.insert('kafka_stream', { topic, message, timestamp: new Date() });
    return { offset: Date.now(), partition: 0 };
};`;
          } else if (type === 'http-client') {
               newUtil.code = `// HTTP Client
return async (method, url, body) => {
    console.log(\`[HTTP] \${method} \${url}\`);
    try {
        const res = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: body ? JSON.stringify(body) : undefined
        });
        return await res.json();
    } catch (e) {
        return { error: e.message };
    }
};`;
          } else if (type === 'jwt') {
               newUtil.code = `// JWT Mock
return (action, payload) => {
    if (action === 'sign') {
        return 'mock-jwt-token.' + btoa(JSON.stringify(payload));
    } else if (action === 'verify') {
        // Mock verification
        return payload.startsWith('mock-jwt-token');
    }
};`;
          } else if (type === 'whatsapp') {
               newUtil.code = `// WhatsApp Mock
return async (to, message) => {
    console.log(\`[WhatsApp] Sending to \${to}: \${message}\`);
    db.insert('whatsapp_logs', { to, message, timestamp: new Date(), status: 'sent' });
    return { success: true, messageId: 'wa-' + Date.now() };
};`;
          } else if (type === 'sms') {
               newUtil.code = `// SMS Mock
return async (to, message) => {
    console.log(\`[SMS] Sending to \${to}: \${message}\`);
    db.insert('sms_logs', { to, message, timestamp: new Date(), status: 'sent' });
    return { success: true, messageId: 'sms-' + Date.now() };
};`;
          } else if (type === 'email') {
               newUtil.code = `// Email Mock
return async (to, subject, body) => {
    console.log(\`[Email] Sending to \${to}: \${subject}\`);
    db.insert('email_logs', { to, subject, body, timestamp: new Date(), status: 'sent' });
    return { success: true, messageId: 'email-' + Date.now() };
};`;
          } else if (type === 'push') {
               newUtil.code = `// Push Notification Mock
return async (userId, title, body) => {
    console.log(\`[Push] Sending to \${userId}: \${title}\`);
    db.insert('push_logs', { userId, title, body, timestamp: new Date(), status: 'sent' });
    return { success: true, messageId: 'push-' + Date.now() };
};`;
          } else {
              newUtil.code = `return (data) => {\n  console.log('Util called', data);\n  return data;\n};`;
          }
          saveUtil(newUtil);
          return;
      }

      // Default Templates based on type (API)
      let newApi = {
          name: 'New Asset',
          type: 'rest', // internal type identifier for context
          language: 'python',
          protocol: type,
          method: 'GET',
          path: '/endpoint',
          serviceCode: '# API Logic\n# Available: context, headers, params, db, utils, models\nreturn { "message": "Hello from Python" }'
      };

      if (type === 'websocket') {
          newApi.name = 'New WebSocket';
          newApi.path = 'ws://localhost:8080';
          newApi.serviceCode = '// WebSocket Logic\n// event: { type: "connect"|"disconnect"|"message", payload: any }\n// socket: { id: string, send: (msg) => void, join: (room) => void }\n// context: { db, models }\nreturn async (event, socket, context) => {\n  if (event.type === "connect") {\n    console.log("Client connected:", socket.id);\n    socket.send("Welcome!");\n  }\n  else if (event.type === "message") {\n    // Echo message\n    socket.send("Server received: " + event.payload);\n  }\n};';
      } else if (type === 'graphql') {
          newApi.name = 'New GraphQL';
          newApi.method = 'POST';
          newApi.path = '/graphql';
          newApi.body = '{\n  "query": "query { hello }"\n}';
      } else if (type === 'kafka-consumer') {
          newApi.name = 'New Kafka Consumer';
          newApi.protocol = 'kafka';
          newApi.path = 'my-topic';
          newApi.serviceCode = '// Kafka Consumer Logic\n// event: { topic, message: { key, value, headers } }\nreturn async (event, context) => {\n  const { db } = context;\n  console.log(`[Kafka] Received on ${event.topic}:`, event.message?.value || event);\n  // Simulate processing\n  db.insert("kafka_processed", { topic: event.topic, value: event.message?.value || event, processedAt: new Date() });\n  return { status: "consumed" };\n};';
      } else if (type === 'mcp-server') {
          newApi.name = 'New MCP Server';
          newApi.protocol = 'mcp';
          newApi.path = '/mcp';
          newApi.serviceCode = '// MCP Server Logic\n// Request: { method: "listTools"|"callTool"|"listResources"|"readResource", params: any }\nreturn async (request, context) => {\n  const { method, params } = request;\n  \n  if (method === "listTools") {\n      return {\n          tools: [\n              { \n                  name: "calculate_sum", \n                  description: "Adds two numbers", \n                  inputSchema: { type: "object", properties: { a: { type: "number"}, b: { type: "number"} } } \n              }\n          ]\n      };\n  }\n  \n  if (method === "callTool") {\n      if (params.name === "calculate_sum") {\n          const sum = Number(params.arguments.a) + Number(params.arguments.b);\n          return { content: [{ type: "text", text: String(sum) }] };\n      }\n      throw new Error("Tool not found");\n  }\n  \n  if (method === "listResources") {\n      return { resources: [{ uri: "file:///logs/system.log", name: "System Log" }] };\n  }\n  \n  if (method === "readResource") {\n      return { contents: [{ uri: params.uri, text: "System is running..." }] };\n  }\n  \n  throw new Error("Method not supported");\n};';
      }

      saveApi(newApi);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => importData(e.target.result);
    reader.readAsText(file);
  };

  return (
    <div className="sidebar" style={{ width: '300px', display: 'flex', flexDirection: 'column', borderRight: '1px solid var(--border-color)', backgroundColor: 'var(--bg-secondary)' }}>
      <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-color)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <div style={{ background: 'var(--accent-color)', padding: '0.25rem', borderRadius: '0.25rem' }}>
            <Activity color="white" size={20} />
          </div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>API Builder</h2>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', backgroundColor: 'var(--bg-tertiary)', padding: '0.25rem', borderRadius: '0.375rem' }}>
            <button 
                style={{ flex: 1, padding: '0.25rem', borderRadius: '0.25rem', backgroundColor: activeTab === 'apis' ? 'var(--bg-primary)' : 'transparent', fontSize: '0.75rem', fontWeight: 500 }}
                onClick={() => setActiveTab('apis')}
            >API</button>
            <button 
                style={{ flex: 1, padding: '0.25rem', borderRadius: '0.25rem', backgroundColor: activeTab === 'utils' ? 'var(--bg-primary)' : 'transparent', fontSize: '0.75rem', fontWeight: 500 }}
                onClick={() => setActiveTab('utils')}
            >FN</button>
            <button 
                style={{ flex: 1, padding: '0.25rem', borderRadius: '0.25rem', backgroundColor: activeTab === 'models' ? 'var(--bg-primary)' : 'transparent', fontSize: '0.75rem', fontWeight: 500 }}
                onClick={() => setActiveTab('models')}
            >DTO</button>
            <button 
                style={{ flex: 1, padding: '0.25rem', borderRadius: '0.25rem', backgroundColor: activeTab === 'db' ? 'var(--bg-primary)' : 'transparent', fontSize: '0.75rem', fontWeight: 500 }}
                onClick={() => setActiveTab('db')}
            >DB</button>
        </div>
        
        <button className="btn-primary" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }} onClick={handleCreateNew}>
          <Plus size={16} /> New {activeTab === 'apis' ? 'Asset' : activeTab === 'utils' ? 'Util' : activeTab === 'models' ? 'Model' : 'Collection'}
        </button>
      </div>

      <CreateModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onSelect={handleModalSelect} mode={modalMode} />

      <div style={{ padding: '0.5rem 1rem' }}>
        <div style={{ position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input 
            type="text" 
            placeholder={`Search ${activeTab}...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: '100%', paddingLeft: '2.25rem' }} 
          />
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '0.5rem' }}>
        {activeTab === 'apis' && filteredApis.map(api => (
          <div 
            key={api.id}
            onClick={() => onSelect({ type: 'api', id: api.id })}
            style={{ 
              padding: '0.75rem', 
              borderRadius: '0.375rem', 
              cursor: 'pointer',
              backgroundColor: selection.id === api.id ? 'var(--bg-tertiary)' : 'transparent',
              marginBottom: '0.25rem',
              border: selection.id === api.id ? '1px solid var(--accent-color)' : '1px solid transparent'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
              <span style={{ fontWeight: 500 }}>{api.name}</span>
              <span className={`badge badge-${api.method.toLowerCase()}`}>{api.method}</span>
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '150px' }}>{api.path}</span>
            </div>
          </div>
        ))}

        {activeTab === 'utils' && filteredUtils.map(util => (
          <div 
            key={util.id}
            onClick={() => onSelect({ type: 'util', id: util.id })}
            style={{ 
              padding: '0.75rem', 
              borderRadius: '0.375rem', 
              cursor: 'pointer',
              backgroundColor: selection.id === util.id ? 'var(--bg-tertiary)' : 'transparent',
              marginBottom: '0.25rem',
              border: selection.id === util.id ? '1px solid var(--accent-color)' : '1px solid transparent'
            }}
          >
             <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontWeight: 500 }}>{util.name}</span>
              <span className="badge" style={{ backgroundColor: 'var(--bg-tertiary)' }}>FN</span>
            </div>
          </div>
        ))}

        {activeTab === 'models' && filteredModels.map(model => (
          <div 
            key={model.id}
            onClick={() => onSelect({ type: 'model', id: model.id })}
            style={{ 
              padding: '0.75rem', 
              borderRadius: '0.375rem', 
              cursor: 'pointer',
              backgroundColor: selection.id === model.id ? 'var(--bg-tertiary)' : 'transparent',
              marginBottom: '0.25rem',
              border: selection.id === model.id ? '1px solid var(--accent-color)' : '1px solid transparent'
            }}
          >
             <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontWeight: 500 }}>{model.name}</span>
              <span className="badge" style={{ backgroundColor: 'var(--bg-tertiary)' }}>DTO</span>
            </div>
          </div>
        ))}

        {activeTab === 'db' && filteredDatabases.map(db => (
          <div 
            key={db.id}
            onClick={() => onSelect({ type: 'db', id: db.id })}
            style={{ 
              padding: '0.75rem', 
              borderRadius: '0.375rem', 
              cursor: 'pointer',
              backgroundColor: selection.id === db.id ? 'var(--bg-tertiary)' : 'transparent',
              marginBottom: '0.25rem',
              border: selection.id === db.id ? '1px solid var(--accent-color)' : '1px solid transparent'
            }}
          >
             <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontWeight: 500 }}>{db.name}</span>
              <span className="badge" style={{ backgroundColor: 'var(--bg-tertiary)' }}>{db.type || 'MOCK'}</span>
            </div>
             <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                 {db.type === 'mock' ? 'Internal Mock DB' : 'External Connection'}
            </div>
          </div>
        ))}
      </div>

      <div style={{ padding: '1rem', borderTop: '1px solid var(--border-color)', display: 'flex', gap: '0.5rem', justifyContent: 'space-between' }}>
        <button className="btn-ghost" title="Environment Variables" onClick={() => setIsEnvModalOpen(true)}>
            <Key size={18} />
        </button>  
        <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn-ghost" title="Export Data" onClick={exportData}>
              <Download size={18} />
            </button>
            <label className="btn-ghost" title="Import Data" style={{ cursor: 'pointer' }}>
              <Upload size={18} />
              <input type="file" style={{ display: 'none' }} onChange={handleFileUpload} accept=".json" />
            </label>
        </div>
      </div>

      {isEnvModalOpen && (
        <EnvVarsModal 
            isOpen={isEnvModalOpen}
            onClose={() => setIsEnvModalOpen(false)}
        />
      )}
    </div>
  );
};

export default Sidebar;
