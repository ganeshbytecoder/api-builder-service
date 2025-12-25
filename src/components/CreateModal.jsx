import { Activity, Cpu, Database, Globe, Signal, X, Zap } from 'lucide-react';

const CreateModal = ({ isOpen, onClose, onSelect }) => {
  if (!isOpen) return null;

  const options = [
    { type: 'http', label: 'HTTP', icon: Globe, description: 'RESTful API endpoints', color: '#60a5fa' },
    { type: 'graphql', label: 'GraphQL', icon: Database, description: 'Flexible query language', color: '#e879f9' },
    { type: 'websocket', label: 'WebSocket', icon: Activity, description: 'Real-time bidirectional', color: '#fca5a5' },
    { type: 'socketio', label: 'Socket.IO', icon: Zap, description: 'Event-based communication', color: '#fbbf24' },
    { type: 'grpc', label: 'gRPC', icon: Cpu, description: 'High performance RPC', color: '#34d399' },
    { type: 'mqtt', label: 'MQTT', icon: Signal, description: 'IoT messaging protocol', color: '#a78bfa' },
  ];

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.7)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000,
      backdropFilter: 'blur(4px)'
    }}>
      <div className="premium-card" style={{ 
        width: '800px', 
        maxHeight: '80vh', 
        overflow: 'auto', 
        padding: '2rem',
        animation: 'fadeIn 0.2s ease-out'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>Create New Asset</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
            <X size={24} />
          </button>
        </div>

        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(3, 1fr)', 
          gap: '1.5rem' 
        }}>
          {options.map((opt) => (
            <div 
              key={opt.type}
              onClick={() => onSelect(opt.type)}
              className="hover-card"
              style={{
                padding: '1.5rem',
                borderRadius: '0.75rem',
                backgroundColor: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                cursor: 'pointer',
                transition: 'all 0.2s',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: '1rem'
              }}
            >
              <div style={{ 
                padding: '1rem', 
                borderRadius: '50%', 
                backgroundColor: `${opt.color}20`,
                color: opt.color
              }}>
                <opt.icon size={32} />
              </div>
              <div>
                <h3 style={{ fontWeight: 600, marginBottom: '0.25rem' }}>{opt.label}</h3>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{opt.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CreateModal;
