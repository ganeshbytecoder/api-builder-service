import { Activity, Database, FileJson, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { useApi } from '../context/ApiContext';

const Sidebar = ({ selectedId, onSelect }) => {
  const { apis, saveApi, deleteApi, exportData, importData } = useApi();
  const [searchTerm, setSearchTerm] = useState('');

  const filteredApis = apis.filter(api => 
    api.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    api.path.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCreate = () => {
    saveApi({
      name: 'New API',
      method: 'GET',
      path: '/new-endpoint',
      description: 'Description here...',
      serviceCode: "return { status: 200, body: { message: 'Hello World' } };"
    });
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
        
        <button className="btn-primary" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }} onClick={handleCreate}>
          <Plus size={16} /> New API
        </button>
      </div>

      <div style={{ padding: '0.5rem 1rem' }}>
        <div style={{ position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input 
            type="text" 
            placeholder="Search APIs..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: '100%', paddingLeft: '2.25rem' }} 
          />
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '0.5rem' }}>
        {filteredApis.map(api => (
          <div 
            key={api.id}
            onClick={() => onSelect(api.id)}
            style={{ 
              padding: '0.75rem', 
              borderRadius: '0.375rem', 
              cursor: 'pointer',
              backgroundColor: selectedId === api.id ? 'var(--bg-tertiary)' : 'transparent',
              marginBottom: '0.25rem',
              border: selectedId === api.id ? '1px solid var(--accent-color)' : '1px solid transparent'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
              <span style={{ fontWeight: 500 }}>{api.name}</span>
              <span className={`badge badge-${api.method.toLowerCase()}`}>{api.method}</span>
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '150px' }}>{api.path}</span>
              <span>{api.stats?.calls || 0} calls</span>
            </div>
          </div>
        ))}
      </div>

      <div style={{ padding: '1rem', borderTop: '1px solid var(--border-color)', display: 'flex', gap: '0.5rem' }}>
        <button className="btn-ghost" title="Export Data" onClick={exportData}>
          <FileJson size={18} />
        </button>
        <label className="btn-ghost" title="Import Data" style={{ cursor: 'pointer' }}>
          <Database size={18} />
          <input type="file" style={{ display: 'none' }} onChange={handleFileUpload} accept=".json" />
        </label>
      </div>
    </div>
  );
};

export default Sidebar;
