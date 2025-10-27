import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import './Home.css';

function Home() {
  const [playerName, setPlayerName] = useState('');
  const navigate = useNavigate();
  const { connected } = useSocket();

  const handleEnterLobby = () => {
    if (playerName.trim()) {
      localStorage.setItem('playerName', playerName.trim());
      navigate('/lobby');
    }
  };

  return (
    <div className="home">
      <div className="home-container">
        <h1 className="title">🀄 混乱麻将</h1>
        <p className="subtitle">Chaotic Mahjong</p>
        
        <div className="connection-status">
          {connected ? (
            <span className="status-connected">● 已连接服务器</span>
          ) : (
            <span className="status-disconnected">● 连接中...</span>
          )}
        </div>

        <div className="input-group">
          <input
            type="text"
            placeholder="请输入你的昵称"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleEnterLobby()}
            maxLength={12}
            disabled={!connected}
          />
          <button 
            onClick={handleEnterLobby}
            disabled={!playerName.trim() || !connected}
          >
            进入大厅
          </button>
        </div>

        <div className="features">
          <div className="feature-item">
            <span className="feature-icon">👥</span>
            <span>4人对战</span>
          </div>
          <div className="feature-item">
            <span className="feature-icon">🎮</span>
            <span>实时对战</span>
          </div>
          <div className="feature-item">
            <span className="feature-icon">💬</span>
            <span>房间聊天</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Home;

